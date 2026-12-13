// Green Pearl — Smooth Scrolling (Lenis) + GSAP ScrollTrigger Animations across all pages

let lenis = null;

function smoothScrollTo(target, options = {}) {
  if (lenis) {
    lenis.scrollTo(target, { offset: -84, duration: 1.15, ...options });
    return;
  }
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' });
  } else if (target && typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: 'smooth' });
  }
}

// Nav scroll + back-to-top
const nav = document.getElementById('nav');
const toTop = document.getElementById('toTop');
if (nav || toTop) {
  window.addEventListener(
    'scroll',
    () => {
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 40);
      if (toTop) toTop.classList.toggle('show', window.scrollY > 600);
    },
    { passive: true }
  );
}
if (toTop) {
  toTop.onclick = () => smoothScrollTo(0, { offset: 0 });
}

// Mobile menu
const mm = document.getElementById('mobileMenu');
const ham = document.getElementById('hamburger');
function setMenu(open) {
  if (!mm || !ham) return;
  mm.classList.toggle('open', open);
  document.body.style.overflow = open ? 'hidden' : '';
  if (lenis) {
    if (open) lenis.stop();
    else lenis.start();
  }
  ham.textContent = open ? '✕' : '☰';
}
if (ham && mm) {
  ham.onclick = () => setMenu(!mm.classList.contains('open'));
  mm.querySelectorAll('a').forEach((a) => (a.onclick = () => setMenu(false)));
}

// Smooth scroll for in-page anchor links
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    const targetEl = document.querySelector(href);
    if (!targetEl) return;
    e.preventDefault();
    smoothScrollTo(targetEl);
  });
});

// Toast
const toast = document.getElementById('toast');
let toastT;
function showToast(msg) {
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => toast.classList.remove('show'), 3600);
}

// Home Search bar
const searchForm = document.getElementById('searchForm');
if (searchForm) {
  searchForm.onsubmit = (e) => {
    e.preventDefault();
    const d = document.getElementById('sDest')?.value || 'Sri Lanka';
    const p = document.getElementById('sPax')?.value || '2 Adults';
    showToast(`🔍 Searching tours for ${d} · ${p} — our team will email you options!`);
    const pkgSection = document.getElementById('packages');
    if (pkgSection) {
      smoothScrollTo(pkgSection);
    } else {
      window.location.href = `/packages.html?dest=${encodeURIComponent(d)}`;
    }
  };
}

// Package filter (Packages section / Packages page)
const filterBtns = document.querySelectorAll('.filter-btn');
function setFilter(f) {
  const liveCards = document.querySelectorAll('.pkg-card');
  filterBtns.forEach((b) => b.classList.toggle('active', b.dataset.f === f));
  liveCards.forEach((c) => c.classList.toggle('hide', f !== 'all' && c.dataset.cat !== f));
  if (window.gsap) {
    const visibleCards = Array.from(liveCards).filter((c) => !c.classList.contains('hide'));
    if (visibleCards.length) {
      window.gsap.set(visibleCards, { transition: 'none' });
      window.gsap.fromTo(
        visibleCards,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.05,
          ease: 'power2.out',
          clearProps: 'transform,opacity,transition',
        }
      );
    }
  }
  if (lenis) lenis.resize();
  if (window.ScrollTrigger) {
    window.ScrollTrigger.refresh();
  }
}
if (filterBtns.length && document.querySelector('.pkg-card')) {
  filterBtns.forEach((b) => (b.onclick = () => setFilter(b.dataset.f)));
  document.querySelectorAll('.cross-link[data-filter]').forEach((a) => {
    a.onclick = () => setFilter(a.dataset.filter);
  });
  const params = new URLSearchParams(window.location.search);
  const initialFilter = params.get('filter');
  if (initialFilter) setFilter(initialFilter);
}

