import fs from 'fs';
import path from 'path';
import * as cheerio from 'cheerio';

export const PAGES_META = [
  { id: 'home', title: 'Home', route: '/', file: 'greenpearl.html' },
  { id: 'explore', title: 'Explore Sri Lanka', route: '/explore.html', file: 'public/explore.html' },
  { id: 'destinations', title: 'Destinations', route: '/destinations.html', file: 'public/destinations.html' },
  { id: 'packages', title: 'Tour Packages', route: '/packages.html', file: 'public/packages.html' },
  { id: 'gallery', title: 'Photo Gallery', route: '/gallery.html', file: 'public/gallery.html' },
  { id: 'contact', title: 'Contact Us', route: '/contact.html', file: 'public/contact.html' },
  { id: 'cultural-triangle', title: 'Cultural Triangle', route: '/cultural-triangle.html', file: 'public/cultural-triangle.html' },
  { id: 'south-coast-escape', title: 'South Coast Escape', route: '/south-coast-escape.html', file: 'public/south-coast-escape.html' },
  { id: 'yala-safari', title: 'Yala Safari', route: '/yala-safari.html', file: 'public/yala-safari.html' },
  { id: 'hill-country-trails', title: 'Hill Country Trails', route: '/hill-country-trails.html', file: 'public/hill-country-trails.html' },
  { id: 'honeymoon-special', title: 'Honeymoon Special', route: '/honeymoon-special.html', file: 'public/honeymoon-special.html' },
  { id: 'grand-round-tour', title: 'Grand Round Tour', route: '/grand-round-tour.html', file: 'public/grand-round-tour.html' },
  { id: 'privacy', title: 'Privacy Policy', route: '/privacy.html', file: 'public/privacy.html' },
  { id: 'terms', title: 'Terms & Conditions', route: '/terms.html', file: 'public/terms.html' },
];

export class MediaManager {
  constructor(rootDir, r2Storage = null) {
    this.rootDir = rootDir;
    this.r2Storage = r2Storage;
    this.dataDir = path.join(rootDir, 'data');
    this.defaultsFile = path.join(this.dataDir, 'media-defaults.json');
    fs.mkdirSync(this.dataDir, { recursive: true });
    this.defaults = this._loadDefaults();
  }

  _loadDefaults() {
    try {
      if (fs.existsSync(this.defaultsFile)) {
        return JSON.parse(fs.readFileSync(this.defaultsFile, 'utf8'));
      }
    } catch {
      // ignore corrupted defaults
    }
    return {};
  }

  _saveDefaults() {
    fs.writeFileSync(this.defaultsFile, JSON.stringify(this.defaults, null, 2));
  }

  _getPageMeta(pageId) {
    const meta = PAGES_META.find((p) => p.id === pageId);
    if (!meta) throw new Error(`Unknown page: ${pageId}`);
    return meta;
  }

  _validateSlotId(slotId) {
    if (!slotId || typeof slotId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(slotId)) {
      throw new Error('Invalid image slot identifier.');
    }
    return slotId;
  }

  _validateImageUrl(url) {
    const trimmed = String(url || '').trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('/')) {
      return trimmed;
    }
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

  _classifyImg($, el, counters) {
    const $img = $(el);
    let sectionId = 'general';
    let sectionName = 'General Media';
    let label = $img.attr('alt') || 'Image';
    let caption = '';

    if ($img.closest('header.hero, header.page-hero').length) {
      sectionId = 'hero';
      sectionName = 'Hero Banner';
      const h1 = $img.closest('header').find('h1').text().trim();
      label = h1 ? `Hero — ${h1.slice(0, 48)}` : 'Hero Background';
    } else if ($img.closest('.cross-card').length) {
      sectionId = 'explore';
      sectionName = 'Explore Ways';
      label = $img.closest('.cross-card').find('h3').text().trim() || label;
    } else if ($img.closest('.dest-card').length) {
      sectionId = 'destinations';
      sectionName = 'Top Destinations';
      label = $img.closest('.dest-card').find('h3').text().trim() || label;
    } else if ($img.closest('.pkg-card').length) {
      sectionId = 'packages';
      sectionName = 'Tour Packages';
      label = $img.closest('.pkg-card').find('h3').text().trim() || label;
    } else if ($img.closest('figure.g-item').length) {
      sectionId = 'gallery';
      sectionName = 'Photo Gallery';
      caption = $img.closest('figure.g-item').find('figcaption').text().trim();
      label = caption || label;
    }

    counters[sectionId] = (counters[sectionId] || 0) + 1;
    const idx = counters[sectionId] - 1;
    const slotId = $img.attr('data-slot') || `${sectionId}-${idx}`;
    return { slotId, sectionId, sectionName, label, caption };
  }

