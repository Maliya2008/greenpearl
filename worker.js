import { PAGES_MANIFEST } from './lib/pages-manifest.js';
import firebaseConfig from './firebase-applet-config.json';

const DEFAULT_PROJECT_ID = 'silver-booking-rsjh2';
const DEFAULT_ADMIN_EMAILS = 'mchethiyabandara@gmail.com,merlinfiverr0@gmail.com';
const KEY_PREFIX = 'greenpearl/';
const MANIFEST_OBJECT_KEY = '_config/site-media.json';
const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

const PACKAGE_CATEGORIES = ['culture', 'beach', 'wildlife', 'adventure'];
const DEFAULT_PACKAGES = [
  {
    id: 'cultural-triangle',
    slotId: 'packages-0',
    title: 'Cultural Triangle Explorer',
    category: 'culture',
    badge: 'Best Seller',
    duration: '5 Days',
    description: 'Sigiriya, Dambulla, Polonnaruwa & Kandy with a private historian guide.',
    features: ['Sigiriya', 'Temple of Tooth', '4★ Hotels'],
    price: '$649',
    priceUnit: 'per person',
    image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80',
    link: '/cultural-triangle.html',
    sortOrder: 0,
    deleted: false,
    customAdded: false,
  },
  {
    id: 'south-coast-escape',
    slotId: 'packages-1',
    title: 'South Coast Beach Escape',
    category: 'beach',
    badge: 'Popular',
    duration: '6 Days',
    description: 'Galle Fort, Mirissa whales, surf lessons and sunset stilt fishermen.',
    features: ['Whale Watching', 'Surf Lesson', 'Beach Villa'],
    price: '$589',
    priceUnit: 'per person',
    image: 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=800&q=80',
    link: '/south-coast-escape.html',
    sortOrder: 1,
    deleted: false,
    customAdded: false,
  },
  {
    id: 'yala-safari',
    slotId: 'packages-2',
    title: 'Yala & Udawalawe Safari',
    category: 'wildlife',
    badge: 'Wild Pick',
    duration: '4 Days',
    description: 'Leopard safaris, elephant orphanage and a luxury tented camp.',
    features: ['2 Safaris', 'Tented Camp', 'Naturalist'],
    price: '$720',
    priceUnit: 'per person',
    image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=800&q=80',
    link: '/yala-safari.html',
    sortOrder: 2,
    deleted: false,
    customAdded: false,
  },
  {
    id: 'hill-country-trails',
    slotId: 'packages-3',
    title: 'Hill Country & Tea Trails',
    category: 'adventure',
    badge: 'Scenic',
    duration: '7 Days',
    description: "Ella Gap train, tea factory tours, Little Adam's Peak and waterfalls.",
    features: ['Scenic Train', 'Tea Tasting', 'Hiking'],
    price: '$810',
    priceUnit: 'per person',
    image: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80',
    link: '/hill-country-trails.html',
    sortOrder: 3,
    deleted: false,
    customAdded: false,
  },
  {
    id: 'honeymoon-special',
    slotId: 'packages-4',
    title: 'Honeymoon in Paradise',
    category: 'beach',
    badge: 'Romantic',
    duration: '8 Days',
    description: 'Private pool villa, couple spa, sunset cruise and candle-lit dinner.',
    features: ['Pool Villa', 'Spa', 'Sunset Cruise'],
    price: '$1,290',
    priceUnit: 'per couple',
    image: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=800&q=80',
    link: '/honeymoon-special.html',
    sortOrder: 4,
    deleted: false,
    customAdded: false,
  },
  {
    id: 'grand-round-tour',
    slotId: 'packages-5',
    title: 'Grand Round Sri Lanka',
    category: 'adventure',
    badge: 'Grand Tour',
    duration: '12 Days',
    description: 'The full island — culture, coast, hills and wildlife in one epic loop.',
    features: ['All Highlights', 'Private Guide', 'All Transfers'],
    price: '$1,450',
    priceUnit: 'per person',
    image: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80',
    link: '/grand-round-tour.html',
    sortOrder: 5,
    deleted: false,
    customAdded: false,
  },
];

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
};

const PAGE_ROUTE_MAP = {
  '/': { asset: '/index.html', pageId: 'home' },
  '/index.html': { asset: '/index.html', pageId: 'home' },
  '/greenpearl.html': { asset: '/greenpearl.html', pageId: 'home' },
  '/admin': { asset: '/admin.html', pageId: null },
  '/admin/': { asset: '/admin.html', pageId: null },
  '/admin.html': { asset: '/admin.html', pageId: null },
  '/explore': { asset: '/explore.html', pageId: 'explore' },
  '/explore.html': { asset: '/explore.html', pageId: 'explore' },
  '/destinations': { asset: '/destinations.html', pageId: 'destinations' },
  '/destinations.html': { asset: '/destinations.html', pageId: 'destinations' },
  '/packages': { asset: '/packages.html', pageId: 'packages' },
  '/packages.html': { asset: '/packages.html', pageId: 'packages' },
  '/gallery': { asset: '/gallery.html', pageId: 'gallery' },
  '/gallery.html': { asset: '/gallery.html', pageId: 'gallery' },
  '/contact': { asset: '/contact.html', pageId: 'contact' },
  '/contact.html': { asset: '/contact.html', pageId: 'contact' },
  '/cultural-triangle': { asset: '/cultural-triangle.html', pageId: 'cultural-triangle' },
  '/cultural-triangle.html': { asset: '/cultural-triangle.html', pageId: 'cultural-triangle' },
  '/south-coast-escape': { asset: '/south-coast-escape.html', pageId: 'south-coast-escape' },
  '/south-coast-escape.html': { asset: '/south-coast-escape.html', pageId: 'south-coast-escape' },
  '/yala-safari': { asset: '/yala-safari.html', pageId: 'yala-safari' },
  '/yala-safari.html': { asset: '/yala-safari.html', pageId: 'yala-safari' },
  '/hill-country-trails': { asset: '/hill-country-trails.html', pageId: 'hill-country-trails' },
  '/hill-country-trails.html': { asset: '/hill-country-trails.html', pageId: 'hill-country-trails' },
  '/honeymoon-special': { asset: '/honeymoon-special.html', pageId: 'honeymoon-special' },
  '/honeymoon-special.html': { asset: '/honeymoon-special.html', pageId: 'honeymoon-special' },
  '/grand-round-tour': { asset: '/grand-round-tour.html', pageId: 'grand-round-tour' },
  '/grand-round-tour.html': { asset: '/grand-round-tour.html', pageId: 'grand-round-tour' },
  '/privacy': { asset: '/privacy.html', pageId: 'privacy' },
  '/privacy.html': { asset: '/privacy.html', pageId: 'privacy' },
  '/terms': { asset: '/terms.html', pageId: 'terms' },
  '/terms.html': { asset: '/terms.html', pageId: 'terms' },
};

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