// Gallery category filter (on gallery.html)
const galleryFilterBtns = document.querySelectorAll('[data-gf]');
const galleryItems = document.querySelectorAll('.g-item[data-gcat]');
if (galleryFilterBtns.length && galleryItems.length) {
  galleryFilterBtns.forEach((btn) => {
    btn.onclick = () => {
      const val = btn.dataset.gf;
      galleryFilterBtns.forEach((b) => b.classList.toggle('active', b === btn));
      galleryItems.forEach((item) => {
        item.classList.toggle('hide', val !== 'all' && item.dataset.gcat !== val);
      });
      if (window.gsap) {
        const visibleItems = Array.from(galleryItems).filter((el) => !el.classList.contains('hide'));
        if (visibleItems.length) {
          window.gsap.set(visibleItems, { transition: 'none' });
          window.gsap.fromTo(
            visibleItems,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              stagger: 0.04,
              ease: 'power2.out',
              clearProps: 'transform,opacity,transition',
            }
          );
        }
      }
      if (lenis) lenis.resize();
      if (window.ScrollTrigger) {
        window.ScrollTrigger.refresh();
      }
    };
  });
}

const WHATSAPP_NUMBER = '94757746891';

function buildWhatsAppUrl(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

// Book buttons on cards -> redirect to WhatsApp chat
document.querySelectorAll('.book-btn[data-name]').forEach((b) => {
  b.onclick = () => {
    const tourName = b.dataset.name;
    window.location.href = buildWhatsAppUrl(`Hello Green Pearl! I'm interested in the ${tourName} tour package.`);
  };
});

// Gallery lightbox
const lb = document.getElementById('lightbox');
const lbImg = document.getElementById('lbImg');
const lbCap = document.getElementById('lbCap');
const lbClose = document.getElementById('lbClose');
function closeLightbox() {
  if (!lb) return;
  lb.classList.remove('open');
  if (lenis) lenis.start();
}
if (lb && lbImg && lbCap) {
  document.querySelectorAll('.g-item').forEach((g) => {
    g.onclick = () => {
      const img = g.querySelector('img');
      if (!img || !img.src) return;
      lbImg.src = img.src.replace('w=700', 'w=1400');
      lbCap.textContent = g.querySelector('figcaption')?.textContent || '';
      lb.classList.add('open');
      if (lenis) lenis.stop();
      if (window.gsap) {
        window.gsap.fromTo(lbImg, { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'power2.out' });
      }
    };
  });
  if (lbClose) lbClose.onclick = closeLightbox;
  lb.onclick = (e) => {
    if (e.target === lb) closeLightbox();
  };
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });
}

// Testimonials carousel
const testiTextEl = document.getElementById('testiText');
if (testiTextEl) {
  const testis = [
    {
      t: '"Green Pearl planned our honeymoon perfectly — private driver, stunning villa, and a whale-watching morning we\'ll never forget. Flawless from start to finish!"',
      n: 'Sarah Mitchell',
      m: 'UK · Honeymoon Tour',
      a: 'SM',
    },
    {
      t: '"The Cultural Triangle tour was incredible. Our guide brought 2,000 years of history to life at Sigiriya. Best organised trip we\'ve ever taken."',
      n: 'Kenji Tanaka',
      m: 'Japan · Cultural Tour',
      a: 'KT',
    },
    {
      t: '"Saw a leopard on our first Yala safari! The tented camp, the food, the team — everything was thoughtful and genuinely eco-friendly."',
      n: 'Emma & Liam Carter',
      m: 'Australia · Safari Tour',
      a: 'EC',
    },
    {
      t: '"From Ella\'s train ride to Galle Fort, every day felt hand-crafted. Green Pearl is now our go-to for Sri Lanka."',
      n: 'Priya Sharma',
      m: 'India · Grand Round Tour',
      a: 'PS',
    },
  ];
  let ti = 0;
  function showTesti(i) {
    ti = (i + testis.length) % testis.length;
    const x = testis[ti];
    testiTextEl.textContent = x.t;
    document.getElementById('testiName').textContent = x.n;
    document.getElementById('testiMeta').textContent = x.m;
    document.getElementById('testiAvatar').textContent = x.a;
    if (window.gsap) {
      const person = document.querySelector('.testi-person');
      window.gsap.fromTo(
        [testiTextEl, person].filter(Boolean),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    }
  }
  const tNext = document.getElementById('tNext');
  const tPrev = document.getElementById('tPrev');
  if (tNext) tNext.onclick = () => showTesti(ti + 1);
  if (tPrev) tPrev.onclick = () => showTesti(ti - 1);
  setInterval(() => showTesti(ti + 1), 6000);
}

// Newsletter
const newsForm = document.getElementById('newsForm');
if (newsForm) {
  newsForm.onsubmit = async (e) => {
    e.preventDefault();
    const emailInput = document.getElementById('newsEmail');
    const email = emailInput?.value?.trim() || '';
    try {
      await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } catch {
      // fallback toast below
    }
    showToast(`💚 Welcome aboard! Travel deals will be sent to ${email}`);
    e.target.reset();
  };
}

// Inquiry Form (on contact.html or tour pages)
const inquiryForm = document.getElementById('inquiryForm');
if (inquiryForm) {
  const params = new URLSearchParams(window.location.search);
  const preTour = params.get('tour');
  const tourSelect = document.getElementById('iTour');
  if (preTour && tourSelect) {
    const opt = Array.from(tourSelect.options).find(
      (o) => o.value.toLowerCase() === preTour.toLowerCase() || o.text.toLowerCase().includes(preTour.toLowerCase())
    );
    if (opt) tourSelect.value = opt.value;
  }

  inquiryForm.onsubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(inquiryForm);
    const payload = Object.fromEntries(formData.entries());
    const submitBtn = inquiryForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const resp = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not send inquiry.');
      showToast(`✅ ${data.message}`);
      inquiryForm.reset();
    } catch (err) {
      showToast(`⚠️ ${err.message}`);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  };
}

