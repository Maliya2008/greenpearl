import path from 'path';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  GetObjectCommand,
} from '@aws-sdk/client-s3';

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
};

const KEY_PREFIX = 'greenpearl/';

export class R2Storage {
  constructor() {
    this._client = null;
    this._clientSignature = '';
  }

  _getConfig() {
    const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
    const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
    const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
    const bucketName = (process.env.R2_BUCKET_NAME || '').trim();
    const publicUrl = (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');
    const explicitEndpoint = (process.env.R2_ENDPOINT || '').trim().replace(/\/+$/, '');
    const endpoint = explicitEndpoint || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');

    return {
      accountId,
      accessKeyId,
      secretAccessKey,
      bucketName,
      publicUrl,
      endpoint,
    };
  }

  getStatus() {
    const cfg = this._getConfig();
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

  isConfigured() {
    return this.getStatus().configured;
  }

  _getClient() {
    const cfg = this._getConfig();
    if (!cfg.endpoint || !cfg.accessKeyId || !cfg.secretAccessKey || !cfg.bucketName) {
      throw new Error(
        'Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME in environment secrets.'
      );
    }
    const sig = `${cfg.endpoint}|${cfg.accessKeyId}|${cfg.bucketName}`;
    if (!this._client || this._clientSignature !== sig) {
      this._client = new S3Client({
        region: 'auto',
        endpoint: cfg.endpoint,
        credentials: {
          accessKeyId: cfg.accessKeyId,
          secretAccessKey: cfg.secretAccessKey,
        },
      });
      this._clientSignature = sig;
    }
    return { client: this._client, cfg };
  }

  getPublicUrl(key) {
    const cfg = this._getConfig();
    const cleanKey = String(key || '').replace(/^\/+/, '');
    if (cfg.publicUrl) {
      return `${cfg.publicUrl}/${cleanKey}`;
    }
    return `/media/r2/${cleanKey}`;
  }

  validateKey(key) {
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

  extractKeyFromUrl(url) {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (trimmed.startsWith('/media/r2/')) {
      const candidate = trimmed.slice('/media/r2/'.length).split('?')[0];
      try {
        return this.validateKey(candidate);
      } catch {
        return null;
      }
    }
    const cfg = this._getConfig();
    if (cfg.publicUrl && trimmed.startsWith(`${cfg.publicUrl}/`)) {
      const candidate = trimmed.slice(cfg.publicUrl.length + 1).split('?')[0];
      try {
        return this.validateKey(candidate);
      } catch {
        return null;
      }
    }
    return null;
  }

  async uploadBase64({ filename, mimeType, dataBase64 }) {
    const ext = ALLOWED_IMAGE_TYPES[mimeType];
    if (!ext) {
      throw new Error('Unsupported image format. Please upload JPG, PNG, WebP, GIF, or SVG.');
    }

    const base64Clean = String(dataBase64 || '').replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const buffer = Buffer.from(base64Clean, 'base64');
    if (!buffer.length || buffer.length > 10 * 1024 * 1024) {
      throw new Error('Image file must be non-empty and under 10 MB.');
    }

    const baseName =
      path
        .basename(filename || 'image', path.extname(filename || ''))
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'image';

    const storedName = `${Date.now()}-${baseName}${ext}`;
    const key = `${KEY_PREFIX}${storedName}`;
    const { client, cfg } = this._getClient();

    await client.send(
      new PutObjectCommand({
        Bucket: cfg.bucketName,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    return {
      key,
      filename: storedName,
      url: this.getPublicUrl(key),
      size: buffer.length,
      mimeType,
      storage: 'r2',
      createdAt: new Date().toISOString(),
    };
  }

  async listObjects() {
    if (!this.isConfigured()) return [];
    const { client, cfg } = this._getClient();
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: cfg.bucketName,
        Prefix: KEY_PREFIX,
        MaxKeys: 500,
      })
    );

    const items = (res.Contents || [])
      .filter((obj) => obj.Key && !obj.Key.endsWith('/'))
      .map((obj) => ({
        key: obj.Key,
        filename: path.posix.basename(obj.Key),
        url: this.getPublicUrl(obj.Key),
        size: obj.Size || 0,
        storage: 'r2',
        createdAt: obj.LastModified ? obj.LastModified.toISOString() : new Date().toISOString(),
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return items;
  }

  async deleteObject(rawKey) {
    const key = this.validateKey(rawKey);
    const { client, cfg } = this._getClient();
    await client.send(
      new DeleteObjectCommand({
        Bucket: cfg.bucketName,
        Key: key,
      })
    );
    return { ok: true, key };
  }

  async getObject(rawKey) {
    const key = this.validateKey(rawKey);
    const { client, cfg } = this._getClient();
    const res = await client.send(
      new GetObjectCommand({
        Bucket: cfg.bucketName,
        Key: key,
      })
    );
    return {
      body: res.Body,
      contentType: res.ContentType || 'application/octet-stream',
      contentLength: res.ContentLength,
      etag: res.ETag,
      cacheControl: res.CacheControl || 'public, max-age=31536000, immutable',
    };
  }
}
