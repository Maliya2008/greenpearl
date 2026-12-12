import express from "express";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { initializeApp as initializeAdminApp, getApps as getAdminApps, getApp as getAdminApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import {
  createR2Storage,
  normalizeMediaKey,
  validateImageMagicBytes,
} from "./lib/r2-storage.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const UPLOADS_DIR = path.join(__dirname, "uploads");
const SLOTS_PATH = path.join(DATA_DIR, "site-slots.json");
const MANIFEST_PATH = path.join(DATA_DIR, "media-manifest.json");

const FIREBASE_PROJECT_ID =
  (process.env.FIREBASE_PROJECT_ID || "").trim() || "silver-booking-rsjh2";
const FIREBASE_AUTH_DOMAIN =
  (process.env.FIREBASE_AUTH_DOMAIN || "").trim() || "silver-booking-rsjh2.firebaseapp.com";
const FIREBASE_STORAGE_BUCKET =
  (process.env.FIREBASE_STORAGE_BUCKET || "").trim() || "silver-booking-rsjh2.firebasestorage.app";
const FIREBASE_MESSAGING_SENDER_ID =
  (process.env.FIREBASE_MESSAGING_SENDER_ID || "").trim() || "1044368906250";
const FIREBASE_APP_ID =
  (process.env.FIREBASE_APP_ID || "").trim() || "1:1044368906250:web:1d1c79fcdadb56ab94a7f3";
const FIRESTORE_DATABASE_ID =
  (process.env.FIRESTORE_DATABASE_ID || "").trim() || "ai-studio-41b6d1de-a57d-4b40-af38-694b714cbd73";

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || "mchethiyabandara@gmail.com")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

const firebaseAdminApp = getAdminApps().length
  ? getAdminApp()
  : initializeAdminApp({ projectId: FIREBASE_PROJECT_ID });

const r2Storage = createR2Storage({
  uploadsDir: UPLOADS_DIR,
  manifestPath: MANIFEST_PATH,
});

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const siteSlots = JSON.parse(fs.readFileSync(SLOTS_PATH, "utf-8"));
const validSlotMap = new Map();
for (const page of siteSlots.pages) {
  for (const section of page.sections) {
    for (const slot of section.slots) {
      validSlotMap.set(slot.key, slot);
    }
  }
}

const VALID_SCENES = new Set([
  "misty-highlands",
  "tea-hills",
  "kandyan-culture",
  "tropical-sunset",
  "sigiriya",
  "ella-train",
  "kandy-temple",
  "yala-safari",
  "mirissa-beach",
  "dambulla",
  "galle-fort",
]);

function isSafeImageUrl(url) {
  if (!url) return true;
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("/r2/") ||
    trimmed.startsWith("/uploads/") ||
    /^https?:\/\/[^\s]+$/i.test(trimmed)
  );
}

const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (MIME_TO_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG, WEBP, GIF, or AVIF image files are allowed."));
    }
  },
});

async function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) {
    return res.status(401).json({ error: "Authentication required. Sign in to continue." });
  }

  try {
    const decoded = await getAdminAuth(firebaseAdminApp).verifyIdToken(match[1]);
    const email = (decoded.email || "").trim().toLowerCase();
    if (!email || decoded.email_verified !== true || !ADMIN_EMAILS.has(email)) {
      return res.status(403).json({
        error: "Access denied. Your account is not authorized as a Vireya Ceylon admin.",
      });
    }
    req.adminUser = {
      uid: decoded.uid,
      email,
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired Firebase session. Please sign in again." });
  }
}

app.use(express.json({ limit: "1mb" }));