let jwksCache = { keys: [], expiresAt: 0 };
let memoryState = { slots: {}, customGallery: [], customHero: [], packages: null };

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function base64UrlToUint8Array(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function base64ToUint8Array(base64Str) {
  const binary = atob(base64Str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(data) {
  const input = typeof data === 'string' ? textEncoder.encode(data) : data;
  const hash = await crypto.subtle.digest('SHA-256', input);
  return toHex(hash);
}

async function hmacSha256(keyData, message) {
  const rawKey = typeof keyData === 'string' ? textEncoder.encode(keyData) : keyData;
  const key = await crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', key, textEncoder.encode(message));
}

function getAllowedAdminEmails(env) {
  const raw = (env.ADMIN_EMAILS || DEFAULT_ADMIN_EMAILS).trim();
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function fetchFirebaseJwks(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && jwksCache.keys.length && now < jwksCache.expiresAt) {
    return jwksCache.keys;
  }
  const resp = await fetch(FIREBASE_JWKS_URL);
  if (!resp.ok) {
    throw new Error('Unable to fetch Firebase public signing keys.');
  }
  const data = await resp.json();
  const cacheHeader = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheHeader.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 300_000;
  jwksCache = {
    keys: Array.isArray(data.keys) ? data.keys : [],
    expiresAt: now + Math.max(60_000, maxAgeMs),
  };
  return jwksCache.keys;
}

async function verifyFirebaseAdmin(request, env) {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return {
      error: jsonResponse(
        { error: 'Authentication required. Please sign in to the admin panel.' },
        401
      ),
    };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { error: jsonResponse({ error: 'Missing Firebase authentication token.' }, 401) };
  }

  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Malformed JWT');
    }
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(textDecoder.decode(base64UrlToUint8Array(headerB64)));
    const payload = JSON.parse(textDecoder.decode(base64UrlToUint8Array(payloadB64)));

    if (header.alg !== 'RS256' || !header.kid) {
      throw new Error('Unsupported token algorithm');
    }

    let keys = await fetchFirebaseJwks(false);
    let jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) {
      keys = await fetchFirebaseJwks(true);
      jwk = keys.find((k) => k.kid === header.kid);
    }
    if (!jwk) {
      throw new Error('Unknown signing key');
    }

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const validSig = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      base64UrlToUint8Array(sigB64),
      textEncoder.encode(`${headerB64}.${payloadB64}`)
    );
    if (!validSig) {
      throw new Error('Invalid token signature');
    }

    const projectId = (env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID).trim();
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== projectId ||
      payload.iss !== `https://securetoken.google.com/${projectId}` ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300
    ) {
      throw new Error('Invalid token claims');
    }

    if (!payload.email_verified) {
      return {
        error: jsonResponse(
          { error: 'Your Firebase account email must be verified before accessing admin actions.' },
          403
        ),
      };
    }

    const email = (payload.email || '').toLowerCase();
    const allowedEmails = getAllowedAdminEmails(env);
    if (allowedEmails.length > 0 && !allowedEmails.includes(email)) {
      return {
        error: jsonResponse(
          { error: `Account ${payload.email || 'unknown'} is not authorized as a Green Pearl administrator.` },
          403
        ),
      };
    }

    return {
      adminUser: {
        uid: payload.sub,
        email: payload.email || '',
        name: payload.name || '',
      },
    };
  } catch {
    return {
      error: jsonResponse(
        { error: 'Invalid or expired Firebase session. Please sign in again.' },
        401
      ),
    };
  }
}

function getR2BucketBinding(env) {
  return env.greenpearltravels || env.R2_BUCKET || null;
}

function getR2Config(env) {
  const accountId = (env.R2_ACCOUNT_ID || '').trim();
  const accessKeyId = (env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (env.R2_SECRET_ACCESS_KEY || '').trim();
  const bucketName = (env.R2_BUCKET_NAME || '').trim();
  const publicUrl = (env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');
  const explicitEndpoint = (env.R2_ENDPOINT || '').trim().replace(/\/+$/, '');
  const endpoint =
    explicitEndpoint || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');
  const binding = getR2BucketBinding(env);

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
    endpoint,
    hasBinding: Boolean(binding),
  };
}

function getR2Status(env) {
  const cfg = getR2Config(env);
  if (cfg.hasBinding) {
    return {
      configured: true,
      missing: [],
      bucket: cfg.bucketName || (env.greenpearltravels ? 'greenpearltravels' : 'R2_BUCKET'),
      publicUrl: cfg.publicUrl || null,
      servingMode: cfg.publicUrl ? 'r2-public-url' : 'r2-server-proxy',
    };
  }
  const missing = [];
  if (!cfg.endpoint) missing.push('R2_ACCOUNT_ID');
  if (!cfg.accessKeyId) missing.push('R2_ACCESS_KEY_ID');
  if (!cfg.secretAccessKey) missing.push('R2_SECRET_ACCESS_KEY');
  if (!cfg.bucketName) missing.push('R2_BUCKET_NAME');

  return {
    configured: missing.length === 0,
    missing,
    bucket: cfg.bucketName || null,
    publicUrl: cfg.publicUrl || null,
    servingMode: cfg.publicUrl ? 'r2-public-url' : 'r2-server-proxy',
  };
}

function getR2PublicUrl(env, key) {
  const cfg = getR2Config(env);
  const cleanKey = String(key || '').replace(/^\/+/, '');
  if (cfg.publicUrl) {
    return `${cfg.publicUrl}/${cleanKey}`;
  }
  return `/media/r2/${cleanKey}`;
}

function validateR2MediaKey(key) {
  if (!key || typeof key !== 'string') {
    throw new Error('Invalid Cloudflare R2 object key.');
  }
  const normalized = key.replace(/^\/+/, '');
  if (
    normalized.includes('..') ||
    normalized.includes('\\') ||
    normalized.includes('\0') ||
    !normalized.startsWith(KEY_PREFIX)
  ) {
    throw new Error('Object key is outside allowed media prefix.');
  }
  return normalized;
}

function extractKeyFromUrl(env, url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/media/r2/')) {
    const candidate = trimmed.slice('/media/r2/'.length).split('?')[0];
    try {
      return validateR2MediaKey(candidate);
    } catch {
      return null;
    }
  }
  const cfg = getR2Config(env);
  if (cfg.publicUrl && trimmed.startsWith(`${cfg.publicUrl}/`)) {
    const candidate = trimmed.slice(cfg.publicUrl.length + 1).split('?')[0];
    try {
      return validateR2MediaKey(candidate);
    } catch {
      return null;
    }
  }
  return null;
}

function encodeS3Path(rawPath) {
  return rawPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

async function r2S3Request(env, { method = 'GET', objectKey = '', query = {}, body = null, headers = {} }) {
  const cfg = getR2Config(env);
  if (!cfg.endpoint || !cfg.accessKeyId || !cfg.secretAccessKey || !cfg.bucketName) {
    throw new Error(
      'Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME in Cloudflare Worker secrets.'
    );
  }

  const endpointUrl = new URL(cfg.endpoint);
  const basePath = endpointUrl.pathname.replace(/\/+$/, '');
  const cleanKey = objectKey ? objectKey.replace(/^\/+/, '') : '';
  const canonicalUri = cleanKey
    ? `${basePath}/${encodeURIComponent(cfg.bucketName)}/${encodeS3Path(cleanKey)}`
    : `${basePath}/${encodeURIComponent(cfg.bucketName)}`;

  const queryPairs = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  const canonicalQuery = queryPairs.join('&');

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = body ? await sha256Hex(body) : await sha256Hex('');

  const lowerHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    lowerHeaders[k.toLowerCase()] = String(v).trim();
  }
  lowerHeaders.host = endpointUrl.host;
  lowerHeaders['x-amz-date'] = amzDate;
  lowerHeaders['x-amz-content-sha256'] = payloadHash;

  const sortedHeaderKeys = Object.keys(lowerHeaders).sort();
  const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${lowerHeaders[k]}\n`).join('');
  const signedHeaders = sortedHeaderKeys.join(';');

  const canonicalRequest = [
    method.toUpperCase(),
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    await sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = await hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = await hmacSha256(kDate, 'auto');
  const kService = await hmacSha256(kRegion, 's3');
  const kSigning = await hmacSha256(kService, 'aws4_request');
  const signature = toHex(await hmacSha256(kSigning, stringToSign));

  const authorization = `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const targetUrl = `${endpointUrl.origin}${canonicalUri}${canonicalQuery ? `?${canonicalQuery}` : ''}`;

  return fetch(targetUrl, {
    method: method.toUpperCase(),
    headers: {
      ...lowerHeaders,
      authorization,
    },
    body: body || undefined,
  });
}