// Initialize Lenis Smooth Scrolling synced with GSAP + ScrollTrigger
function initSmoothScroll() {
  if (!window.Lenis) return;

  lenis = new window.Lenis({
    lerp: 0.085,
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.4,
    respectReducedMotion: false,
  });
  window.lenisInstance = lenis;

  if (window.ScrollTrigger) {
    lenis.on('scroll', window.ScrollTrigger.update);
  }

  if (window.gsap) {
    window.gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    window.gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }
}

// GSAP + ScrollTrigger Animations (with non-GSAP fallback)
function initAnimations() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;

  if (!gsap || !ScrollTrigger) {
    initFallbackAnimations();
    return;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('gsap-ready');
  gsap.registerPlugin(ScrollTrigger);

  const animatedEls = new WeakSet();

  // 1. Hero image(s) smooth load, multi-slide crossfade, Ken Burns zoom & scroll parallax
  const heroSection = document.querySelector('header.hero, header.page-hero');
  const heroBg = heroSection?.querySelector('.hero-bg');
  const heroImgs = Array.from(heroBg?.querySelectorAll('img') || []).filter(
    (img) =>
      !img.hasAttribute('hidden') &&
      img.getAttribute('data-gp-deleted') !== 'true' &&
      (img.getAttribute('src') || '').trim() !== ''
  );

  if (heroImgs.length === 1) {
    const heroImg = heroImgs[0];
    if (!heroImg.complete || heroImg.naturalWidth === 0) {
      gsap.set(heroImg, { opacity: 0 });
      const revealHeroImg = () => {
        gsap.to(heroImg, { opacity: 1, duration: 0.5, ease: 'power2.out' });
      };
      heroImg.addEventListener('load', revealHeroImg, { once: true });
      heroImg.addEventListener('error', revealHeroImg, { once: true });
    }

    if (!prefersReduced) {
      gsap.fromTo(
        heroImg,
        { scale: 1 },
        {
          scale: 1.035,
          duration: 12,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          force3D: true,
        }
      );
    }
  } else if (heroImgs.length > 1) {
    let activeSlide = 0;
    let slideTimer = null;

    heroImgs.forEach((img, idx) => {
      gsap.set(img, {
        opacity: idx === 0 ? 1 : 0,
        zIndex: idx === 0 ? 1 : 0,
        scale: 1,
        force3D: true,
      });
    });

    if (!heroImgs[0].complete || heroImgs[0].naturalWidth === 0) {
      gsap.set(heroImgs[0], { opacity: 0 });
      const revealFirst = () => gsap.to(heroImgs[0], { opacity: 1, duration: 0.5, ease: 'power2.out' });
      heroImgs[0].addEventListener('load', revealFirst, { once: true });
      heroImgs[0].addEventListener('error', revealFirst, { once: true });
    }

    const startKenBurns = (img) => {
      if (prefersReduced) return;
      gsap.killTweensOf(img, 'scale');
      gsap.fromTo(img, { scale: 1 }, { scale: 1.035, duration: 7, ease: 'sine.inOut', force3D: true });
    };
    startKenBurns(heroImgs[0]);

    const dotsWrap = document.createElement('div');
    dotsWrap.className = 'hero-dots';
    dotsWrap.setAttribute('aria-label', 'Hero slide controls');
    const dots = heroImgs.map((_, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hero-dot${idx === 0 ? ' active' : ''}`;
      btn.setAttribute('aria-label', `Hero image ${idx + 1}`);
      btn.addEventListener('click', () => goToSlide(idx));
      dotsWrap.appendChild(btn);
      return btn;
    });
    heroSection.appendChild(dotsWrap);

    function goToSlide(nextIdx) {
      const targetIdx = (nextIdx + heroImgs.length) % heroImgs.length;
      if (targetIdx === activeSlide) return;
      const prevImg = heroImgs[activeSlide];
      const nextImg = heroImgs[targetIdx];

      const performSwap = () => {
        gsap.set(nextImg, { zIndex: 1, opacity: 0 });
        gsap.set(prevImg, { zIndex: 0 });
        startKenBurns(nextImg);
        gsap.to(nextImg, { opacity: 1, duration: prefersReduced ? 0.35 : 1.2, ease: 'power2.inOut' });
        gsap.to(prevImg, { opacity: 0, duration: prefersReduced ? 0.35 : 1.2, ease: 'power2.inOut' });
        dots[activeSlide]?.classList.remove('active');
        dots[targetIdx]?.classList.add('active');
        activeSlide = targetIdx;
      };

      if (nextImg.complete && nextImg.naturalWidth > 0) {
        performSwap();
      } else {
        nextImg.addEventListener('load', performSwap, { once: true });
        nextImg.addEventListener('error', performSwap, { once: true });
      }
      resetSlideTimer();
    }

    function resetSlideTimer() {
      clearInterval(slideTimer);
      slideTimer = setInterval(() => goToSlide(activeSlide + 1), 5500);
    }
    resetSlideTimer();
  }

  if (heroBg && heroImgs.length > 0 && !prefersReduced) {
    gsap.fromTo(
      heroBg,
      { yPercent: 0 },
      {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  }

  // 2. Hero text & search bar entrance stagger after first paint frame
  const heroItems = Array.from(
    document.querySelectorAll(
      '.hero-badge, .breadcrumb, .hero h1, .page-hero h1, .hero p.lead, .page-hero p.lead, .hero-actions, .page-pills, .hero-stats > div'
    )
  );
  if (heroItems.length) {
    heroItems.forEach((el) => animatedEls.add(el));
    gsap.set(heroItems, { opacity: 0, y: prefersReduced ? 0 : 30, transition: 'none' });
    requestAnimationFrame(() => {
      gsap.to(heroItems, {
        y: 0,
        opacity: 1,
        duration: prefersReduced ? 0.3 : 0.85,
        stagger: 0.1,
        delay: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity,transition',
      });
    });
  }

  const searchBar = document.getElementById('searchForm');
  if (searchBar) {
    animatedEls.add(searchBar);
    gsap.set(searchBar, { opacity: 0, y: prefersReduced ? 0 : 30, transition: 'none' });
    requestAnimationFrame(() => {
      gsap.to(searchBar, {
        y: 0,
        opacity: 1,
        duration: prefersReduced ? 0.3 : 0.85,
        delay: 0.35,
        ease: 'power3.out',
        clearProps: 'transform,opacity,transition',
      });
    });
  }

  // 3. Animated counters
  document.querySelectorAll('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count) || 0;
    const counterState = { val: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 95%',
      once: true,
      onEnter: () => {
        gsap.to(counterState, {
          val: target,
          duration: prefersReduced ? 0.3 : 1.5,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = Math.round(counterState.val).toLocaleString();
          },
          onComplete: () => {
            el.textContent = target.toLocaleString();
          },
        });
      },
    });
  });

  // 4. Staggered card grids (disable CSS transition during GSAP tween to prevent fighting)
  const gridSelectors = [
    { container: '.cross-grid', item: '.cross-card' },
    { container: '.dest-grid', item: '.dest-card' },
    { container: '.pkg-grid', item: '.pkg-card:not(.hide)' },
    { container: '.why-list', item: '.why-item' },
    { container: '.day-list', item: '.day-item' },
    { container: '.info-cards', item: '.info-card' },
    { container: '.cross-strip', item: 'div' },
  ];

  gridSelectors.forEach(({ container, item }) => {
    document.querySelectorAll(container).forEach((grid) => {
      animatedEls.add(grid);
      const items = Array.from(grid.querySelectorAll(item));
      if (!items.length) return;
      items.forEach((el) => animatedEls.add(el));

      gsap.set(items, { opacity: 0, y: prefersReduced ? 0 : 34, transition: 'none' });
      ScrollTrigger.create({
        trigger: grid,
        start: 'top 90%',
        once: true,
        onEnter: () => {
          gsap.to(items, {
            y: 0,
            opacity: 1,
            duration: prefersReduced ? 0.3 : 0.72,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity,transition',
          });
        },
      });
    });
  });

  // Batch masonry gallery items row-by-row on scroll
  const galleryEls = Array.from(document.querySelectorAll('.gallery-grid .g-item:not(.hide)'));
  if (galleryEls.length) {
    galleryEls.forEach((el) => animatedEls.add(el));
    gsap.set(galleryEls, { opacity: 0, y: prefersReduced ? 0 : 28, transition: 'none' });
    ScrollTrigger.batch(galleryEls, {
      start: 'top 92%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: prefersReduced ? 0.3 : 0.65,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity,transition',
        }),
    });
  }

  // 5. Remaining .reveal blocks, .card-box, and .legal-card
  document.querySelectorAll('.reveal, .card-box, .legal-card').forEach((el) => {
    if (animatedEls.has(el)) return;
    animatedEls.add(el);
    gsap.set(el, { opacity: 0, y: prefersReduced ? 0 : 28, transition: 'none' });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        gsap.to(el, {
          y: 0,
          opacity: 1,
          duration: prefersReduced ? 0.3 : 0.75,
          ease: 'power3.out',
          clearProps: 'transform,opacity,transition',
        });
      },
    });
  });

  // Refresh Lenis dimensions & ScrollTrigger positions once fonts & lazy images finish sizing
  window.addEventListener('load', () => {
    if (lenis) lenis.resize();
    ScrollTrigger.refresh();
  });
  let refreshTimer;
  document.addEventListener(
    'load',
    (e) => {
      if (e.target && e.target.tagName === 'IMG') {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
          if (lenis) lenis.resize();
          ScrollTrigger.refresh();
        }, 150);
      }
    },
    true
  );
}

function initFallbackAnimations() {
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length) {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          const target = +el.dataset.count;
          let cur = 0;
          const step = target / 60;
          const tick = () => {
            cur += step;
            if (cur >= target) {
              el.textContent = target.toLocaleString();
            } else {
              el.textContent = Math.floor(cur).toLocaleString();
              requestAnimationFrame(tick);
            }
          };
          tick();
          io.unobserve(el);
        }),
      { threshold: 0.5 }
    );
    counters.forEach((c) => io.observe(c));
  }

  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length) {
    const rio = new IntersectionObserver(
      (es) =>
        es.forEach((en) => {
          if (en.isIntersecting) en.target.classList.add('visible');
        }),
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => rio.observe(el));
  }
}

// Live Tour Packages Hydration (Firestore tour_packages + /api/packages fallback)
function escapeGpHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function decodeFirestoreField(val) {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('arrayValue' in val) {
    const values = val.arrayValue?.values || [];
    return values.map((v) => decodeFirestoreField(v)).filter((v) => v !== undefined);
  }
  return undefined;
}

function decodeFirestorePackageDoc(doc) {
  if (!doc || !doc.fields) return null;
  const f = doc.fields;
  const idFromName = (doc.name || '').split('/').pop() || '';
  return {
    id: decodeFirestoreField(f.id) || idFromName,
    title: decodeFirestoreField(f.title) || 'Sri Lanka Tour',
    category: decodeFirestoreField(f.category) || 'adventure',
    badge: decodeFirestoreField(f.badge) || '',
    duration: decodeFirestoreField(f.duration) || '5 Days',
    description: decodeFirestoreField(f.description) || '',
    features: decodeFirestoreField(f.features) || [],
    price: decodeFirestoreField(f.price) || '$599',
    priceUnit: decodeFirestoreField(f.priceUnit) || 'per person',
    image: decodeFirestoreField(f.image) || '',
    link: decodeFirestoreField(f.link) || '',
    sortOrder: Number(decodeFirestoreField(f.sortOrder) ?? 0),
    deleted: Boolean(decodeFirestoreField(f.deleted)),
  };
}

async function fetchLivePackagesFromFirestore() {
  try {
    const cfgResp = await fetch('/api/admin/firebase-config', { cache: 'no-store' });
    if (!cfgResp.ok) return null;
    const cfgData = await cfgResp.json();
    const { projectId, firestoreDatabaseId, apiKey } = cfgData?.config || {};
    if (!projectId || !firestoreDatabaseId) return null;

    const queryUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents:runQuery${
      apiKey ? `?key=${encodeURIComponent(apiKey)}` : ''
    }`;

    const resp = await fetch(queryUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'tour_packages' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'deleted' },
              op: 'EQUAL',
              value: { booleanValue: false },
            },
          },
          limit: 100,
        },
      }),
    });
    if (!resp.ok) return null;
    const rows = await resp.json();
    if (!Array.isArray(rows)) return null;

    const pkgs = rows
      .map((row) => decodeFirestorePackageDoc(row.document))
      .filter((p) => p && !p.deleted)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    return pkgs.length > 0 ? pkgs : null;
  } catch {
    return null;
  }
}

