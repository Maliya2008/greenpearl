import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { R2Storage } from './lib/r2-storage.js';
import { MediaManager } from './lib/media-manager.js';
import { PackageManager } from './lib/package-manager.js';
import { requireFirebaseAdmin } from './lib/firebase-auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

const r2Storage = new R2Storage();
const mediaManager = new MediaManager(__dirname, r2Storage);
const packageManager = new PackageManager(__dirname);

app.use(express.json({ limit: '15mb' }));
app.use('/vendor/gsap', express.static(path.join(__dirname, 'node_modules', 'gsap', 'dist'), { maxAge: '7d' }));
app.use('/vendor/lenis', express.static(path.join(__dirname, 'node_modules', 'lenis', 'dist'), { maxAge: '7d' }));
app.use(
  express.static(path.join(__dirname, 'public'), {
    setHeaders: (res, filePath) => {
      if (/\.(html|js|css)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

const inquiries = [];
const subscribers = [];

app.post('/api/inquiries', (req, res) => {
  const { name, email, phone, tour, date, guests, message } = req.body || {};
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  const ref = `GP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  inquiries.push({
    ref,
    name: name.trim(),
    email: email.trim(),
    phone: typeof phone === 'string' ? phone.trim() : '',
    tour: typeof tour === 'string' ? tour.trim() : 'Custom Sri Lanka Tour',
    date: typeof date === 'string' ? date.trim() : '',
    guests: typeof guests === 'string' ? guests.trim() : '2 Adults',
    message: typeof message === 'string' ? message.trim() : '',
    createdAt: new Date().toISOString(),
  });
  return res.status(201).json({
    ok: true,
    reference: ref,
    message: `Thank you! Reference ${ref} received. Our Colombo team will reply within 24 hours.`,
  });
});

app.post('/api/newsletter', (req, res) => {
  const { email } = req.body || {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  subscribers.push({ email: email.trim(), createdAt: new Date().toISOString() });
  return res.status(201).json({ ok: true, email: email.trim() });
});

// Public Firebase client configuration + storage readiness for /admin login
app.get('/api/admin/firebase-config', (_req, res) => {
  let fileConfig = {};
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8');
    fileConfig = JSON.parse(raw);
  } catch (e) {}

  const apiKey = (process.env.FIREBASE_API_KEY || fileConfig.apiKey || '').trim();
  res.json({
    config: {
      apiKey,
      authDomain: (process.env.FIREBASE_AUTH_DOMAIN || fileConfig.authDomain || 'silver-booking-rsjh2.firebaseapp.com').trim(),
      projectId: (process.env.FIREBASE_PROJECT_ID || fileConfig.projectId || 'silver-booking-rsjh2').trim(),
      storageBucket: (process.env.FIREBASE_STORAGE_BUCKET || fileConfig.storageBucket || 'silver-booking-rsjh2.firebasestorage.app').trim(),
      messagingSenderId: (process.env.FIREBASE_MESSAGING_SENDER_ID || fileConfig.messagingSenderId || '1044368906250').trim(),
      appId: (process.env.FIREBASE_APP_ID || fileConfig.appId || '1:1044368906250:web:1d1c79fcdadb56ab94a7f3').trim(),
      firestoreDatabaseId: (
        process.env.FIREBASE_DATABASE_ID || fileConfig.firestoreDatabaseId || 'ai-studio-41b6d1de-a57d-4b40-af38-694b714cbd73'
      ).trim(),
    },
    authConfigured: Boolean(apiKey),
    r2Status: r2Storage.getStatus(),
  });
});

// Serve Cloudflare R2 objects to Site UI when R2_PUBLIC_URL is not set
app.use('/media/r2', async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).end();
  }
  try {
    const rawKey = decodeURIComponent(req.path.replace(/^\/+/, ''));
    const obj = await r2Storage.getObject(rawKey);
    res.setHeader('Content-Type', obj.contentType);
    res.setHeader('Cache-Control', obj.cacheControl);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (obj.contentType === 'image/svg+xml') {
      res.setHeader('Content-Security-Policy', "sandbox; default-src 'none';");
    }
    if (obj.etag) res.setHeader('ETag', obj.etag);
    if (obj.contentLength) res.setHeader('Content-Length', String(obj.contentLength));
    if (req.method === 'HEAD') return res.status(200).end();
    if (obj.body && typeof obj.body.pipe === 'function') {
      return obj.body.pipe(res);
    }
    const bytes = await obj.body.transformToByteArray();
    return res.send(Buffer.from(bytes));
  } catch (err) {
    if (err.name === 'NoSuchKey' || err.$metadata?.httpStatusCode === 404) {
      return res.status(404).json({ error: 'Image not found in Cloudflare R2.' });
    }
    return res.status(400).json({ error: err.message || 'Unable to load image from Cloudflare R2.' });
  }
});

// Protected Admin Media Manager API (Firebase ID Token verified)
app.get('/api/admin/pages', requireFirebaseAdmin, async (req, res) => {
  try {
    const pages = mediaManager.scanAllPages();
    let uploads = [];
    let r2Error = null;
    if (r2Storage.isConfigured()) {
      try {
        uploads = await r2Storage.listObjects();
      } catch (err) {
        r2Error = err.message;
      }
    }
    res.json({
      pages,
      uploads,
      r2Status: { ...r2Storage.getStatus(), error: r2Error },
      adminUser: req.adminUser,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/upload', requireFirebaseAdmin, async (req, res) => {
  try {
    const { filename, mimeType, dataBase64, pageId, slotId, alt, caption } = req.body || {};
    if (!dataBase64 || !mimeType) {
      return res.status(400).json({ error: 'Missing image file data.' });
    }
    const uploaded = await r2Storage.uploadBase64({ filename, mimeType, dataBase64 });
    let updatedSlot = null;
    if (pageId && slotId) {
      const result = mediaManager.updateSlot(pageId, slotId, { src: uploaded.url, alt, caption });
      updatedSlot = result.slot;
    }
    return res.status(201).json({ ok: true, file: uploaded, updatedSlot });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.get('/api/admin/uploads', requireFirebaseAdmin, async (_req, res) => {
  try {
    const uploads = await r2Storage.listObjects();
    res.json({ uploads, r2Status: r2Storage.getStatus() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/uploads', requireFirebaseAdmin, async (req, res) => {
  try {
    const key = (req.query.key || req.body?.key || '').toString();
    const deleted = await r2Storage.deleteObject(key);
    const url = r2Storage.getPublicUrl(deleted.key);
    const detachedSlots = mediaManager.detachR2Asset(url, deleted.key);
    res.json({ ok: true, key: deleted.key, detachedSlots });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/admin/uploads/:filename', requireFirebaseAdmin, async (req, res) => {
  try {
    const safeName = path.posix.basename(req.params.filename || '');
    const key = `greenpearl/${safeName}`;
    const deleted = await r2Storage.deleteObject(key);
    const url = r2Storage.getPublicUrl(deleted.key);
    const detachedSlots = mediaManager.detachR2Asset(url, deleted.key);
    res.json({ ok: true, key: deleted.key, detachedSlots });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/admin/slots/:pageId/:slotId', requireFirebaseAdmin, (req, res) => {
  try {
    const { src, alt, caption } = req.body || {};
    const result = mediaManager.updateSlot(req.params.pageId, req.params.slotId, { src, alt, caption });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/admin/slots/:pageId/:slotId', requireFirebaseAdmin, async (req, res) => {
  try {
    const existingSlot = mediaManager.getSlot(req.params.pageId, req.params.slotId);
    const result = mediaManager.deleteSlot(req.params.pageId, req.params.slotId);
    let r2Deleted = false;
    if (req.query.deleteFromR2 === 'true' && existingSlot?.r2Key && r2Storage.isConfigured()) {
      const stillReferenced = mediaManager
        .scanAllPages()
        .some((p) => p.sections.some((s) => s.slots.some((sl) => !sl.deleted && sl.r2Key === existingSlot.r2Key)));
      if (!stillReferenced) {
        await r2Storage.deleteObject(existingSlot.r2Key);
        r2Deleted = true;
      }
    }
    res.json({ ...result, r2Deleted });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/admin/slots/:pageId/:slotId/restore', requireFirebaseAdmin, (req, res) => {
  try {
    const result = mediaManager.restoreSlot(req.params.pageId, req.params.slotId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/admin/pages/:pageId/gallery', requireFirebaseAdmin, (req, res) => {
  try {
    const { src, alt, caption, category } = req.body || {};
    if (!src || typeof src !== 'string') {
      return res.status(400).json({ error: 'Image URL or uploaded file is required.' });
    }
    const result = mediaManager.addGalleryItem(req.params.pageId, { src, alt, caption, category });
    return res.status(201).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.post('/api/admin/pages/:pageId/hero', requireFirebaseAdmin, (req, res) => {
  try {
    const { src, alt } = req.body || {};
    if (!src || typeof src !== 'string') {
      return res.status(400).json({ error: 'Image URL or uploaded file is required.' });
    }
    const result = mediaManager.addHeroImage(req.params.pageId, { src, alt });
    return res.status(201).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.post('/api/admin/sync', requireFirebaseAdmin, (req, res) => {
  try {
    const { slots } = req.body || {};
    if (!Array.isArray(slots)) {
      return res.status(400).json({ error: 'slots array is required.' });
    }
    const applied = mediaManager.syncSlotsFromFirestore(slots);
    res.json({ ok: true, applied });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Public & Protected Tour Packages API
app.get('/api/packages', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.json({ packages: packageManager.listPackages({ includeDeleted: false }) });
});

app.get('/api/admin/packages', requireFirebaseAdmin, (_req, res) => {
  res.json({ packages: packageManager.listPackages({ includeDeleted: true }) });
});

app.post('/api/admin/packages', requireFirebaseAdmin, (req, res) => {
  try {
    const result = packageManager.createPackage(req.body || {});
    return res.status(201).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.post('/api/admin/packages/sync', requireFirebaseAdmin, (req, res) => {
  try {
    const { packages } = req.body || {};
    if (!Array.isArray(packages)) {
      return res.status(400).json({ error: 'packages array is required.' });
    }
    const synced = packageManager.syncFromFirestore(packages);
    return res.json({ ok: true, packages: synced });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.put('/api/admin/packages/:id', requireFirebaseAdmin, (req, res) => {
  try {
    const result = packageManager.updatePackage(req.params.id, req.body || {});
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.delete('/api/admin/packages/:id', requireFirebaseAdmin, (req, res) => {
  try {
    const result = packageManager.deletePackage(req.params.id);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.post('/api/admin/packages/:id/restore', requireFirebaseAdmin, (req, res) => {
  try {
    const result = packageManager.restorePackage(req.params.id);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

const routes = {
  '/': path.join(__dirname, 'greenpearl.html'),
  '/index.html': path.join(__dirname, 'greenpearl.html'),
  '/greenpearl.html': path.join(__dirname, 'greenpearl.html'),
  '/admin': path.join(__dirname, 'public', 'admin.html'),
  '/admin/': path.join(__dirname, 'public', 'admin.html'),
  '/admin.html': path.join(__dirname, 'public', 'admin.html'),
  '/explore': path.join(__dirname, 'public', 'explore.html'),
  '/destinations': path.join(__dirname, 'public', 'destinations.html'),
  '/packages': path.join(__dirname, 'public', 'packages.html'),
  '/gallery': path.join(__dirname, 'public', 'gallery.html'),
  '/contact': path.join(__dirname, 'public', 'contact.html'),
  '/cultural-triangle': path.join(__dirname, 'public', 'cultural-triangle.html'),
  '/south-coast-escape': path.join(__dirname, 'public', 'south-coast-escape.html'),
  '/yala-safari': path.join(__dirname, 'public', 'yala-safari.html'),
  '/hill-country-trails': path.join(__dirname, 'public', 'hill-country-trails.html'),
  '/honeymoon-special': path.join(__dirname, 'public', 'honeymoon-special.html'),
  '/grand-round-tour': path.join(__dirname, 'public', 'grand-round-tour.html'),
  '/privacy': path.join(__dirname, 'public', 'privacy.html'),
  '/terms': path.join(__dirname, 'public', 'terms.html'),
};

for (const [route, filePath] of Object.entries(routes)) {
  app.get(route, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(filePath);
  });
}

app.use((_req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'greenpearl.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Green Pearl server running at http://${HOST}:${PORT}`);
});