function unescapeXml(str) {
  return String(str || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseListObjectsXml(xmlText) {
  const items = [];
  const blockRegex = /<Contents>([\s\S]*?)<\/Contents>/g;
  let match;
  while ((match = blockRegex.exec(xmlText)) !== null) {
    const block = match[1];
    const keyMatch = block.match(/<Key>([\s\S]*?)<\/Key>/);
    if (!keyMatch) continue;
    const key = unescapeXml(keyMatch[1]);
    if (!key || key.endsWith('/')) continue;
    const sizeMatch = block.match(/<Size>(\d+)<\/Size>/);
    const modMatch = block.match(/<LastModified>([\s\S]*?)<\/LastModified>/);
    items.push({
      key,
      size: sizeMatch ? Number(sizeMatch[1]) : 0,
      lastModified: modMatch ? unescapeXml(modMatch[1]) : new Date().toISOString(),
    });
  }
  return items;
}

async function r2ListObjects(env) {
  const bucket = getR2BucketBinding(env);
  if (bucket) {
    const listed = await bucket.list({ prefix: KEY_PREFIX, limit: 500 });
    return (listed.objects || [])
      .filter((obj) => obj.key && !obj.key.endsWith('/'))
      .map((obj) => ({
        key: obj.key,
        filename: obj.key.split('/').pop(),
        url: getR2PublicUrl(env, obj.key),
        size: obj.size || 0,
        storage: 'r2',
        createdAt: obj.uploaded ? obj.uploaded.toISOString() : new Date().toISOString(),
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  if (!getR2Status(env).configured) return [];
  const resp = await r2S3Request(env, {
    method: 'GET',
    query: { 'list-type': '2', prefix: KEY_PREFIX, 'max-keys': '500' },
  });
  if (!resp.ok) {
    throw new Error(`R2 list failed (${resp.status})`);
  }
  const xml = await resp.text();
  return parseListObjectsXml(xml)
    .map((obj) => ({
      key: obj.key,
      filename: obj.key.split('/').pop(),
      url: getR2PublicUrl(env, obj.key),
      size: obj.size,
      storage: 'r2',
      createdAt: obj.lastModified,
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function r2GetRawObject(env, key) {
  const bucket = getR2BucketBinding(env);
  if (bucket) {
    const obj = await bucket.get(key);
    if (!obj) return null;
    return {
      body: obj.body,
      contentType: obj.httpMetadata?.contentType || 'application/octet-stream',
      cacheControl: obj.httpMetadata?.cacheControl || 'public, max-age=31536000, immutable',
      etag: obj.httpEtag || '',
      contentLength: obj.size,
    };
  }
  const resp = await r2S3Request(env, { method: 'GET', objectKey: key });
  if (resp.status === 404) return null;
  if (!resp.ok) {
    throw new Error(`R2 read failed (${resp.status})`);
  }
  return {
    body: resp.body,
    contentType: resp.headers.get('content-type') || 'application/octet-stream',
    cacheControl: resp.headers.get('cache-control') || 'public, max-age=31536000, immutable',
    etag: resp.headers.get('etag') || '',
    contentLength: resp.headers.get('content-length') || '',
  };
}

async function r2PutRawObject(env, key, bodyBytes, contentType, cacheControl) {
  const bucket = getR2BucketBinding(env);
  if (bucket) {
    await bucket.put(key, bodyBytes, {
      httpMetadata: { contentType, cacheControl },
    });
    return;
  }
  const resp = await r2S3Request(env, {
    method: 'PUT',
    objectKey: key,
    body: bodyBytes,
    headers: {
      'content-type': contentType,
      'cache-control': cacheControl,
    },
  });
  if (!resp.ok) {
    throw new Error(`R2 upload failed (${resp.status})`);
  }
}

async function r2DeleteRawObject(env, key) {
  const bucket = getR2BucketBinding(env);
  if (bucket) {
    await bucket.delete(key);
    return;
  }
  const resp = await r2S3Request(env, { method: 'DELETE', objectKey: key });
  if (!resp.ok && resp.status !== 204 && resp.status !== 404) {
    throw new Error(`R2 delete failed (${resp.status})`);
  }
}

async function loadSiteOverrides(env) {
  if (!getR2Status(env).configured) {
    return memoryState;
  }
  try {
    const obj = await r2GetRawObject(env, MANIFEST_OBJECT_KEY);
    if (!obj) return { slots: {}, customGallery: [], customHero: [], packages: null };
    const text = await new Response(obj.body).text();
    const parsed = JSON.parse(text);
    const state = {
      slots: parsed && typeof parsed.slots === 'object' && parsed.slots ? parsed.slots : {},
      customGallery: Array.isArray(parsed?.customGallery) ? parsed.customGallery : [],
      customHero: Array.isArray(parsed?.customHero) ? parsed.customHero : [],
      packages: Array.isArray(parsed?.packages) ? parsed.packages : null,
    };
    memoryState = state;
    return state;
  } catch {
    return memoryState;
  }
}

async function saveSiteOverrides(env, state) {
  memoryState = state;
  if (!getR2Status(env).configured) {
    return;
  }
  const bytes = textEncoder.encode(JSON.stringify(state));
  await r2PutRawObject(
    env,
    MANIFEST_OBJECT_KEY,
    bytes,
    'application/json; charset=utf-8',
    'no-store'
  );
}

function validateSlotId(slotId) {
  if (!slotId || typeof slotId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(slotId)) {
    throw new Error('Invalid image slot identifier.');
  }
  return slotId;
}

function validateImageUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Only http(s) or relative image URLs are allowed.');
    }
    return trimmed;
  } catch {
    throw new Error('Please enter a valid image URL starting with https://, http://, or /.');
  }
}

function buildMergedPages(env, state) {
  return PAGES_MANIFEST.map((page) => {
    const sections = page.sections.map((sec) => {
      const mergedSlots = sec.slots.map((slot) => {
        const key = `${page.id}:${slot.slotId}`;
        const ov = state.slots[key];
        if (!ov) {
          const r2Key = extractKeyFromUrl(env, slot.src);
          return { ...slot, r2Key, storage: r2Key ? 'r2' : 'external' };
        }
        const src = ov.deleted ? ov.prevSrc || slot.src : ov.src ?? slot.src;
        const r2Key = extractKeyFromUrl(env, src);
        return {
          ...slot,
          src,
          alt: ov.alt ?? slot.alt,
          caption: ov.caption ?? slot.caption,
          deleted: Boolean(ov.deleted),
          r2Key,
          storage: r2Key ? 'r2' : 'external',
          isModified: Boolean(slot.defaultSrc && (ov.deleted || src !== slot.defaultSrc)),
        };
      });

      if (sec.id === 'hero') {
        const customHeroes = (state.customHero || []).filter((item) => item.pageId === page.id);
        customHeroes.forEach((item, i) => {
          const r2Key = extractKeyFromUrl(env, item.src);
          mergedSlots.push({
            slotId: item.slotId,
            pageId: page.id,
            sectionId: 'hero',
            sectionName: 'Hero Banner',
            label: item.alt || `Hero Slide ${mergedSlots.length + i + 1}`,
            caption: '',
            category: '',
            src: item.src,
            alt: item.alt || '',
            r2Key,
            storage: r2Key ? 'r2' : 'external',
            deleted: false,
            customAdded: true,
            defaultSrc: null,
            isModified: true,
          });
        });
      }

      if (sec.id === 'gallery') {
        const customForPage = (state.customGallery || []).filter((item) => item.pageId === page.id);
        for (const item of [...customForPage].reverse()) {
          const r2Key = extractKeyFromUrl(env, item.src);
          mergedSlots.unshift({
            slotId: item.slotId,
            pageId: page.id,
            sectionId: 'gallery',
            sectionName: 'Photo Gallery',
            label: item.caption || item.alt || 'Gallery image',
            caption: item.caption || '',
            category: item.category || '',
            src: item.src,
            alt: item.alt || '',
            r2Key,
            storage: r2Key ? 'r2' : 'external',
            deleted: false,
            customAdded: true,
            defaultSrc: null,
            isModified: true,
          });
        }
      }

      return { ...sec, slots: mergedSlots };
    });

    const allSlots = sections.flatMap((s) => s.slots);
    return {
      ...page,
      sections,
      totalImages: allSlots.length,
      activeImages: allSlots.filter((s) => !s.deleted).length,
      deletedImages: allSlots.filter((s) => s.deleted).length,
    };
  });
}

function findSlotInPages(pages, pageId, slotId) {
  const page = pages.find((p) => p.id === pageId);
  if (!page) return null;
  return page.sections.flatMap((s) => s.slots).find((s) => s.slotId === slotId) || null;
}

function getWorkerPackages(state, includeDeleted = true) {
  const base =
    Array.isArray(state.packages) && state.packages.length > 0
      ? state.packages.map((p, idx) => normalizeWorkerPackage(p, idx))
      : DEFAULT_PACKAGES.map((p) => ({ ...p, features: [...p.features] }));
  base.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  return includeDeleted ? base : base.filter((p) => !p.deleted);
}

function sanitizePackageFeatures(input) {
  const raw = Array.isArray(input) ? input : typeof input === 'string' ? input.split(',') : [];
  return raw
    .map((f) => String(f || '').trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 8);
}

function normalizeWorkerPackage(pkg, idx = 0) {
  const def = DEFAULT_PACKAGES.find((d) => d.id === pkg.id);
  const category = PACKAGE_CATEGORIES.includes(pkg.category) ? pkg.category : def?.category || 'adventure';
  return {
    id: String(pkg.id || `pkg-${idx}`).slice(0, 128),
    slotId: pkg.slotId || def?.slotId || `packages-${idx}`,
    title: String(pkg.title || def?.title || 'Sri Lanka Tour').slice(0, 120),
    category,
    badge: String(pkg.badge ?? def?.badge ?? '').slice(0, 40),
    duration: String(pkg.duration || def?.duration || '5 Days').slice(0, 40),
    description: String(pkg.description ?? def?.description ?? '').slice(0, 500),
    features: sanitizePackageFeatures(pkg.features ?? def?.features ?? []),
    price: String(pkg.price || def?.price || '$599').slice(0, 30),
    priceUnit: String(pkg.priceUnit ?? def?.priceUnit ?? 'per person').slice(0, 40),
    image: String(pkg.image ?? def?.image ?? '').slice(0, 600),
    link: String(pkg.link ?? def?.link ?? `/contact.html?tour=${encodeURIComponent(pkg.title || '')}`).slice(0, 300),
    sortOrder: Number.isFinite(Number(pkg.sortOrder)) ? Number(pkg.sortOrder) : idx,
    deleted: Boolean(pkg.deleted),
    customAdded: typeof pkg.customAdded === 'boolean' ? pkg.customAdded : !def,
  };
}

function sanitizePackagePayload(payload = {}, existing = null, nextOrder = 0) {
  const title = String(payload.title ?? existing?.title ?? '').trim().slice(0, 120);
  if (!title) throw new Error('Package name is required.');
  const catRaw = String(payload.category ?? existing?.category ?? 'adventure').trim().toLowerCase();
  const category = PACKAGE_CATEGORIES.includes(catRaw) ? catRaw : 'adventure';
  const badge = String(payload.badge ?? existing?.badge ?? '').trim().slice(0, 40);
  const duration = String(payload.duration ?? existing?.duration ?? '5 Days')
    .replace(/^⏱\s*/, '')
    .trim()
    .slice(0, 40);
  if (!duration) throw new Error('Duration is required.');
  const description = String(payload.description ?? existing?.description ?? '').trim().slice(0, 500);
  const features =
    payload.features !== undefined
      ? sanitizePackageFeatures(payload.features)
      : [...(existing?.features || [])];
  const price = String(payload.price ?? existing?.price ?? '$599').trim().slice(0, 30);
  if (!price) throw new Error('Price is required.');
  const priceUnit = String(payload.priceUnit ?? existing?.priceUnit ?? 'per person').trim().slice(0, 40);
  const image = validateImageUrl(payload.image !== undefined ? payload.image : existing?.image || '');
  const defaultLink = `/contact.html?tour=${encodeURIComponent(title)}`;
  const link = validateImageUrl(payload.link !== undefined ? payload.link : existing?.link || defaultLink) || defaultLink;
  const sortOrder = Number.isFinite(Number(payload.sortOrder))
    ? Math.max(0, Math.min(10000, Math.round(Number(payload.sortOrder))))
    : existing?.sortOrder ?? nextOrder;

  return {
    title,
    category,
    badge,
    duration,
    description,
    features,
    price,
    priceUnit,
    image: image.slice(0, 600),
    link: link.slice(0, 300),
    sortOrder,
  };
}

function renderWorkerPackageCardHtml(pkg, idx, ctaLabel = 'Book →') {
  const slotId = pkg.slotId || `packages-${idx}`;
  const cleanTitle = escapeHtml(pkg.title);
  const cleanDesc = escapeHtml(pkg.description);
  const cleanBadge = escapeHtml(pkg.badge || 'Featured');
  const cleanDuration = escapeHtml(String(pkg.duration || '5 Days').replace(/^⏱\s*/, ''));
  const cleanPrice = escapeHtml(pkg.price || '$599');
  const cleanUnit = escapeHtml(pkg.priceUnit || 'per person');
  const cleanImage = escapeHtml(
    pkg.image || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80'
  );
  const cleanLink = escapeHtml(pkg.link || `/contact.html?tour=${encodeURIComponent(pkg.title)}`);
  const waHref = escapeHtml(
    `https://wa.me/94757746891?text=${encodeURIComponent(`Hello Green Pearl! I'm interested in the ${pkg.title} tour package.`)}`
  );
  const cleanCat = escapeHtml(pkg.category || 'adventure');
  const featsHtml = (Array.isArray(pkg.features) ? pkg.features : [])
    .slice(0, 8)
    .map((f) => `<span>${escapeHtml(f)}</span>`)
    .join('');

  return `<article class="pkg-card reveal" data-pkg-id="${escapeHtml(pkg.id)}" data-cat="${cleanCat}"><div class="pkg-img"><a href="${cleanLink}"><img loading="lazy" decoding="async" src="${cleanImage}" alt="${cleanTitle}" data-slot="${escapeHtml(slotId)}"></a><span class="pkg-badge">${cleanBadge}</span><span class="pkg-days">⏱ ${cleanDuration}</span></div><div class="pkg-body"><h3><a href="${cleanLink}">${cleanTitle}</a></h3><p>${cleanDesc}</p><div class="pkg-feats">${featsHtml}</div><div class="pkg-foot"><div class="pkg-price"><small>From</small><strong>${cleanPrice}</strong><small>${cleanUnit}</small></div><a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">${escapeHtml(ctaLabel)}</a></div></div></article>`;
}

function transformHtmlWithOverrides(response, pageId, state) {
  const customItems = (state.customGallery || []).filter((c) => c.pageId === pageId && !c.deleted);
  const customHeroItems = (state.customHero || []).filter((c) => c.pageId === pageId && !c.deleted);
  const hasPackagesOverride =
    Array.isArray(state.packages) &&
    state.packages.length > 0 &&
    (pageId === 'home' || pageId === 'packages' || pageId === 'contact');
  const pageSlotPrefix = `${pageId}:`;
  const hasAnyOverride =
    customItems.length > 0 ||
    customHeroItems.length > 0 ||
    hasPackagesOverride ||
    Object.keys(state.slots).some((k) => k.startsWith(pageSlotPrefix));

  if (!hasAnyOverride) {
    const out = new Response(response.body, response);
    out.headers.set('Cache-Control', 'no-cache');
    return out;
  }

  const rewriter = new HTMLRewriter()
    .on('img[data-slot]', {
      element(el) {
        const slotId = el.getAttribute('data-slot');
        const ov = state.slots[`${pageId}:${slotId}`];
        if (!ov) return;
        if (ov.deleted) {
          if (ov.prevSrc) el.setAttribute('data-prev-src', ov.prevSrc);
          el.setAttribute('data-gp-deleted', 'true');
          el.setAttribute('src', '');
          el.setAttribute('hidden', 'hidden');
        } else {
          if (ov.src) el.setAttribute('src', ov.src);
          if (typeof ov.alt === 'string') el.setAttribute('alt', ov.alt);
          el.removeAttribute('data-gp-deleted');
          el.removeAttribute('data-prev-src');
          el.removeAttribute('hidden');
        }
      },
    })
    .on('figure.g-item[data-fig-slot]', {
      element(el) {
        const slotId = el.getAttribute('data-fig-slot');
        const ov = state.slots[`${pageId}:${slotId}`];
        if (!ov) return;
        if (ov.deleted) {
          el.setAttribute('hidden', 'hidden');
        } else {
          el.removeAttribute('hidden');
        }
      },
    })
    .on('figcaption[data-cap-slot]', {
      element(el) {
        const slotId = el.getAttribute('data-cap-slot');
        const ov = state.slots[`${pageId}:${slotId}`];
        if (ov && !ov.deleted && typeof ov.caption === 'string' && ov.caption.trim()) {
          el.setInnerContent(ov.caption.trim());
        }
      },
    });

  if (customItems.length > 0) {
    rewriter.on('#galleryGrid', {
      element(el) {
        const markup = customItems
          .map((item) => {
            const catAttr = pageId === 'gallery' ? ` data-gcat="${escapeHtml(item.category || 'beach')}"` : '';
            return `<figure class="g-item reveal visible" data-gp-custom="true"${catAttr}><img loading="lazy" decoding="async" data-slot="${escapeHtml(item.slotId)}" src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt || item.caption || 'Green Pearl gallery image')}"><figcaption>${escapeHtml(item.caption || '✨ Sri Lanka Moment')}</figcaption></figure>`;
          })
          .join('');
        el.prepend(markup, { html: true });
      },
    });
  }

  if (customHeroItems.length > 0) {
    rewriter.on('.hero-bg', {
      element(el) {
        const markup = customHeroItems
          .map(
            (item) =>
              `<img decoding="async" data-gp-custom-hero="true" data-slot="${escapeHtml(item.slotId)}" src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt || 'Hero slide')}">`
          )
          .join('');
        el.append(markup, { html: true });
      },
    });
  }

  if (hasPackagesOverride) {
    const activePkgs = getWorkerPackages(state, false);
    if (pageId === 'home' || pageId === 'packages') {
      const ctaLabel = pageId === 'packages' ? 'View Tour →' : 'Book →';
      rewriter.on('#pkgGrid', {
        element(el) {
          const cardsMarkup = activePkgs.map((pkg, idx) => renderWorkerPackageCardHtml(pkg, idx, ctaLabel)).join('\n');
          el.setInnerContent(cardsMarkup, { html: true });
        },
      });
    } else if (pageId === 'contact') {
      rewriter.on('#iTour', {
        element(el) {
          const optionsMarkup = [
            `<option value="Custom Sri Lanka Tour">Custom Sri Lanka Tour (Tailor-made)</option>`,
            ...activePkgs.map((pkg) => {
              const dur = pkg.duration ? ` (${pkg.duration})` : '';
              return `<option value="${escapeHtml(pkg.title)}">${escapeHtml(pkg.title)}${escapeHtml(dur)}</option>`;
            }),
          ].join('');
          el.setInnerContent(optionsMarkup, { html: true });
        },
      });
    }
  }

  const transformed = rewriter.transform(response);
  transformed.headers.set('Cache-Control', 'no-cache');
  return transformed;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();

    // 1. Public inquiries & newsletter endpoints
    if (pathname === '/api/inquiries' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const { name, email } = body || {};
      if (!name || typeof name !== 'string' || name.trim().length < 2) {
        return jsonResponse({ error: 'Please enter your full name.' }, 400);
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
        return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
      }
      const randBytes = new Uint8Array(3);
      crypto.getRandomValues(randBytes);
      const ref = `GP-${toHex(randBytes).toUpperCase()}`;
      return jsonResponse(
        {
          ok: true,
          reference: ref,
          message: `Thank you! Reference ${ref} received. Our Colombo team will reply within 24 hours.`,
        },
        201
      );
    }

    if (pathname === '/api/newsletter' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const email = body?.email;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
        return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
      }
      return jsonResponse({ ok: true, email: email.trim() }, 201);
    }

    // 2. Public Firebase client config + R2 readiness
    if (pathname === '/api/admin/firebase-config' && method === 'GET') {
      const apiKey = (env.FIREBASE_API_KEY || firebaseConfig.apiKey || '').trim();
      return jsonResponse({
        config: {
          apiKey,
          authDomain: (env.FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain || 'silver-booking-rsjh2.firebaseapp.com').trim(),
          projectId: (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || DEFAULT_PROJECT_ID).trim(),
          storageBucket: (
            env.FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket || 'silver-booking-rsjh2.firebasestorage.app'
          ).trim(),
          messagingSenderId: (env.FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId || '1044368906250').trim(),
          appId: (
            env.FIREBASE_APP_ID || firebaseConfig.appId || '1:1044368906250:web:1d1c79fcdadb56ab94a7f3'
          ).trim(),
          firestoreDatabaseId: (
            env.FIREBASE_DATABASE_ID || firebaseConfig.firestoreDatabaseId || 'ai-studio-41b6d1de-a57d-4b40-af38-694b714cbd73'
          ).trim(),
        },
        authConfigured: Boolean(apiKey),
        r2Status: getR2Status(env),
      });
    }

    // Public Tour Packages API
    if (pathname === '/api/packages' && method === 'GET') {
      const state = await loadSiteOverrides(env);
      return jsonResponse({ packages: getWorkerPackages(state, false) });
    }

    // 3. Serve Cloudflare R2 media objects (/media/r2/*)
    if (pathname.startsWith('/media/r2/')) {
      if (method !== 'GET' && method !== 'HEAD') {
        return new Response(null, { status: 405 });
      }
      try {
        const rawKey = decodeURIComponent(pathname.slice('/media/r2/'.length));
        const key = validateR2MediaKey(rawKey);
        const obj = await r2GetRawObject(env, key);
        if (!obj) {
          return jsonResponse({ error: 'Image not found in Cloudflare R2.' }, 404);
        }
        const headers = new Headers({
          'Content-Type': obj.contentType,
          'Cache-Control': obj.cacheControl,
          'X-Content-Type-Options': 'nosniff',
        });
        if (obj.contentType === 'image/svg+xml') {
          headers.set('Content-Security-Policy', "sandbox; default-src 'none';");
        }
        if (obj.etag) headers.set('ETag', obj.etag);
        if (obj.contentLength) headers.set('Content-Length', String(obj.contentLength));
        return new Response(method === 'HEAD' ? null : obj.body, { status: 200, headers });
      } catch (err) {
        return jsonResponse(
          { error: err.message || 'Unable to load image from Cloudflare R2.' },
          400
        );
      }
    }

    // 4. Protected Admin API routes
    if (pathname.startsWith('/api/admin/')) {
      const authResult = await verifyFirebaseAdmin(request, env);
      if (authResult.error) return authResult.error;
      const adminUser = authResult.adminUser;

      try {
        const state = await loadSiteOverrides(env);

        if (pathname === '/api/admin/pages' && method === 'GET') {
          const pages = buildMergedPages(env, state);
          let uploads = [];
          let r2Error = null;
          if (getR2Status(env).configured) {
            try {
              uploads = await r2ListObjects(env);
            } catch (err) {
              r2Error = err.message;
            }
          }
          return jsonResponse({
            pages,
            uploads,
            r2Status: { ...getR2Status(env), error: r2Error },
            adminUser,
          });
        }

        if (pathname === '/api/admin/upload' && method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const { filename, mimeType, dataBase64, pageId, slotId, alt, caption } = body || {};
          if (!dataBase64 || !mimeType) {
            return jsonResponse({ error: 'Missing image file data.' }, 400);
          }
          const ext = ALLOWED_IMAGE_TYPES[mimeType];
          if (!ext) {
            return jsonResponse(
              { error: 'Unsupported image format. Please upload JPG, PNG, WebP, GIF, or SVG.' },
              400
            );
          }
          const base64Clean = String(dataBase64).replace(
            /^data:image\/[a-zA-Z0-9+.-]+;base64,/,
            ''
          );
          const bytes = base64ToUint8Array(base64Clean);
          if (!bytes.length || bytes.length > 10 * 1024 * 1024) {
            return jsonResponse({ error: 'Image file must be non-empty and under 10 MB.' }, 400);
          }

          const rawBase = String(filename || 'image').split(/[\\/]/).pop() || 'image';
          const noExt = rawBase.replace(/\.[^.]+$/, '');
          const cleanSlug =
            noExt
              .toLowerCase()
              .replace(/[^a-z0-9_-]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 40) || 'image';
          const storedName = `${Date.now()}-${cleanSlug}${ext}`;
          const key = `${KEY_PREFIX}${storedName}`;

          await r2PutRawObject(
            env,
            key,
            bytes,
            mimeType,
            'public, max-age=31536000, immutable'
          );

          const file = {
            key,
            filename: storedName,
            url: getR2PublicUrl(env, key),
            size: bytes.length,
            mimeType,
            storage: 'r2',
            createdAt: new Date().toISOString(),
          };

          let updatedSlot = null;
          if (pageId && slotId) {
            validateSlotId(slotId);
            const ovKey = `${pageId}:${slotId}`;
            state.slots[ovKey] = {
              ...(state.slots[ovKey] || {}),
              src: file.url,
              alt: typeof alt === 'string' ? alt.trim() : state.slots[ovKey]?.alt,
              caption:
                typeof caption === 'string' && caption.trim()
                  ? caption.trim()
                  : state.slots[ovKey]?.caption,
              deleted: false,
            };
            await saveSiteOverrides(env, state);
            updatedSlot = findSlotInPages(buildMergedPages(env, state), pageId, slotId);
          }

          return jsonResponse({ ok: true, file, updatedSlot }, 201);
        }

        if (pathname === '/api/admin/uploads' && method === 'GET') {
          const uploads = await r2ListObjects(env);
          return jsonResponse({ uploads, r2Status: getR2Status(env) });
        }

        if (
          (pathname === '/api/admin/uploads' || pathname.startsWith('/api/admin/uploads/')) &&
          method === 'DELETE'
        ) {
          let rawKey = '';
          if (pathname === '/api/admin/uploads') {
            const body = await request.json().catch(() => ({}));
            rawKey = (url.searchParams.get('key') || body?.key || '').toString();
          } else {
            const safeName = decodeURIComponent(pathname.slice('/api/admin/uploads/'.length))
              .split('/')
              .pop();
            rawKey = `${KEY_PREFIX}${safeName || ''}`;
          }
          const key = validateR2MediaKey(rawKey);
          await r2DeleteRawObject(env, key);

          const targetUrl = getR2PublicUrl(env, key);
          const detachedSlots = [];
          const currentPages = buildMergedPages(env, state);

          for (const page of currentPages) {
            for (const sec of page.sections) {
              for (const slot of sec.slots) {
                if (slot.r2Key === key || slot.src === targetUrl) {
                  if (slot.customAdded) {
                    state.customGallery = (state.customGallery || []).filter(
                      (c) => !(c.pageId === page.id && c.slotId === slot.slotId)
                    );
                    state.customHero = (state.customHero || []).filter(
                      (c) => !(c.pageId === page.id && c.slotId === slot.slotId)
                    );
                    detachedSlots.push({
                      pageId: page.id,
                      slotId: slot.slotId,
                      removedPermanently: true,
                      slot: null,
                    });
                  } else {
                    state.slots[`${page.id}:${slot.slotId}`] = {
                      ...(state.slots[`${page.id}:${slot.slotId}`] || {}),
                      deleted: true,
                      prevSrc: slot.src,
                    };
                    detachedSlots.push({
                      pageId: page.id,
                      slotId: slot.slotId,
                      removedPermanently: false,
                      slot: null,
                    });
                  }
                }
              }
            }
          }

          await saveSiteOverrides(env, state);
          const updatedPages = buildMergedPages(env, state);
          for (const item of detachedSlots) {
            if (!item.removedPermanently) {
              item.slot = findSlotInPages(updatedPages, item.pageId, item.slotId);
            }
          }
          return jsonResponse({ ok: true, key, detachedSlots });
        }

        const restoreMatch = pathname.match(/^\/api\/admin\/slots\/([^/]+)\/([^/]+)\/restore$/);
        if (restoreMatch && method === 'POST') {
          const [, pageId, slotId] = restoreMatch.map(decodeURIComponent);
          validateSlotId(slotId);
          delete state.slots[`${pageId}:${slotId}`];
          await saveSiteOverrides(env, state);
          const slot = findSlotInPages(buildMergedPages(env, state), pageId, slotId);
          return jsonResponse({ ok: true, slot });
        }

        const slotMatch = pathname.match(/^\/api\/admin\/slots\/([^/]+)\/([^/]+)$/);
        if (slotMatch && method === 'PUT') {
          const [, pageId, slotId] = slotMatch.map(decodeURIComponent);
          validateSlotId(slotId);
          const body = await request.json().catch(() => ({}));
          const safeSrc =
            typeof body.src === 'string' && body.src.trim()
              ? validateImageUrl(body.src)
              : undefined;

          const customItem =
            (state.customGallery || []).find((c) => c.pageId === pageId && c.slotId === slotId) ||
            (state.customHero || []).find((c) => c.pageId === pageId && c.slotId === slotId);
          if (customItem) {
            if (safeSrc) customItem.src = safeSrc;
            if (typeof body.alt === 'string') customItem.alt = body.alt.trim();
            if (typeof body.caption === 'string' && body.caption.trim()) {
              customItem.caption = body.caption.trim();
            }
          } else {
            const ovKey = `${pageId}:${slotId}`;
            const prev = state.slots[ovKey] || {};
            state.slots[ovKey] = {
              ...prev,
              ...(safeSrc ? { src: safeSrc, deleted: false } : {}),
              ...(typeof body.alt === 'string' ? { alt: body.alt.trim() } : {}),
              ...(typeof body.caption === 'string' && body.caption.trim()
                ? { caption: body.caption.trim() }
                : {}),
            };
          }

          await saveSiteOverrides(env, state);
          const slot = findSlotInPages(buildMergedPages(env, state), pageId, slotId);
          return jsonResponse({ ok: true, slot });
        }

        if (slotMatch && method === 'DELETE') {
          const [, pageId, slotId] = slotMatch.map(decodeURIComponent);
          validateSlotId(slotId);
          const currentPages = buildMergedPages(env, state);
          const existingSlot = findSlotInPages(currentPages, pageId, slotId);
          if (!existingSlot) {
            return jsonResponse({ error: `Image slot ${slotId} not found on ${pageId}` }, 404);
          }

          let removedPermanently = false;
          if (existingSlot.customAdded) {
            state.customGallery = (state.customGallery || []).filter(
              (c) => !(c.pageId === pageId && c.slotId === slotId)
            );
            state.customHero = (state.customHero || []).filter(
              (c) => !(c.pageId === pageId && c.slotId === slotId)
            );
            removedPermanently = true;
          } else {
            state.slots[`${pageId}:${slotId}`] = {
              ...(state.slots[`${pageId}:${slotId}`] || {}),
              deleted: true,
              prevSrc: existingSlot.src,
            };
          }

          await saveSiteOverrides(env, state);

          let r2Deleted = false;
          if (
            url.searchParams.get('deleteFromR2') === 'true' &&
            existingSlot.r2Key &&
            getR2Status(env).configured
          ) {
            const nextPages = buildMergedPages(env, state);
            const stillReferenced = nextPages.some((p) =>
              p.sections.some((s) =>
                s.slots.some((sl) => !sl.deleted && sl.r2Key === existingSlot.r2Key)
              )
            );
            if (!stillReferenced) {
              await r2DeleteRawObject(env, existingSlot.r2Key);
              r2Deleted = true;
            }
          }

          const slot = removedPermanently
            ? null
            : findSlotInPages(buildMergedPages(env, state), pageId, slotId);
          return jsonResponse({ ok: true, removedPermanently, slot, r2Deleted });
        }

        const galleryMatch = pathname.match(/^\/api\/admin\/pages\/([^/]+)\/gallery$/);
        if (galleryMatch && method === 'POST') {
          const pageId = decodeURIComponent(galleryMatch[1]);
          const page = PAGES_MANIFEST.find((p) => p.id === pageId);
          if (!page || !page.hasGallery) {
            return jsonResponse({ error: 'Page does not have a Photo Gallery section.' }, 400);
          }
          const body = await request.json().catch(() => ({}));
          const safeSrc = validateImageUrl(body?.src);
          if (!safeSrc) {
            return jsonResponse({ error: 'Image URL or uploaded file is required.' }, 400);
          }
          const slotId = `gallery-custom-${Date.now()}`;
          state.customGallery.push({
            pageId,
            slotId,
            src: safeSrc,
            alt: (body.alt || body.caption || 'Green Pearl gallery image').trim(),
            caption: (body.caption || body.alt || '✨ Sri Lanka Moment').trim(),
            category: (body.category || 'beach').trim(),
            deleted: false,
          });
          await saveSiteOverrides(env, state);
          const slot = findSlotInPages(buildMergedPages(env, state), pageId, slotId);
          return jsonResponse({ ok: true, slotId, slot }, 201);
        }

        const heroMatch = pathname.match(/^\/api\/admin\/pages\/([^/]+)\/hero$/);
        if (heroMatch && method === 'POST') {
          const pageId = decodeURIComponent(heroMatch[1]);
          const page = PAGES_MANIFEST.find((p) => p.id === pageId);
          if (!page || !page.hasHero) {
            return jsonResponse({ error: 'Page does not have a Hero Banner section.' }, 400);
          }
          const body = await request.json().catch(() => ({}));
          const safeSrc = validateImageUrl(body?.src);
          if (!safeSrc) {
            return jsonResponse({ error: 'Image URL or uploaded file is required.' }, 400);
          }
          const slotId = `hero-custom-${Date.now()}`;
          if (!Array.isArray(state.customHero)) state.customHero = [];
          state.customHero.push({
            pageId,
            slotId,
            src: safeSrc,
            alt: (body.alt || `${page.title} hero slide`).trim(),
            deleted: false,
          });
          await saveSiteOverrides(env, state);
          const slot = findSlotInPages(buildMergedPages(env, state), pageId, slotId);
          return jsonResponse({ ok: true, slotId, slot }, 201);
        }

        if (pathname === '/api/admin/sync' && method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const records = body?.slots;
          if (!Array.isArray(records)) {
            return jsonResponse({ error: 'slots array is required.' }, 400);
          }
          let applied = 0;
          for (const rec of records) {
            if (!rec || !rec.pageId || !rec.slotId) continue;
            try {
              validateSlotId(rec.slotId);
              if (rec.customAdded && !rec.deleted && rec.src) {
                if (rec.sectionId === 'hero' || String(rec.slotId).startsWith('hero-custom-')) {
                  if (!Array.isArray(state.customHero)) state.customHero = [];
                  const exists = state.customHero.some(
                    (c) => c.pageId === rec.pageId && c.slotId === rec.slotId
                  );
                  if (!exists) {
                    state.customHero.push({
                      pageId: rec.pageId,
                      slotId: rec.slotId,
                      src: validateImageUrl(rec.src),
                      alt: rec.alt || 'Hero slide',
                      deleted: false,
                    });
                    applied += 1;
                  }
                } else {
                  if (!Array.isArray(state.customGallery)) state.customGallery = [];
                  const exists = state.customGallery.some(
                    (c) => c.pageId === rec.pageId && c.slotId === rec.slotId
                  );
                  if (!exists) {
                    state.customGallery.push({
                      pageId: rec.pageId,
                      slotId: rec.slotId,
                      src: validateImageUrl(rec.src),
                      alt: rec.alt || '',
                      caption: rec.caption || '✨ Sri Lanka Moment',
                      category: rec.category || 'beach',
                      deleted: false,
                    });
                    applied += 1;
                  }
                }
                continue;
              }
              const ovKey = `${rec.pageId}:${rec.slotId}`;
              if (rec.deleted) {
                state.slots[ovKey] = {
                  ...(state.slots[ovKey] || {}),
                  deleted: true,
                  prevSrc: rec.src || state.slots[ovKey]?.prevSrc || '',
                };
                applied += 1;
              } else if (rec.src) {
                state.slots[ovKey] = {
                  ...(state.slots[ovKey] || {}),
                  src: validateImageUrl(rec.src),
                  alt: typeof rec.alt === 'string' ? rec.alt : undefined,
                  caption: typeof rec.caption === 'string' ? rec.caption : undefined,
                  deleted: false,
                };
                applied += 1;
              }
            } catch {
              // ignore invalid records
            }
          }
          if (applied > 0) {
            await saveSiteOverrides(env, state);
          }
          return jsonResponse({ ok: true, applied });
        }

        // Tour Packages CRUD & Sync API
        if (pathname === '/api/admin/packages' && method === 'GET') {
          return jsonResponse({ packages: getWorkerPackages(state, true) });
        }

        if (pathname === '/api/admin/packages' && method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const list = getWorkerPackages(state, true);
          const fields = sanitizePackagePayload(body, null, list.length);
          let id = '';
          if (body.id && /^[a-zA-Z0-9_-]{1,128}$/.test(String(body.id).trim())) {
            id = String(body.id).trim();
          } else {
            const slug =
              fields.title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '')
                .slice(0, 48) || 'tour';
            id = `${slug}-${Date.now().toString(36)}`;
          }
          if (list.some((p) => p.id === id)) {
            id = `${id.slice(0, 100)}-${Date.now().toString(36)}`;
          }
          const maxOrder = list.reduce((max, p) => Math.max(max, p.sortOrder ?? 0), -1);
          const pkg = {
            id,
            slotId: `pkg-${id}`.slice(0, 128),
            ...fields,
            sortOrder: body.sortOrder !== undefined ? fields.sortOrder : maxOrder + 1,
            deleted: false,
            customAdded: true,
          };
          state.packages = [...list, pkg].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          await saveSiteOverrides(env, state);
          return jsonResponse({ ok: true, package: pkg }, 201);
        }

        if (pathname === '/api/admin/packages/sync' && method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const records = body?.packages;
          if (!Array.isArray(records)) {
            return jsonResponse({ error: 'packages array is required.' }, 400);
          }
          const list = getWorkerPackages(state, true);
          const byId = new Map(list.map((p) => [p.id, p]));
          let changed = false;
          for (const rec of records) {
            if (!rec || !rec.id || !/^[a-zA-Z0-9_-]{1,128}$/.test(String(rec.id))) continue;
            const id = String(rec.id);
            const existing = byId.get(id);
            const def = DEFAULT_PACKAGES.find((d) => d.id === id);
            byId.set(
              id,
              normalizeWorkerPackage(
                {
                  ...existing,
                  ...rec,
                  id,
                  slotId: existing?.slotId || def?.slotId || `pkg-${id}`,
                  customAdded: typeof rec.customAdded === 'boolean' ? rec.customAdded : !def,
                },
                byId.size
              )
            );
            changed = true;
          }
          if (changed) {
            state.packages = Array.from(byId.values()).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
            await saveSiteOverrides(env, state);
          }
          return jsonResponse({ ok: true, packages: getWorkerPackages(state, true) });
        }

        const pkgRestoreMatch = pathname.match(/^\/api\/admin\/packages\/([^/]+)\/restore$/);
        if (pkgRestoreMatch && method === 'POST') {
          const pkgId = decodeURIComponent(pkgRestoreMatch[1]);
          const def = DEFAULT_PACKAGES.find((d) => d.id === pkgId);
          if (!def) {
            return jsonResponse({ error: 'Only built-in tour packages can be restored to defaults.' }, 400);
          }
          const list = getWorkerPackages(state, true);
          const idx = list.findIndex((p) => p.id === pkgId);
          const restored = { ...def, features: [...def.features] };
          if (idx === -1) list.push(restored);
          else list[idx] = restored;
          state.packages = list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          await saveSiteOverrides(env, state);
          return jsonResponse({ ok: true, package: restored });
        }

        const pkgMatch = pathname.match(/^\/api\/admin\/packages\/([^/]+)$/);
        if (pkgMatch && method === 'PUT') {
          const pkgId = decodeURIComponent(pkgMatch[1]);
          const list = getWorkerPackages(state, true);
          const idx = list.findIndex((p) => p.id === pkgId);
          if (idx === -1) {
            return jsonResponse({ error: `Tour package ${pkgId} not found.` }, 404);
          }
          const existing = list[idx];
          const fields = sanitizePackagePayload(await request.json().catch(() => ({})), existing, idx);
          const updated = {
            ...existing,
            ...fields,
            deleted: existing.deleted,
          };
          list[idx] = updated;
          state.packages = list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          await saveSiteOverrides(env, state);
          return jsonResponse({ ok: true, package: updated });
        }

        if (pkgMatch && method === 'DELETE') {
          const pkgId = decodeURIComponent(pkgMatch[1]);
          const list = getWorkerPackages(state, true);
          const idx = list.findIndex((p) => p.id === pkgId);
          if (idx === -1) {
            return jsonResponse({ error: `Tour package ${pkgId} not found.` }, 404);
          }
          const existing = list[idx];
          if (existing.customAdded) {
            state.packages = list.filter((p) => p.id !== pkgId);
            await saveSiteOverrides(env, state);
            return jsonResponse({ ok: true, removedPermanently: true, package: null });
          }
          const updated = { ...existing, deleted: true };
          list[idx] = updated;
          state.packages = list;
          await saveSiteOverrides(env, state);
          return jsonResponse({ ok: true, removedPermanently: false, package: updated });
        }

        return jsonResponse({ error: 'Admin endpoint not found.' }, 404);
      } catch (err) {
        return jsonResponse({ error: err.message || 'Admin request failed.' }, 400);
      }
    }

    // 5. HTML Routes (apply R2 overrides for storefront pages) + Static Assets fallback
    async function fetchAssetDirect(assetPath) {
      const assetUrl = new URL(assetPath, url.origin);
      const assetReq = new Request(assetUrl.toString(), {
        method: method === 'HEAD' ? 'HEAD' : 'GET',
        headers: request.headers,
      });
      let resp = await env.ASSETS.fetch(assetReq);
      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get('location');
        if (loc) {
          const nextUrl = new URL(loc, url.origin);
          if (nextUrl.pathname !== assetUrl.pathname) {
            resp = await env.ASSETS.fetch(
              new Request(nextUrl.toString(), {
                method: method === 'HEAD' ? 'HEAD' : 'GET',
                headers: request.headers,
              })
            );
          }
        }
      }
      return resp;
    }

    const routeMeta = PAGE_ROUTE_MAP[pathname];
    if (routeMeta) {
      const assetResp = await fetchAssetDirect(routeMeta.asset);
      if (!assetResp.ok) return assetResp;

      if (!routeMeta.pageId) {
        const out = new Response(assetResp.body, assetResp);
        out.headers.set('Cache-Control', 'no-cache');
        return out;
      }

      const state = await loadSiteOverrides(env);
      return transformHtmlWithOverrides(assetResp, routeMeta.pageId, state);
    }

    const staticResp = await env.ASSETS.fetch(request);
    if (staticResp.status !== 404) {
      return staticResp;
    }

    const fallbackResp = await fetchAssetDirect('/index.html');
    if (!fallbackResp.ok) return fallbackResp;
    const state = await loadSiteOverrides(env);
    return transformHtmlWithOverrides(fallbackResp, 'home', state);
  },
};
