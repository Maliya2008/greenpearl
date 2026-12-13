import fs from 'fs';
import path from 'path';
import * as cheerio from 'cheerio';

export const PACKAGE_CATEGORIES = ['culture', 'beach', 'wildlife', 'adventure'];

export const DEFAULT_PACKAGES = [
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

function cloneDefaults() {
  return DEFAULT_PACKAGES.map((pkg) => ({ ...pkg, features: [...pkg.features] }));
}

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderPackageCardHtml(pkg, idx, ctaLabel = 'Book →') {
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

export class PackageManager {
  constructor(rootDir) {
    this.rootDir = rootDir;
    this.dataDir = path.join(rootDir, 'data');
    this.storeFile = path.join(this.dataDir, 'packages.json');
    fs.mkdirSync(this.dataDir, { recursive: true });
    this.packages = this._loadPackages();
  }

  _loadPackages() {
    try {
      if (fs.existsSync(this.storeFile)) {
        const parsed = JSON.parse(fs.readFileSync(this.storeFile, 'utf8'));
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((pkg, idx) => this._normalizeExisting(pkg, idx));
        }
      }
    } catch {
      // fall back to defaults
    }
    const defaults = cloneDefaults();
    this._savePackages(defaults);
    return defaults;
  }

  _normalizeExisting(pkg, idx = 0) {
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
      features: this._sanitizeFeatures(pkg.features ?? def?.features ?? []),
      price: String(pkg.price || def?.price || '$599').slice(0, 30),
      priceUnit: String(pkg.priceUnit ?? def?.priceUnit ?? 'per person').slice(0, 40),
      image: String(pkg.image ?? def?.image ?? '').slice(0, 600),
      link: String(pkg.link ?? def?.link ?? `/contact.html?tour=${encodeURIComponent(pkg.title || '')}`).slice(0, 300),
      sortOrder: Number.isFinite(Number(pkg.sortOrder)) ? Number(pkg.sortOrder) : idx,
      deleted: Boolean(pkg.deleted),
      customAdded: typeof pkg.customAdded === 'boolean' ? pkg.customAdded : !def,
    };
  }

  _savePackages(list = this.packages) {
    const sorted = [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    this.packages = sorted;
    fs.writeFileSync(this.storeFile, JSON.stringify(sorted, null, 2));
  }

  _validateId(id) {
    if (!id || typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      throw new Error('Invalid tour package identifier.');
    }
    return id;
  }

  _validateUrl(url, allowEmpty = true) {
    const trimmed = String(url || '').trim();
    if (!trimmed) {
      if (allowEmpty) return '';
      throw new Error('URL is required.');
    }
    if (trimmed.startsWith('/')) return trimmed.slice(0, 600);
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('Only http(s) or relative URLs are allowed.');
      }
      return trimmed.slice(0, 600);
    } catch {
      throw new Error('Please enter a valid URL starting with https://, http://, or /.');
    }
  }

  _sanitizeFeatures(input) {
    const rawList = Array.isArray(input)
      ? input
      : typeof input === 'string'
      ? input.split(',')
      : [];
    return rawList
      .map((item) => String(item || '').trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 8);
  }

  _sanitizePayload(payload = {}, existing = null) {
    const title = String(payload.title ?? existing?.title ?? '').trim().slice(0, 120);
    if (!title) {
      throw new Error('Package name is required.');
    }

    const categoryRaw = String(payload.category ?? existing?.category ?? 'adventure').trim().toLowerCase();
    const category = PACKAGE_CATEGORIES.includes(categoryRaw) ? categoryRaw : 'adventure';

    const badge = String(payload.badge ?? existing?.badge ?? '').trim().slice(0, 40);
    const duration = String(payload.duration ?? existing?.duration ?? '5 Days')
      .replace(/^⏱\s*/, '')
      .trim()
      .slice(0, 40);
    if (!duration) {
      throw new Error('Duration is required.');
    }

    const description = String(payload.description ?? existing?.description ?? '').trim().slice(0, 500);
    const features =
      payload.features !== undefined
        ? this._sanitizeFeatures(payload.features)
        : [...(existing?.features || [])];

    const price = String(payload.price ?? existing?.price ?? '$599').trim().slice(0, 30);
    if (!price) {
      throw new Error('Price is required.');
    }

    const priceUnit = String(payload.priceUnit ?? existing?.priceUnit ?? 'per person').trim().slice(0, 40);
    const image = this._validateUrl(
      payload.image !== undefined ? payload.image : existing?.image || '',
      true
    );
    const defaultLink = `/contact.html?tour=${encodeURIComponent(title)}`;
    const link = this._validateUrl(
      payload.link !== undefined ? payload.link : existing?.link || defaultLink,
      true
    ) || defaultLink;

    const sortOrder = Number.isFinite(Number(payload.sortOrder))
      ? Math.max(0, Math.min(10000, Math.round(Number(payload.sortOrder))))
      : existing?.sortOrder ?? this.packages.length;

    return {
      title,
      category,
      badge,
      duration,
      description,
      features,
      price,
      priceUnit,
      image,
      link: link.slice(0, 300),
      sortOrder,
    };
  }

  listPackages({ includeDeleted = true } = {}) {
    const sorted = [...this.packages].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return includeDeleted ? sorted : sorted.filter((p) => !p.deleted);
  }

  getPackage(id) {
    return this.packages.find((p) => p.id === id) || null;
  }

  createPackage(payload = {}) {
    const fields = this._sanitizePayload(payload);
    let id = '';
    if (payload.id && /^[a-zA-Z0-9_-]{1,128}$/.test(String(payload.id).trim())) {
      id = String(payload.id).trim();
    } else {
      const slug = fields.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'tour';
      id = `${slug}-${Date.now().toString(36)}`;
    }
    if (this.packages.some((p) => p.id === id)) {
      id = `${id.slice(0, 100)}-${Date.now().toString(36)}`;
    }

    const maxOrder = this.packages.reduce((max, p) => Math.max(max, p.sortOrder ?? 0), -1);
    const pkg = {
      id,
      slotId: `pkg-${id}`.slice(0, 128),
      ...fields,
      sortOrder: payload.sortOrder !== undefined ? fields.sortOrder : maxOrder + 1,
      deleted: false,
      customAdded: true,
    };

    this._savePackages([...this.packages, pkg]);
    this.syncHtmlFiles();
    return { ok: true, package: pkg };
  }

  updatePackage(id, payload = {}) {
    this._validateId(id);
    const idx = this.packages.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error(`Tour package ${id} not found.`);
    }
    const existing = this.packages[idx];
    const fields = this._sanitizePayload(payload, existing);
    const updated = {
      ...existing,
      ...fields,
      deleted: payload.deleted !== undefined ? Boolean(payload.deleted) : existing.deleted,
    };
    const next = [...this.packages];
    next[idx] = updated;
    this._savePackages(next);
    this.syncHtmlFiles();
    return { ok: true, package: updated };
  }

  deletePackage(id) {
    this._validateId(id);
    const idx = this.packages.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error(`Tour package ${id} not found.`);
    }
    const existing = this.packages[idx];
    if (existing.customAdded) {
      const next = this.packages.filter((p) => p.id !== id);
      this._savePackages(next);
      this.syncHtmlFiles();
      return { ok: true, removedPermanently: true, package: null };
    }

    const updated = { ...existing, deleted: true };
    const next = [...this.packages];
    next[idx] = updated;
    this._savePackages(next);
    this.syncHtmlFiles();
    return { ok: true, removedPermanently: false, package: updated };
  }

  restorePackage(id) {
    this._validateId(id);
    const def = DEFAULT_PACKAGES.find((d) => d.id === id);
    if (!def) {
      throw new Error('Only built-in tour packages can be restored to defaults.');
    }
    const idx = this.packages.findIndex((p) => p.id === id);
    const restored = { ...def, features: [...def.features] };
    const next = [...this.packages];
    if (idx === -1) {
      next.push(restored);
    } else {
      next[idx] = restored;
    }
    this._savePackages(next);
    this.syncHtmlFiles();
    return { ok: true, package: restored };
  }

  syncFromFirestore(records = []) {
    if (!Array.isArray(records) || records.length === 0) {
      return this.listPackages();
    }
    const byId = new Map(this.packages.map((p) => [p.id, p]));
    let changed = false;

    for (const rec of records) {
      if (!rec || !rec.id) continue;
      try {
        const id = this._validateId(String(rec.id));
        const existing = byId.get(id);
        const def = DEFAULT_PACKAGES.find((d) => d.id === id);
        const normalized = this._normalizeExisting(
          {
            ...existing,
            ...rec,
            id,
            slotId: existing?.slotId || def?.slotId || `pkg-${id}`,
            customAdded: typeof rec.customAdded === 'boolean' ? rec.customAdded : !def,
          },
          byId.size
        );
        byId.set(id, normalized);
        changed = true;
      } catch {
        // skip invalid record
      }
    }

    if (changed) {
      this._savePackages(Array.from(byId.values()));
      this.syncHtmlFiles();
    }
    return this.listPackages();
  }

  syncHtmlFiles() {
    const active = this.listPackages({ includeDeleted: false });

    const pkgPageConfigs = [
      { relPath: 'greenpearl.html', ctaLabel: 'Book →' },
      { relPath: 'public/packages.html', ctaLabel: 'View Tour →' },
    ];

    for (const { relPath, ctaLabel } of pkgPageConfigs) {
      const fullPath = path.join(this.rootDir, relPath);
      if (!fs.existsSync(fullPath)) continue;
      const html = fs.readFileSync(fullPath, 'utf8');
      const $ = cheerio.load(html);
      const $grid = $('#pkgGrid');
      if (!$grid.length) continue;

      const cardsHtml = active.map((pkg, idx) => renderPackageCardHtml(pkg, idx, ctaLabel)).join('\n      ');
      $grid.html(`\n      ${cardsHtml}\n    `);
      fs.writeFileSync(fullPath, $.html());
    }

    // Keep contact inquiry package dropdown in sync
    const contactPath = path.join(this.rootDir, 'public', 'contact.html');
    if (fs.existsSync(contactPath)) {
      const html = fs.readFileSync(contactPath, 'utf8');
      const $ = cheerio.load(html);
      const $select = $('#iTour');
      if ($select.length) {
        const optionsHtml = [
          `<option value="Custom Sri Lanka Tour">Custom Sri Lanka Tour (Tailor-made)</option>`,
          ...active.map((pkg) => {
            const dur = pkg.duration ? ` (${pkg.duration})` : '';
            return `<option value="${escapeHtml(pkg.title)}">${escapeHtml(pkg.title)}${escapeHtml(dur)}</option>`;
          }),
        ].join('\n              ');
        $select.html(`\n              ${optionsHtml}\n            `);
        fs.writeFileSync(contactPath, $.html());
      }
    }
  }
}