// Public Firebase Web Config + integration readiness status (never returns R2 secrets)
app.get("/api/firebase-config", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const apiKey = (process.env.FIREBASE_API_KEY || "").trim();
  const r2Status = r2Storage.getStatus();
  const missingEnvVars = [];
  if (!apiKey) missingEnvVars.push("FIREBASE_API_KEY");
  if (!r2Status.r2Configured) {
    if (!(process.env.R2_ACCOUNT_ID || "").trim()) missingEnvVars.push("R2_ACCOUNT_ID");
    if (!(process.env.R2_ACCESS_KEY_ID || "").trim()) missingEnvVars.push("R2_ACCESS_KEY_ID");
    if (!(process.env.R2_SECRET_ACCESS_KEY || "").trim()) missingEnvVars.push("R2_SECRET_ACCESS_KEY");
    if (!(process.env.R2_BUCKET_NAME || "").trim()) missingEnvVars.push("R2_BUCKET_NAME");
  }

  res.json({
    configured: Boolean(apiKey),
    apiKey,
    authDomain: FIREBASE_AUTH_DOMAIN,
    projectId: FIREBASE_PROJECT_ID,
    storageBucket: FIREBASE_STORAGE_BUCKET,
    messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
    appId: FIREBASE_APP_ID,
    firestoreDatabaseId: FIRESTORE_DATABASE_ID,
    r2: r2Status,
    missingEnvVars,
  });
});

// Serve Cloudflare R2 (or local fallback) media safely at /r2/*
async function handleServeR2(req, res) {
  try {
    const rawKey = req.params[0] || "";
    const mediaObj = await r2Storage.getImageObject(rawKey);
    if (!mediaObj) {
      return res.status(404).send("Media not found");
    }

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

    if (mediaObj.source === "r2") {
      if (mediaObj.contentType) res.setHeader("Content-Type", mediaObj.contentType);
      if (mediaObj.contentLength) res.setHeader("Content-Length", String(mediaObj.contentLength));
      if (mediaObj.etag) res.setHeader("ETag", mediaObj.etag);

      if (typeof mediaObj.body?.pipe === "function") {
        mediaObj.body.pipe(res);
      } else if (typeof mediaObj.body?.transformToWebStream === "function") {
        Readable.fromWeb(mediaObj.body.transformToWebStream()).pipe(res);
      } else {
        const bytes = await mediaObj.body.transformToByteArray();
        res.send(Buffer.from(bytes));
      }
      return;
    }

    return res.sendFile(mediaObj.localPath);
  } catch (err) {
    console.error("Failed to serve R2 media:", err.message);
    return res.status(500).send("Unable to load media");
  }
}

app.get("/r2/*", handleServeR2);

app.use(
  "/uploads",
  (_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=3600");
    next();
  },
  express.static(UPLOADS_DIR)
);

// Public live manifest consumed by site UI (public/app.js)
app.get("/api/r2/manifest", async (_req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store");
    const manifest = await r2Storage.readManifest();
    res.json({
      ...manifest,
      storage: r2Storage.getStatus(),
    });
  } catch (err) {
    console.error("Failed to read manifest:", err.message);
    res.status(500).json({ error: "Could not load media manifest." });
  }
});

// Protected Admin Routes (verified via Firebase Auth ID token)
app.get("/api/admin/state", requireAdminAuth, async (req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store");
    const manifest = await r2Storage.readManifest();
    const media = await r2Storage.listMedia(manifest);
    res.json({
      schema: siteSlots,
      manifest,
      media,
      storage: r2Storage.getStatus(),
      admin: req.adminUser,
    });
  } catch (err) {
    console.error("Admin state error:", err.message);
    res.status(500).json({ error: "Failed to load Media Studio state." });
  }
});