  scanAllPages() {
    let defaultsChanged = false;
    const pages = PAGES_META.map((meta) => {
      const fullPath = path.join(this.rootDir, meta.file);
      if (!fs.existsSync(fullPath)) {
        return { ...meta, sections: [], totalImages: 0, activeImages: 0, deletedImages: 0, hasGallery: false };
      }

      const html = fs.readFileSync(fullPath, 'utf8');
      const $ = cheerio.load(html);
      const counters = {};
      const sectionMap = new Map();
      let stamped = false;

      $('img').each((_i, el) => {
        const $img = $(el);
        if ($img.attr('id') === 'lbImg') return;

        const info = this._classifyImg($, el, counters);
        if (!$img.attr('data-slot')) {
          $img.attr('data-slot', info.slotId);
          stamped = true;
        }

        const key = `${meta.id}:${info.slotId}`;
        const deleted = $img.attr('data-gp-deleted') === 'true';
        const src = deleted ? $img.attr('data-prev-src') || '' : $img.attr('src') || '';
        const alt = $img.attr('alt') || '';
        const $fig = $img.closest('figure.g-item');
        const customAdded = $fig.attr('data-gp-custom') === 'true' || $img.attr('data-gp-custom-hero') === 'true';
        const category = $fig.attr('data-gcat') || '';

        if (!this.defaults[key] && src && !customAdded) {
          this.defaults[key] = { src, alt, caption: info.caption };
          defaultsChanged = true;
        }

        const r2Key = this.r2Storage ? this.r2Storage.extractKeyFromUrl(src) : null;

        if (!sectionMap.has(info.sectionId)) {
          sectionMap.set(info.sectionId, {
            id: info.sectionId,
            name: info.sectionName,
            slots: [],
          });
        }

        sectionMap.get(info.sectionId).slots.push({
          slotId: info.slotId,
          pageId: meta.id,
          sectionId: info.sectionId,
          sectionName: info.sectionName,
          label: info.label,
          caption: info.caption,
          category,
          src,
          alt,
          r2Key,
          storage: r2Key ? 'r2' : 'external',
          deleted,
          customAdded,
          defaultSrc: this.defaults[key]?.src || null,
          isModified: Boolean(this.defaults[key] && (deleted || src !== this.defaults[key].src)),
        });
      });

      if (stamped) {
        fs.writeFileSync(fullPath, $.html());
      }

      const sections = Array.from(sectionMap.values());
      const allSlots = sections.flatMap((s) => s.slots);
      return {
        ...meta,
        hasHero: $('header.hero .hero-bg, header.page-hero .hero-bg').length > 0,
        hasGallery: $('#galleryGrid').length > 0,
        totalImages: allSlots.length,
        activeImages: allSlots.filter((s) => !s.deleted).length,
        deletedImages: allSlots.filter((s) => s.deleted).length,
        sections,
      };
    });

    if (defaultsChanged) {
      this._saveDefaults();
    }
    return pages;
  }

  getSlot(pageId, slotId) {
    const pages = this.scanAllPages();
    const page = pages.find((p) => p.id === pageId);
    if (!page) return null;
    return page.sections.flatMap((s) => s.slots).find((s) => s.slotId === slotId) || null;
  }

