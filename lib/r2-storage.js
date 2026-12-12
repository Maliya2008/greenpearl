import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import fs from "node:fs";
import path from "node:path";

const MEDIA_PREFIX = "media/";
const MANIFEST_R2_KEY = "_manifest/media-manifest.json";
const SAFE_FILENAME_RE = /^[a-zA-Z0-9_.-]+$/;

function getR2Config() {
  const accountId = (process.env.R2_ACCOUNT_ID || "").trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || "").trim();
  const bucketName = (process.env.R2_BUCKET_NAME || "").trim();
  const publicUrl = (process.env.R2_PUBLIC_URL || "").trim().replace(/\/+$/, "");

  const configured = Boolean(accountId && accessKeyId && secretAccessKey && bucketName);
  return {
    configured,
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
  };
}

let cachedClientKey = "";
let cachedClient = null;

function getS3Client() {
  const cfg = getR2Config();
  if (!cfg.configured) return null;

  const clientKey = `${cfg.accountId}:${cfg.accessKeyId}:${cfg.bucketName}`;
  if (cachedClient && cachedClientKey === clientKey) {
    return { client: cachedClient, cfg };
  }

  cachedClient = new S3Client({
    region: "auto",
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
  cachedClientKey = clientKey;
  return { client: cachedClient, cfg };
}

export function isR2Configured() {
  return getR2Config().configured;
}

export function getPublicUrlForKey(r2Key) {
  const cfg = getR2Config();
  const normalizedKey = String(r2Key || "").replace(/^\/+/, "");
  if (cfg.publicUrl) {
    return `${cfg.publicUrl}/${normalizedKey}`;
  }
  return `/r2/${normalizedKey}`;
}

export function normalizeMediaKey(keyOrFilename) {
  const raw = String(keyOrFilename || "").trim().replace(/^\/+/, "");
  if (!raw) return null;
  const withoutMediaPrefix = raw.startsWith(MEDIA_PREFIX) ? raw.slice(MEDIA_PREFIX.length) : raw;
  const base = path.basename(withoutMediaPrefix);
  if (
    !base ||
    base !== withoutMediaPrefix ||
    base.startsWith(".") ||
    !SAFE_FILENAME_RE.test(base)
  ) {
    return null;
  }
  return `${MEDIA_PREFIX}${base}`;
}

export function validateImageMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  switch (mimeType) {
    case "image/jpeg":
    case "image/jpg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "image/gif": {
      const header = buffer.subarray(0, 4).toString("ascii");
      return header === "GIF8";
    }
    case "image/webp": {
      const riff = buffer.subarray(0, 4).toString("ascii");
      const webp = buffer.subarray(8, 12).toString("ascii");
      return riff === "RIFF" && webp === "WEBP";
    }
    case "image/avif": {
      const ftyp = buffer.subarray(4, 12).toString("ascii");
      return ftyp.startsWith("ftypavif") || ftyp.startsWith("ftypavis") || ftyp.startsWith("ftypmif1");
    }
    default:
      return false;
  }
}