// Upload image -> Cloudflare R2 -> update manifest
app.post("/api/admin/upload", requireAdminAuth, (req, res) => {
  upload.single("file")(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || "Upload failed." });
    }
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: "No image file provided." });
    }
    if (!validateImageMagicBytes(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({
        error: "File contents do not match a valid JPG, PNG, WEBP, GIF, or AVIF image.",
      });
    }

    const slotKey = typeof req.body?.slotKey === "string" ? req.body.slotKey.trim() : "";
    if (slotKey && !validSlotMap.has(slotKey)) {
      return res.status(400).json({ error: "Invalid slot key." });
    }

    try {
      const ext = MIME_TO_EXT[req.file.mimetype] || ".jpg";
      const id = crypto.randomBytes(6).toString("hex");
      const filename = `${Date.now()}-${id}${ext}`;

      const uploaded = await r2Storage.uploadImage({
        buffer: req.file.buffer,
        mimeType: req.file.mimetype,
        filename,
      });

      const manifest = await r2Storage.readManifest();
      if (slotKey) {
        const prev = manifest.images[slotKey] || {};
        manifest.images[slotKey] = {
          ...prev,
          url: uploaded.url,
          r2Key: uploaded.key,
          sourceType: uploaded.storage === "r2" ? "r2" : "upload",
          updatedByUid: req.adminUser.uid,
          updatedAt: new Date().toISOString(),
        };
        await r2Storage.writeManifest(manifest);
      }

      const media = await r2Storage.listMedia(manifest);
      return res.json({
        ok: true,
        file: uploaded,
        manifest,
        media,
        storage: r2Storage.getStatus(),
      });
    } catch (uploadErr) {
      console.error("R2 upload error:", uploadErr.message);
      return res.status(500).json({ error: "Could not upload image to storage." });
    }
  });
});

// Update metadata or URL for a specific slot
app.put("/api/admin/slots/:key", requireAdminAuth, async (req, res) => {
  const key = req.params.key;
  if (!validSlotMap.has(key)) {
    return res.status(404).json({ error: "Unknown image slot key." });
  }

  const body = req.body || {};
  const url = typeof body.url === "string" ? body.url.trim() : undefined;
  if (url !== undefined && !isSafeImageUrl(url)) {
    return res.status(400).json({ error: "Invalid image URL. Use an uploaded R2 image or http(s) URL." });
  }

  try {
    const manifest = await r2Storage.readManifest();
    const prev = manifest.images[key] || {};
    const next = { ...prev };

    if (url !== undefined) {
      if (url === "") {
        delete next.url;
        delete next.r2Key;
        delete next.sourceType;
      } else {
        next.url = url.slice(0, 1000);
        if (typeof body.r2Key === "string" && body.r2Key.trim()) {
          const normalized = normalizeMediaKey(body.r2Key.trim());
          if (normalized) next.r2Key = normalized;
        } else if (url.startsWith("/r2/")) {
          const normalized = normalizeMediaKey(url.slice("/r2/".length).split("?")[0]);
          if (normalized) next.r2Key = normalized;
        } else {
          delete next.r2Key;
        }
        next.sourceType = next.r2Key
          ? r2Storage.getStatus().r2Configured
            ? "r2"
            : "upload"
          : "url";
      }
    }

    if (typeof body.alt === "string") {
      const cleanAlt = body.alt.trim().slice(0, 200);
      if (cleanAlt) next.alt = cleanAlt;
      else delete next.alt;
    }

    if (typeof body.caption === "string") {
      const cleanCaption = body.caption.trim().slice(0, 120);
      if (cleanCaption) next.caption = cleanCaption;
      else delete next.caption;
    }

    if (typeof body.scene === "string" && VALID_SCENES.has(body.scene)) {
      next.scene = body.scene;
    }

    if (typeof body.objectPosition === "string") {
      const cleanPos = body.objectPosition.trim().slice(0, 40);
      if (/^[a-z0-9%\s.-]+$/i.test(cleanPos)) {
        next.objectPosition = cleanPos;
      }
    }

    if (typeof body.hidden === "boolean") {
      next.hidden = body.hidden;
    }

    next.updatedByUid = req.adminUser.uid;
    next.updatedAt = new Date().toISOString();

    if (
      !next.url &&
      !next.alt &&
      !next.caption &&
      !next.scene &&
      !next.objectPosition &&
      !next.hidden
    ) {
      delete manifest.images[key];
    } else {
      manifest.images[key] = next;
    }

    await r2Storage.writeManifest(manifest);
    const media = await r2Storage.listMedia(manifest);
    return res.json({
      ok: true,
      key,
      entry: manifest.images[key] || null,
      manifest,
      media,
      storage: r2Storage.getStatus(),
    });
  } catch (err) {
    console.error("Slot update error:", err.message);
    return res.status(500).json({ error: "Could not save slot changes." });
  }
});