  updateSlot(pageId, slotId, { src, alt, caption }) {
    this._validateSlotId(slotId);
    const meta = this._getPageMeta(pageId);
    const fullPath = path.join(this.rootDir, meta.file);
    const safeSrc = typeof src === 'string' && src.trim() ? this._validateImageUrl(src) : undefined;
    const html = fs.readFileSync(fullPath, 'utf8');
    const $ = cheerio.load(html);

    let $target = $(`img[data-slot="${slotId}"]`);
    if (!$target.length) {
      this.scanAllPages();
      const refreshed = cheerio.load(fs.readFileSync(fullPath, 'utf8'));
      $target = refreshed(`img[data-slot="${slotId}"]`);
      if (!$target.length) throw new Error(`Image slot ${slotId} not found on ${pageId}`);
      this._applySlotUpdate(refreshed, fullPath, $target, { src: safeSrc, alt, caption });
    } else {
      this._applySlotUpdate($, fullPath, $target, { src: safeSrc, alt, caption });
    }
    return { ok: true, slot: this.getSlot(pageId, slotId) };
  }

  _applySlotUpdate($, fullPath, $target, { src, alt, caption }) {
    if (typeof src === 'string' && src.trim()) {
      $target.attr('src', src.trim());
      $target.removeAttr('data-gp-deleted');
      $target.removeAttr('data-prev-src');
      $target.removeAttr('hidden');
      const $fig = $target.closest('figure.g-item');
      if ($fig.length) $fig.removeAttr('hidden');
    }
    if (typeof alt === 'string') {
      $target.attr('alt', alt.trim());
    }
    if (typeof caption === 'string') {
      const $figCap = $target.closest('figure.g-item').find('figcaption');
      if ($figCap.length && caption.trim()) {
        $figCap.text(caption.trim());
      }
    }
    fs.writeFileSync(fullPath, $.html());
  }

  deleteSlot(pageId, slotId) {
    this._validateSlotId(slotId);
    const meta = this._getPageMeta(pageId);
    const fullPath = path.join(this.rootDir, meta.file);
    const html = fs.readFileSync(fullPath, 'utf8');
    const $ = cheerio.load(html);
    const $target = $(`img[data-slot="${slotId}"]`);
    if (!$target.length) throw new Error(`Image slot ${slotId} not found on ${pageId}`);

    const $fig = $target.closest('figure.g-item');
    if ($fig.length && $fig.attr('data-gp-custom') === 'true') {
      $fig.remove();
      fs.writeFileSync(fullPath, $.html());
      return { ok: true, removedPermanently: true, slot: null };
    }

    if ($target.attr('data-gp-custom-hero') === 'true') {
      $target.remove();
      fs.writeFileSync(fullPath, $.html());
      return { ok: true, removedPermanently: true, slot: null };
    }

    const currentSrc = $target.attr('src') || '';
    if (currentSrc) {
      $target.attr('data-prev-src', currentSrc);
    }
    $target.attr('data-gp-deleted', 'true');
    $target.attr('src', '');
    $target.attr('hidden', 'hidden');
    if ($fig.length) {
      $fig.attr('hidden', 'hidden');
    }

    fs.writeFileSync(fullPath, $.html());
    return { ok: true, removedPermanently: false, slot: this.getSlot(pageId, slotId) };
  }

  restoreSlot(pageId, slotId) {
    this._validateSlotId(slotId);
    const key = `${pageId}:${slotId}`;
    const def = this.defaults[key];
    if (!def) throw new Error('No default image recorded for this slot.');
    return this.updateSlot(pageId, slotId, {
      src: def.src,
      alt: def.alt,
      caption: def.caption || undefined,
    });
  }