export function createR2Storage({ uploadsDir, manifestPath }) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });

  function readLocalManifest() {
    try {
      if (fs.existsSync(manifestPath)) {
        const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
        return {
          images: parsed && typeof parsed.images === "object" && parsed.images ? parsed.images : {},
          gallery: parsed && typeof parsed.gallery === "object" && parsed.gallery ? parsed.gallery : {},
          updatedAt: parsed?.updatedAt || null,
        };
      }
    } catch (err) {
      console.warn("Could not read local media-manifest.json:", err.message);
    }
    return { images: {}, gallery: {}, updatedAt: null };
  }

  function writeLocalManifest(manifest) {
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  }

  async function readManifest() {
    const r2 = getS3Client();
    if (!r2) {
      return readLocalManifest();
    }

    try {
      const out = await r2.client.send(
        new GetObjectCommand({
          Bucket: r2.cfg.bucketName,
          Key: MANIFEST_R2_KEY,
        })
      );
      const text = await out.Body.transformToString("utf-8");
      const parsed = JSON.parse(text);
      const manifest = {
        images: parsed && typeof parsed.images === "object" && parsed.images ? parsed.images : {},
        gallery: parsed && typeof parsed.gallery === "object" && parsed.gallery ? parsed.gallery : {},
        updatedAt: parsed?.updatedAt || null,
      };
      writeLocalManifest(manifest);
      return manifest;
    } catch (err) {
      const code = err?.name || err?.Code || "";
      if (code !== "NoSuchKey" && err?.$metadata?.httpStatusCode !== 404) {
        console.warn("Could not fetch R2 manifest, using local mirror:", err.message);
      }
      return readLocalManifest();
    }
  }

  async function writeManifest(manifest) {
    manifest.updatedAt = new Date().toISOString();
    writeLocalManifest(manifest);

    const r2 = getS3Client();
    if (!r2) return manifest;

    await r2.client.send(
      new PutObjectCommand({
        Bucket: r2.cfg.bucketName,
        Key: MANIFEST_R2_KEY,
        Body: Buffer.from(JSON.stringify(manifest, null, 2), "utf-8"),
        ContentType: "application/json; charset=utf-8",
        CacheControl: "no-store",
      })
    );
    return manifest;
  }

  async function uploadImage({ buffer, mimeType, filename }) {
    const r2Key = normalizeMediaKey(filename);
    if (!r2Key) {
      throw new Error("Invalid generated filename.");
    }
    const cleanFilename = path.basename(r2Key);
    const r2 = getS3Client();

    if (r2) {
      await r2.client.send(
        new PutObjectCommand({
          Bucket: r2.cfg.bucketName,
          Key: r2Key,
          Body: buffer,
          ContentType: mimeType,
          CacheControl: "public, max-age=31536000, immutable",
        })
      );
      return {
        storage: "r2",
        key: r2Key,
        filename: cleanFilename,
        url: getPublicUrlForKey(r2Key),
        size: buffer.length,
      };
    }

    const destPath = path.join(uploadsDir, cleanFilename);
    fs.writeFileSync(destPath, buffer);
    return {
      storage: "local-fallback",
      key: r2Key,
      filename: cleanFilename,
      url: `/r2/${r2Key}`,
      size: buffer.length,
    };
  }

  async function getImageObject(rawKeyOrFilename) {
    const r2Key = normalizeMediaKey(rawKeyOrFilename);
    if (!r2Key) return null;
    const cleanFilename = path.basename(r2Key);
    const r2 = getS3Client();

    if (r2) {
      try {
        const out = await r2.client.send(
          new GetObjectCommand({
            Bucket: r2.cfg.bucketName,
            Key: r2Key,
          })
        );
        return {
          source: "r2",
          key: r2Key,
          body: out.Body,
          contentType: out.ContentType || "application/octet-stream",
          contentLength: out.ContentLength,
          etag: out.ETag,
        };
      } catch (err) {
        if (err?.name === "NoSuchKey" || err?.$metadata?.httpStatusCode === 404) {
          return null;
        }
        throw err;
      }
    }

    const localPath = path.join(uploadsDir, cleanFilename);
    if (!localPath.startsWith(uploadsDir + path.sep) || !fs.existsSync(localPath)) {
      return null;
    }
    return {
      source: "local-fallback",
      key: r2Key,
      localPath,
    };
  }

  function buildUsageMap(manifest) {
    const usageMap = new Map();
    for (const [slotKey, entry] of Object.entries(manifest.images || {})) {
      if (!entry) continue;
      let fname = "";
      if (typeof entry.r2Key === "string" && entry.r2Key.trim()) {
        fname = path.basename(entry.r2Key.trim());
      } else if (typeof entry.url === "string" && entry.url.trim()) {
        const cleanUrl = entry.url.split("?")[0];
        if (cleanUrl.startsWith("/r2/") || cleanUrl.startsWith("/uploads/") || getR2Config().publicUrl && cleanUrl.startsWith(getR2Config().publicUrl)) {
          fname = path.basename(cleanUrl);
        }
      }
      if (fname) {
        if (!usageMap.has(fname)) usageMap.set(fname, []);
        usageMap.get(fname).push(slotKey);
      }
    }
    return usageMap;
  }

  async function listMedia(manifest) {
    const usageMap = buildUsageMap(manifest);
    const r2 = getS3Client();

    if (r2) {
      const items = [];
      let continuationToken;
      do {
        const out = await r2.client.send(
          new ListObjectsV2Command({
            Bucket: r2.cfg.bucketName,
            Prefix: MEDIA_PREFIX,
            MaxKeys: 500,
            ContinuationToken: continuationToken,
          })
        );
        for (const obj of out.Contents || []) {
          if (!obj.Key || obj.Key.endsWith("/")) continue;
          const filename = path.basename(obj.Key);
          items.push({
            key: obj.Key,
            filename,
            url: getPublicUrlForKey(obj.Key),
            size: Number(obj.Size || 0),
            createdAt: obj.LastModified ? obj.LastModified.toISOString() : new Date().toISOString(),
            storage: "r2",
            usedInSlots: usageMap.get(filename) || [],
          });
        }
        continuationToken = out.IsTruncated ? out.NextContinuationToken : undefined;
      } while (continuationToken && items.length < 1000);

      return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    const files = fs.readdirSync(uploadsDir, { withFileTypes: true });
    return files
      .filter((d) => d.isFile() && !d.name.startsWith("."))
      .map((d) => {
        const fullPath = path.join(uploadsDir, d.name);
        const stat = fs.statSync(fullPath);
        const r2Key = `${MEDIA_PREFIX}${d.name}`;
        return {
          key: r2Key,
          filename: d.name,
          url: `/r2/${r2Key}`,
          size: stat.size,
          createdAt: stat.mtime.toISOString(),
          storage: "local-fallback",
          usedInSlots: usageMap.get(d.name) || [],
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async function deleteImage(rawKeyOrFilename) {
    const r2Key = normalizeMediaKey(rawKeyOrFilename);
    if (!r2Key) {
      const err = new Error("Invalid media key or filename.");
      err.status = 400;
      throw err;
    }
    const filename = path.basename(r2Key);
    const r2 = getS3Client();

    if (r2) {
      await r2.client.send(
        new DeleteObjectCommand({
          Bucket: r2.cfg.bucketName,
          Key: r2Key,
        })
      );
      const localPath = path.join(uploadsDir, filename);
      if (localPath.startsWith(uploadsDir + path.sep) && fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
      return { r2Key, filename };
    }

    const localPath = path.join(uploadsDir, filename);
    if (!localPath.startsWith(uploadsDir + path.sep) || !fs.existsSync(localPath)) {
      const err = new Error("Media file not found.");
      err.status = 404;
      throw err;
    }
    fs.unlinkSync(localPath);
    return { r2Key, filename };
  }

  return {
    getStatus: () => {
      const cfg = getR2Config();
      return {
        r2Configured: cfg.configured,
        hasPublicUrl: Boolean(cfg.publicUrl),
        bucketName: cfg.bucketName ? cfg.bucketName : null,
        mode: cfg.configured ? "r2" : "local-fallback",
      };
    },
    readManifest,
    writeManifest,
    uploadImage,
    getImageObject,
    listMedia,
    deleteImage,
  };
}