// Delete/reset a slot override back to default scenic artwork
app.delete("/api/admin/slots/:key", requireAdminAuth, async (req, res) => {
  const key = req.params.key;
  if (!validSlotMap.has(key)) {
    return res.status(404).json({ error: "Unknown image slot key." });
  }
  try {
    const manifest = await r2Storage.readManifest();
    delete manifest.images[key];
    await r2Storage.writeManifest(manifest);
    const media = await r2Storage.listMedia(manifest);
    return res.json({
      ok: true,
      key,
      manifest,
      media,
      storage: r2Storage.getStatus(),
    });
  } catch (err) {
    console.error("Slot delete error:", err.message);
    return res.status(500).json({ error: "Could not reset slot." });
  }
});

// Delete an uploaded file from Cloudflare R2 / fallback and unlink it from any slots
app.delete("/api/admin/media/:filename", requireAdminAuth, async (req, res) => {
  try {
    const result = await r2Storage.deleteImage(req.params.filename);
    const manifest = await r2Storage.readManifest();
    const unlinkedSlots = [];

    for (const [slotKey, entry] of Object.entries(manifest.images)) {
      if (!entry) continue;
      const matchesKey = entry.r2Key === result.r2Key;
      const matchesUrl =
        typeof entry.url === "string" &&
        (entry.url.split("?")[0].endsWith(`/${result.filename}`));
      if (matchesKey || matchesUrl) {
        unlinkedSlots.push(slotKey);
        delete entry.url;
        delete entry.r2Key;
        delete entry.sourceType;
        if (!entry.alt && !entry.caption && !entry.scene && !entry.objectPosition && !entry.hidden) {
          delete manifest.images[slotKey];
        } else {
          entry.updatedByUid = req.adminUser.uid;
          entry.updatedAt = new Date().toISOString();
        }
      }
    }

    await r2Storage.writeManifest(manifest);
    const media = await r2Storage.listMedia(manifest);
    return res.json({
      ok: true,
      filename: result.filename,
      r2Key: result.r2Key,
      unlinkedSlots,
      manifest,
      media,
      storage: r2Storage.getStatus(),
    });
  } catch (err) {
    const status = err.status || 500;
    return res.status(status).json({ error: err.message || "Could not delete media file." });
  }
});

// Page routes
const PAGE_ROUTES = {
  "/": "index.html",
  "/index": "index.html",
  "/vision": "vision.html",
  "/packages": "packages.html",
  "/grand-sri-lanka": "grand-sri-lanka.html",
  "/cultural-journeys": "cultural-journeys.html",
  "/wildlife-adventures": "wildlife-adventures.html",
  "/tropical-escapes": "tropical-escapes.html",
  "/gallery": "gallery.html",
  "/contact": "contact.html",
  "/faq": "faq.html",
  "/reviews": "reviews.html",
  "/privacy-policy": "privacy-policy.html",
  "/terms": "terms.html",
  "/admin": "admin.html",
};

for (const [routePath, fileName] of Object.entries(PAGE_ROUTES)) {
  const paths =
    routePath === "/"
      ? ["/", "/index.html"]
      : [routePath, `${routePath}/`, `${routePath}.html`];
  app.get(paths, (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, fileName));
  });
}

app.use(express.static(PUBLIC_DIR));

app.use((_req, res) => {
  res.status(404).sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Vireya Ceylon server listening on http://${HOST}:${PORT}`);
});