  addGalleryItem(pageId, { src, alt, caption, category, slotId: customSlotId }) {
    const meta = this._getPageMeta(pageId);
    const safeSrc = this._validateImageUrl(src);
    if (!safeSrc) throw new Error('Image URL is required.');
    const fullPath = path.join(this.rootDir, meta.file);
    const html = fs.readFileSync(fullPath, 'utf8');
    const $ = cheerio.load(html);
    const $grid = $('#galleryGrid');
    if (!$grid.length) throw new Error(`Page ${meta.title} does not have a Photo Gallery section.`);

    const slotId = customSlotId ? this._validateSlotId(customSlotId) : `gallery-custom-${Date.now()}`;
    if ($(`img[data-slot="${slotId}"]`).length) {
      return { ok: true, slotId, slot: this.getSlot(pageId, slotId) };
    }

    const safeAlt = (alt || caption || 'Green Pearl gallery image').trim();
    const safeCaption = (caption || alt || '✨ Sri Lanka Moment').trim();
    const safeCat = (category || 'beach').trim();

    const $figure = $('<figure class="g-item reveal visible" data-gp-custom="true"></figure>');
    if (pageId === 'gallery') {
      $figure.attr('data-gcat', safeCat);
    }
    const $img = $('<img loading="lazy" decoding="async">')
      .attr('data-slot', slotId)
      .attr('src', safeSrc)
      .attr('alt', safeAlt);
    const $cap = $('<figcaption></figcaption>').text(safeCaption);

    $figure.append($img).append($cap);
    $grid.prepend($figure);

    fs.writeFileSync(fullPath, $.html());
    return { ok: true, slotId, slot: this.getSlot(pageId, slotId) };
  }

  addHeroImage(pageId, { src, alt, slotId: customSlotId }) {
    const meta = this._getPageMeta(pageId);
    const safeSrc = this._validateImageUrl(src);
    if (!safeSrc) throw new Error('Image URL is required.');
    const fullPath = path.join(this.rootDir, meta.file);
    const html = fs.readFileSync(fullPath, 'utf8');
    const $ = cheerio.load(html);
    const $heroBg = $('header.hero .hero-bg, header.page-hero .hero-bg').first();
    if (!$heroBg.length) throw new Error(`Page ${meta.title} does not have a Hero Banner section.`);

    const slotId = customSlotId ? this._validateSlotId(customSlotId) : `hero-custom-${Date.now()}`;
    if ($(`img[data-slot="${slotId}"]`).length) {
      return { ok: true, slotId, slot: this.getSlot(pageId, slotId) };
    }

    const safeAlt = (alt || `${meta.title} hero slide`).trim();
    const $img = $('<img decoding="async" data-gp-custom-hero="true">')
      .attr('data-slot', slotId)
      .attr('src', safeSrc)
      .attr('alt', safeAlt);

    $heroBg.append($img);
    fs.writeFileSync(fullPath, $.html());
    return { ok: true, slotId, slot: this.getSlot(pageId, slotId) };
  }

  detachR2Asset(targetUrl, targetKey) {
    const affected = [];
    const pages = this.scanAllPages();
    for (const page of pages) {
      for (const sec of page.sections) {
        for (const slot of sec.slots) {
          const matchesKey = targetKey && slot.r2Key === targetKey;
          const matchesUrl = targetUrl && slot.src === targetUrl;
          if (matchesKey || matchesUrl) {
            const res = this.deleteSlot(page.id, slot.slotId);
            affected.push({
              pageId: page.id,
              slotId: slot.slotId,
              removedPermanently: res.removedPermanently,
              slot: res.slot,
            });
          }
        }
      }
    }
    return affected;
  }

  syncSlotsFromFirestore(records = []) {
    let applied = 0;
    for (const rec of records) {
      if (!rec || !rec.pageId || !rec.slotId) continue;
      try {
        if (rec.customAdded && !rec.deleted && rec.src) {
          if (rec.sectionId === 'hero' || String(rec.slotId).startsWith('hero-custom-')) {
            this.addHeroImage(rec.pageId, {
              src: rec.src,
              alt: rec.alt,
              slotId: rec.slotId,
            });
          } else {
            this.addGalleryItem(rec.pageId, {
              src: rec.src,
              alt: rec.alt,
              caption: rec.caption,
              category: rec.category,
              slotId: rec.slotId,
            });
          }
          applied += 1;
          continue;
        }

        const existing = this.getSlot(rec.pageId, rec.slotId);
        if (!existing) continue;

        if (rec.deleted) {
          if (!existing.deleted) {
            this.deleteSlot(rec.pageId, rec.slotId);
            applied += 1;
          }
        } else if (rec.src) {
          this.updateSlot(rec.pageId, rec.slotId, {
            src: rec.src,
            alt: rec.alt,
            caption: rec.caption,
          });
          applied += 1;
        }
      } catch {
        // skip invalid or non-matching historical records
      }
    }
    return applied;
  }
}