function buildPublicPackageCardHtml(pkg, idx, ctaLabel) {
  const cleanTitle = escapeGpHtml(pkg.title);
  const cleanDesc = escapeGpHtml(pkg.description);
  const cleanBadge = escapeGpHtml(pkg.badge || 'Featured');
  const cleanDuration = escapeGpHtml(String(pkg.duration || '5 Days').replace(/^⏱\s*/, ''));
  const cleanPrice = escapeGpHtml(pkg.price || '$599');
  const cleanUnit = escapeGpHtml(pkg.priceUnit || 'per person');
  const cleanImage = escapeGpHtml(
    pkg.image || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80'
  );
  const cleanLink = escapeGpHtml(pkg.link || `/contact.html?tour=${encodeURIComponent(pkg.title)}`);
  const waHref = escapeGpHtml(
    buildWhatsAppUrl(`Hello Green Pearl! I'm interested in the ${pkg.title} tour package.`)
  );
  const cleanCat = escapeGpHtml(pkg.category || 'adventure');
  const slotId = escapeGpHtml(pkg.slotId || `packages-${idx}`);
  const featsHtml = (Array.isArray(pkg.features) ? pkg.features : [])
    .slice(0, 8)
    .map((f) => `<span>${escapeGpHtml(f)}</span>`)
    .join('');

  return `<article class="pkg-card reveal visible" data-pkg-id="${escapeGpHtml(pkg.id)}" data-cat="${cleanCat}"><div class="pkg-img"><a href="${cleanLink}"><img loading="lazy" decoding="async" src="${cleanImage}" alt="${cleanTitle}" data-slot="${slotId}"></a><span class="pkg-badge">${cleanBadge}</span><span class="pkg-days">⏱ ${cleanDuration}</span></div><div class="pkg-body"><h3><a href="${cleanLink}">${cleanTitle}</a></h3><p>${cleanDesc}</p><div class="pkg-feats">${featsHtml}</div><div class="pkg-foot"><div class="pkg-price"><small>From</small><strong>${cleanPrice}</strong><small>${cleanUnit}</small></div><a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">${escapeGpHtml(ctaLabel)}</a></div></div></article>`;
}

async function hydrateLivePackages() {
  const pkgGrid = document.getElementById('pkgGrid');
  const tourSelect = document.getElementById('iTour');
  if (!pkgGrid && !tourSelect) return;

  const [fsPackages, apiPackages] = await Promise.all([
    fetchLivePackagesFromFirestore(),
    fetch('/api/packages', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (Array.isArray(d?.packages) ? d.packages : null))
      .catch(() => null),
  ]);

  const packages = fsPackages && fsPackages.length ? fsPackages : apiPackages;
  if (!packages || !packages.length) return;

  if (pkgGrid) {
    const existingBtn = pkgGrid.querySelector('.pkg-card .pkg-foot .btn');
    const ctaLabel =
      existingBtn?.textContent?.trim() ||
      (window.location.pathname.includes('packages') ? 'View Tour →' : 'Book →');

    pkgGrid.innerHTML = packages.map((pkg, idx) => buildPublicPackageCardHtml(pkg, idx, ctaLabel)).join('');

    const activeFilterBtn = document.querySelector('.filter-btn.active');
    const activeFilter = activeFilterBtn?.dataset?.f || 'all';
    if (activeFilter !== 'all') {
      setFilter(activeFilter);
    } else {
      pkgGrid.querySelectorAll('.pkg-card').forEach((card) => {
        card.style.opacity = '';
        card.style.transform = '';
      });
      if (lenis) lenis.resize();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }
  }

  if (tourSelect) {
    const prevValue = tourSelect.value;
    const preTour = new URLSearchParams(window.location.search).get('tour') || prevValue;
    const options = [
      `<option value="Custom Sri Lanka Tour">Custom Sri Lanka Tour (Tailor-made)</option>`,
      ...packages.map((pkg) => {
        const dur = pkg.duration ? ` (${pkg.duration})` : '';
        return `<option value="${escapeGpHtml(pkg.title)}">${escapeGpHtml(pkg.title)}${escapeGpHtml(dur)}</option>`;
      }),
    ];
    tourSelect.innerHTML = options.join('');
    if (preTour) {
      const match = Array.from(tourSelect.options).find(
        (o) =>
          o.value.toLowerCase() === preTour.toLowerCase() ||
          o.text.toLowerCase().includes(preTour.toLowerCase())
      );
      if (match) tourSelect.value = match.value;
    }
  }
}

function wireWhatsAppCardLinks() {
  document.querySelectorAll('.pkg-card').forEach((card) => {
    const title = card.querySelector('h3')?.textContent?.trim() || 'Sri Lanka Tour';
    const btn = card.querySelector('.pkg-foot .btn');
    if (btn && btn.tagName === 'A') {
      btn.href = buildWhatsAppUrl(`Hello Green Pearl! I'm interested in the ${title} tour package.`);
      btn.target = '_blank';
      btn.rel = 'noopener noreferrer';
    }
  });

  document.querySelectorAll('.dest-card').forEach((card) => {
    const title = card.querySelector('h3')?.textContent?.trim() || 'Sri Lanka';
    const link = card.querySelector('.dest-meta a');
    if (link) {
      link.href = buildWhatsAppUrl(`Hello Green Pearl! I'm interested in visiting ${title}.`);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
  });

  document.querySelectorAll('.cross-card').forEach((card) => {
    const title = card.querySelector('h3')?.textContent?.trim() || 'Sri Lanka Tours';
    const link = card.querySelector('.cross-link');
    if (link) {
      link.href = buildWhatsAppUrl(`Hello Green Pearl! I'm interested in ${title} tours.`);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
  });

  document.querySelectorAll('aside.card-box a.btn-primary[href*="/contact.html"]').forEach((btn) => {
    const heading = document.querySelector('.page-hero h1')?.textContent?.trim() || 'Sri Lanka Tour';
    btn.href = buildWhatsAppUrl(`Hello Green Pearl! I'd like to book ${heading}.`);
    btn.target = '_blank';
    btn.rel = 'noopener noreferrer';
  });

  if (!document.querySelector('.whatsapp-float')) {
    const waFloat = document.createElement('a');
    waFloat.className = 'whatsapp-float';
    waFloat.href = buildWhatsAppUrl("Hello Green Pearl! I'd like to plan a Sri Lanka trip.");
    waFloat.target = '_blank';
    waFloat.rel = 'noopener noreferrer';
    waFloat.setAttribute('aria-label', 'Chat on WhatsApp');
    waFloat.innerHTML =
      '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3C8.82 3 3 8.82 3 16c0 2.31.61 4.57 1.77 6.56L3 29l6.62-1.73A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.62c-2.06 0-4.08-.55-5.84-1.6l-.42-.25-3.93 1.03 1.05-3.83-.27-.44A10.56 10.56 0 0 1 5.38 16c0-5.86 4.76-10.62 10.62-10.62S26.62 10.14 26.62 16 21.86 26.62 16 26.62zm5.82-7.95c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.68.77.24 1.47.21 2.02.13.62-.09 1.89-.77 2.16-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37z"/></svg>';
    document.body.appendChild(waFloat);
  }
}

initSmoothScroll();
initAnimations();
wireWhatsAppCardLinks();
hydrateLivePackages();
