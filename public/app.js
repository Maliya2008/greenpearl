(function () {
  "use strict";

  /* ----------------------------------------------------------
     1. SELF-CONTAINED SCENIC SVG ARTWORK & R2 / FIRESTORE HYDRATION
        (Zero broken images offline; upgrades to /r2/ when served)
     ---------------------------------------------------------- */
  const SCENES = {
    "misty-highlands": ["#16271d", "#2c4c3a", "#d8cbb5", "M0,560 Q320,420 680,500 T1280,450 L1280,800 L0,800 Z", "M0,630 Q420,510 860,600 T1280,540 L1280,800 L0,800 Z"],
    "tea-hills": ["#1c3525", "#3d6b47", "#cfe0b8", "M0,520 Q280,380 620,490 T1280,430 L1280,800 L0,800 Z", "M0,620 Q360,500 760,590 T1280,560 L1280,800 L0,800 Z"],
    "kandyan-culture": ["#2c1f19", "#5c3825", "#e2b87b", "M0,580 Q320,490 640,560 T1280,520 L1280,800 L0,800 Z", "M0,660 Q480,600 960,650 T1280,620 L1280,800 L0,800 Z"],
    "tropical-sunset": ["#1e2d33", "#4c5f58", "#eac086", "M0,540 Q320,520 640,545 T1280,535 L1280,800 L0,800 Z", "M0,620 Q400,605 800,625 T1280,615 L1280,800 L0,800 Z"],
    "sigiriya": ["#1b2e22", "#35533e", "#dfd1b4", "M460,540 L510,270 L770,270 L820,540 Z", "M0,590 Q360,520 720,570 T1280,540 L1280,800 L0,800 Z"],
    "ella-train": ["#1a3026", "#2e5441", "#b7ccb5", "M0,540 Q320,430 640,510 T1280,470 L1280,800 L0,800 Z", "M160,620 C380,520 880,520 1120,620 L1120,660 L160,660 Z"],
    "kandy-temple": ["#26211a", "#4a3f2d", "#e3c58e", "M380,520 L640,360 L900,520 Z", "M0,580 Q440,540 880,570 T1280,550 L1280,800 L0,800 Z"],
    "yala-safari": ["#242b1d", "#4c5433", "#d8c493", "M0,550 Q380,470 760,530 T1280,490 L1280,800 L0,800 Z", "M0,640 Q420,590 840,630 T1280,610 L1280,800 L0,800 Z"],
    "mirissa-beach": ["#183336", "#2c6466", "#edd3a1", "M0,530 Q360,510 720,535 T1280,520 L1280,800 L0,800 Z", "M0,610 Q420,585 840,615 T1280,595 L1280,800 L0,800 Z"],
    "dambulla": ["#28211b", "#574331", "#ddb982", "M220,560 Q640,260 1060,560 Z", "M0,620 Q420,580 840,610 T1280,590 L1280,800 L0,800 Z"],
    "galle-fort": ["#212f34", "#3d555e", "#ece1cc", "M0,540 Q320,510 640,540 T1280,525 L1280,800 L0,800 Z", "M380,420 L900,420 L900,620 L380,620 Z"],
  };

  function buildSceneDataUri(sceneName) {
    const cfg = SCENES[sceneName] || SCENES["misty-highlands"];
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="${cfg[0]}"/><stop offset="58%" stop-color="${cfg[1]}"/><stop offset="100%" stop-color="#141e17"/>` +
      `</linearGradient></defs>` +
      `<rect width="1280" height="800" fill="url(#g)"/>` +
      `<circle cx="960" cy="210" r="110" fill="${cfg[2]}" fill-opacity="0.22"/>` +
      `<path d="${cfg[3]}" fill="#132118" fill-opacity="0.58"/>` +
      `<path d="${cfg[4]}" fill="#0e1912" fill-opacity="0.72"/>` +
      `</svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  document.querySelectorAll("img[data-scene]").forEach(function (img) {
    const uri = buildSceneDataUri(img.getAttribute("data-scene"));
    img.src = uri;
    const card = img.closest(".bento-item");
    if (card) card.setAttribute("data-src", uri);
  });

  function applyImageManifest(images, gallery) {
    document.querySelectorAll("img[data-image-key]").forEach(function (img) {
      const key = img.getAttribute("data-image-key");
      let entry = images[key];
      if (!entry && key && key.startsWith("gallery.")) {
        const slot = key.slice("gallery.".length);
        entry = gallery["slot " + slot] || gallery[slot];
      }
      if (!entry) return;

      const card = img.closest(".bento-item");
      if (card && entry.hidden) {
        card.setAttribute("data-admin-hidden", "true");
        card.style.display = "none";
        return;
      }

      if (entry.scene && SCENES[entry.scene] && !entry.url) {
        const sceneUri = buildSceneDataUri(entry.scene);
        img.src = sceneUri;
        if (card) card.setAttribute("data-src", sceneUri);
      }

      if (typeof entry.url === "string" && entry.url.trim()) {
        const rawUrl = entry.url.trim();
        const isLocal = /^\/(r2|uploads)\//.test(rawUrl);
        const isHttp = /^https?:\/\//i.test(rawUrl);
        if (isLocal || isHttp) {
          img.src = rawUrl;
          if (card) card.setAttribute("data-src", rawUrl);
        }
      }

      if (typeof entry.alt === "string" && entry.alt.trim()) {
        img.alt = entry.alt.trim();
      }

      if (typeof entry.objectPosition === "string" && entry.objectPosition.trim()) {
        img.style.objectPosition = entry.objectPosition.trim();
      }

      if (card && typeof entry.caption === "string" && entry.caption.trim()) {
        const cleanCap = entry.caption.trim();
        card.setAttribute("data-caption", cleanCap);
        const tag = card.querySelector(".bento-caption-tag");
        if (tag) tag.textContent = cleanCap;
      }
    });
  }

  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    fetch("/api/r2/manifest")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (manifest) {
        if (!manifest) return;
        applyImageManifest(manifest.images || {}, manifest.gallery || {});
      })
      .catch(function () {});

    fetch("/api/firebase-config")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(async function (cfg) {
        if (!cfg || !cfg.configured || !cfg.apiKey || !cfg.firestoreDatabaseId) return;
        const [{ initializeApp, getApps, getApp }, { getFirestore, collection, query, limit, getDocs }] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js"),
          import("https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js"),
        ]);
        const app = getApps().length
          ? getApp()
          : initializeApp({
              apiKey: cfg.apiKey,
              authDomain: cfg.authDomain,
              projectId: cfg.projectId,
              storageBucket: cfg.storageBucket,
              messagingSenderId: cfg.messagingSenderId,
              appId: cfg.appId,
            });
        const db = getFirestore(app, cfg.firestoreDatabaseId);
        const snap = await getDocs(query(collection(db, "site_media"), limit(100)));
        const firestoreImages = {};
        snap.forEach(function (docSnap) {
          firestoreImages[docSnap.id] = docSnap.data();
        });
        if (Object.keys(firestoreImages).length) {
          applyImageManifest(firestoreImages, {});
        }
      })
      .catch(function () {});
  }

  /* ----------------------------------------------------------
     2. NAVIGATION SCROLL STATE, ACTIVE LINKS & MOBILE MENU
     ---------------------------------------------------------- */
  const nav = document.getElementById("nav");
  let lastY = window.scrollY;

  function onScroll() {
    const y = Math.max(0, window.scrollY);
    if (nav) {
      if (y <= 140) nav.classList.remove("nav-hidden");
      else if (y > lastY + 10) nav.classList.add("nav-hidden");
      else if (y < lastY - 10) nav.classList.remove("nav-hidden");
    }
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const currentPath = (window.location.pathname || "/").replace(/\.html$/, "") || "/";
  const normalizedPath = currentPath === "/index" ? "/" : currentPath;
  const packageRoutes = new Set([
    "/packages",
    "/grand-sri-lanka",
    "/cultural-journeys",
    "/wildlife-adventures",
    "/tropical-escapes",
  ]);
  const contactRoutes = new Set(["/contact", "/faq"]);

  document.querySelectorAll(".nav-links a, .mobile-menu a:not(.btn), .mobile-bottom-bar a").forEach(function (link) {
    const href = (link.getAttribute("href") || "").replace(/\.html$/, "") || "/";
    const isMatch =
      href === normalizedPath ||
      (href === "/packages" && packageRoutes.has(normalizedPath)) ||
      (href === "/contact" && contactRoutes.has(normalizedPath));
    link.classList.toggle("active", isMatch);
  });

  const mobileMenu = document.getElementById("mobileMenu");
  const navToggle = document.getElementById("navToggle");
  const mobileMenuClose = document.getElementById("mobileMenuClose");
  if (navToggle && mobileMenu) {
    navToggle.addEventListener("click", function () {
      mobileMenu.classList.add("open");
      document.body.style.overflow = "hidden";
    });
  }
  function closeDrawer() {
    if (!mobileMenu) return;
    mobileMenu.classList.remove("open");
    document.body.style.overflow = "";
  }
  if (mobileMenuClose) mobileMenuClose.addEventListener("click", closeDrawer);
  if (mobileMenu) {
    mobileMenu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeDrawer);
    });
  }

  /* ----------------------------------------------------------
     3. HOME: INTERACTIVE SRI LANKA REGION & SEASON ATLAS
     ---------------------------------------------------------- */
  const atlasRoot = document.getElementById("ceylonAtlas");
  if (atlasRoot) {
    const ATLAS_DATA = {
      cultural: {
        kicker: "Ancient Kingdoms · UNESCO Triangle",
        title: "Cultural Triangle & Royal Cities",
        desc: "Explore two millennia of stone stupas, 5th-century rock citadels, frescoed cave temples, and evening Kandyan drumming surrounded by quiet monastic reservoirs.",
        stops: [
          { name: "Sigiriya Fortress", detail: "Dawn climb up the Lion Rock & royal water gardens" },
          { name: "Dambulla Caves", detail: "Five golden sanctuary caves & 150+ Buddha statues" },
          { name: "Polonnaruwa & Kandy", detail: "Medieval courtyard ruins & Temple of the Tooth" },
        ],
        driveTime: "3.5 – 4.5 hrs from CMB",
        duration: "3 – 5 Nights",
        link: "/cultural-journeys",
        linkLabel: "Explore Cultural Journeys →",
        seasons: {
          "dec-apr": { window: "Dec – Apr · Dry & Bright", temp: "27°C – 31°C", note: "Crisp mornings for climbing" },
          "may-sep": { window: "May – Sep · Minneriya Gathering", temp: "29°C – 33°C", note: "Peak wild elephant herds" },
        },
      },
      highlands: {
        kicker: "Misty Plateaus · Tea Heritage",
        title: "Central Highlands & Tea Country",
        desc: "Ascend into cool cloud forests, terraced emerald tea estates, colonial hill bungalows, and the iconic mountain railway crossing Nine Arches Bridge.",
        stops: [
          { name: "Nuwara Eliya", detail: "Heritage tea factories & high-altitude tasting" },
          { name: "Horton Plains", detail: "World's End escarpment trek above misty valleys" },
          { name: "Ella & Demodara", detail: "Scenic observation-car rail & Little Adam's Peak" },
        ],
        driveTime: "5.0 – 6.0 hrs from CMB",
        duration: "3 – 4 Nights",
        link: "/grand-sri-lanka",
        linkLabel: "See Highland Circuit →",
        seasons: {
          "dec-apr": { window: "Dec – Apr · Clear Horizon", temp: "14°C – 21°C", note: "Clear sunrise treks at World's End" },
          "may-sep": { window: "May – Sep · Lush Monsoonal Mist", temp: "16°C – 22°C", note: "Full waterfalls & quiet rail cars" },
        },
      },
      coastal: {
        kicker: "Indian Ocean · Historic Forts",
        title: "Southern Coast & Galle Fort",
        desc: "Unwind across palm-fringed bays from Mirissa to Unawatuna, pair morning whale-watching voyages with golden-hour walks along Galle's 17th-century ramparts.",
        stops: [
          { name: "Galle Fort", detail: "UNESCO Dutch-era stone bastions & quiet courtyards" },
          { name: "Mirissa Bay", detail: "Seasonal blue whale spotting & calm crescent surf" },
          { name: "Unawatuna & Bentota", detail: "Protected reef swimming & lagoon sanctuaries" },
        ],
        driveTime: "2.0 – 2.5 hrs via Expressway",
        duration: "3 – 5 Nights",
        link: "/tropical-escapes",
        linkLabel: "Explore Tropical Escapes →",
        seasons: {
          "dec-apr": { window: "Dec – Apr · Calm South Seas", temp: "28°C – 31°C", note: "Peak Mirissa blue whale season" },
          "may-sep": { window: "May – Sep · East Coast Pair", temp: "29°C – 33°C", note: "Switch coast to Trincomalee" },
        },
      },
      wildlife: {
        kicker: "National Parks · Safari Trails",
        title: "Yala, Udawalawe & Minneriya",
        desc: "Embark on private dawn and dusk 4x4 jeep drives guided by seasoned naturalists tracking wild leopards, sloth bears, and hundreds of wild Asian elephants.",
        stops: [
          { name: "Yala National Park", detail: "Coastal scrub & high leopard sighting density" },
          { name: "Udawalawe Park", detail: "Open grasslands ideal for elephant families" },
          { name: "Sinharaja Forest", detail: "UNESCO endemic birding & rainforest canopy" },
        ],
        driveTime: "4.5 – 5.5 hrs from CMB",
        duration: "4 – 6 Nights",
        link: "/wildlife-adventures",
        linkLabel: "Explore Wildlife Safaris →",
        seasons: {
          "dec-apr": { window: "Dec – Apr · Active Waterholes", temp: "26°C – 32°C", note: "Prime migratory bird & leopard tracks" },
          "may-sep": { window: "May – Sep · Dry-Season Grazing", temp: "28°C – 34°C", note: "Minneriya Gathering peak months" },
        },
      },
    };

    let activeRegion = "cultural";
    let activeSeason = "dec-apr";

    const regionBtns = Array.from(atlasRoot.querySelectorAll("[data-atlas-region]"));
    const seasonBtns = Array.from(atlasRoot.querySelectorAll("[data-atlas-season]"));

    function renderAtlas() {
      const data = ATLAS_DATA[activeRegion] || ATLAS_DATA.cultural;
      const seasonInfo = data.seasons[activeSeason] || data.seasons["dec-apr"];

      const kickerEl = document.getElementById("atlasKicker");
      const titleEl = document.getElementById("atlasTitle");
      const descEl = document.getElementById("atlasDesc");
      const stopsEl = document.getElementById("atlasStops");
      const driveEl = document.getElementById("atlasDrive");
      const durEl = document.getElementById("atlasDuration");
      const seasonWinEl = document.getElementById("atlasSeasonWindow");
      const tempEl = document.getElementById("atlasTemp");
      const noteEl = document.getElementById("atlasSeasonNote");
      const linkEl = document.getElementById("atlasLink");

      if (kickerEl) kickerEl.textContent = data.kicker;
      if (titleEl) titleEl.textContent = data.title;
      if (descEl) descEl.textContent = data.desc;
      if (driveEl) driveEl.textContent = data.driveTime;
      if (durEl) durEl.textContent = data.duration;
      if (seasonWinEl) seasonWinEl.textContent = seasonInfo.window;
      if (tempEl) tempEl.textContent = seasonInfo.temp;
      if (noteEl) noteEl.textContent = seasonInfo.note;
      if (linkEl) {
        linkEl.setAttribute("href", data.link);
        linkEl.textContent = data.linkLabel;
      }

      if (stopsEl) {
        stopsEl.textContent = "";
        data.stops.forEach(function (stop) {
          const box = document.createElement("div");
          box.className = "atlas-stop-item";
          const strong = document.createElement("strong");
          strong.textContent = stop.name;
          const span = document.createElement("span");
          span.textContent = stop.detail;
          box.appendChild(strong);
          box.appendChild(span);
          stopsEl.appendChild(box);
        });
      }

      regionBtns.forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-atlas-region") === activeRegion);
      });
      seasonBtns.forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-atlas-season") === activeSeason);
      });
    }

    regionBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeRegion = btn.getAttribute("data-atlas-region") || "cultural";
        renderAtlas();
      });
    });
    seasonBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeSeason = btn.getAttribute("data-atlas-season") || "dec-apr";
        renderAtlas();
      });
    });
    renderAtlas();
  }

  /* ----------------------------------------------------------
     4. HOME: INTERACTIVE ROUTE & PACE ESTIMATOR
     ---------------------------------------------------------- */
  const estimatorRoot = document.getElementById("routeEstimator");
  if (estimatorRoot) {
    const ROUTE_PLANS = {
      short: {
        label: "5–7 Days",
        pace: "Focused 2–3 Hub Loop",
        stops: {
          heritage: ["Negombo (1N)", "Sigiriya & Dambulla (2N)", "Kandy Royal City (2N)", "Colombo Departure"],
          wildlife: ["Udawalawe Safari (2N)", "Yala Leopard Sector (2N)", "Galle Fort Coast (1N)", "Colombo Departure"],
          highlands: ["Kandy Tea Foothills (1N)", "Nuwara Eliya Bungalows (2N)", "Ella Scenic Rail (2N)", "Colombo Transfer"],
          coastal: ["Galle Fort Ramparts (2N)", "Mirissa Crescent Bay (2N)", "Bentota Lagoon (1N)", "CMB Expressway"],
        },
        journeyMap: {
          heritage: "Cultural Heritage Tour",
          wildlife: "Wildlife Adventure",
          highlands: "Custom Sri Lanka Journey",
          coastal: "Tropical Island Escape",
        },
      },
      medium: {
        label: "8–11 Days",
        pace: "Balanced 4-Region Circuit",
        stops: {
          heritage: ["Sigiriya & Polonnaruwa (3N)", "Kandy Heritage (2N)", "Nuwara Eliya (2N)", "Galle Fort Coast (2N)"],
          wildlife: ["Minneriya Elephant Park (2N)", "Ella Cloud Trail (2N)", "Yala & Udawalawe (3N)", "Mirissa Coast (2N)"],
          highlands: ["Sigiriya Citadel (2N)", "Kandy Hills (2N)", "Nuwara Eliya & Horton Plains (3N)", "Ella & South Coast (3N)"],
          coastal: ["Galle Fort (2N)", "Mirissa Whale Coast (3N)", "Udawalawe Safari (2N)", "Bentota Sanctuary (3N)"],
        },
        journeyMap: {
          heritage: "Cultural Heritage Tour",
          wildlife: "Wildlife Adventure",
          highlands: "Custom Sri Lanka Journey",
          coastal: "Tropical Island Escape",
        },
      },
      grand: {
        label: "12–15 Days",
        pace: "Unhurried Full-Island Grand Circuit",
        stops: {
          heritage: ["Negombo & Sigiriya (4N)", "Polonnaruwa & Kandy (3N)", "Nuwara Eliya & Ella (3N)", "Mirissa & Galle Fort (4N)"],
          wildlife: ["Minneriya Gathering (3N)", "Horton Plains Trek (2N)", "Yala & Udawalawe (4N)", "Sinharaja & South Coast (4N)"],
          highlands: ["Sigiriya & Dambulla (3N)", "Kandy & Peradeniya (2N)", "Tea Estates & Scenic Rail (4N)", "Mirissa & Unawatuna (4N)"],
          coastal: ["Negombo Lagoon (2N)", "Tea Country Rail (3N)", "Yala Coastline (2N)", "Mirissa, Unawatuna & Galle (6N)"],
        },
        journeyMap: {
          heritage: "The Grand Sri Lanka",
          wildlife: "The Grand Sri Lanka",
          highlands: "The Grand Sri Lanka",
          coastal: "The Grand Sri Lanka",
        },
      },
    };

    const TIER_DETAILS = {
      boutique: {
        title: "Boutique Heritage",
        note: "Intimate design-led manor houses, hill bungalows, and coastal villas with curated bed & breakfast.",
      },
      luxury: {
        title: "Luxury Collection",
        note: "5-star plantation retreats, private tented safari camps, and premier beachfront suites.",
      },
      villas: {
        title: "Private Villas",
        note: "Exclusive-use staffed residences ideal for families and small groups seeking full privacy.",
      },
    };

    let estDuration = "grand";
    let estFocus = "heritage";
    let estTier = "boutique";

    const durBtns = Array.from(estimatorRoot.querySelectorAll("[data-est-duration]"));
    const focusBtns = Array.from(estimatorRoot.querySelectorAll("[data-est-focus]"));
    const tierBtns = Array.from(estimatorRoot.querySelectorAll("[data-est-tier]"));

    function renderEstimator() {
      const plan = ROUTE_PLANS[estDuration] || ROUTE_PLANS.grand;
      const tier = TIER_DETAILS[estTier] || TIER_DETAILS.boutique;
      const stops = plan.stops[estFocus] || plan.stops.heritage;
      const matchedJourney = plan.journeyMap[estFocus] || "The Grand Sri Lanka";

      const titleEl = document.getElementById("estTitle");
      const summaryEl = document.getElementById("estSummary");
      const listEl = document.getElementById("estStops");
      const metaEl = document.getElementById("estMeta");
      const ctaEl = document.getElementById("estCta");

      if (titleEl) titleEl.textContent = matchedJourney + " · " + plan.label;
      if (summaryEl) {
        summaryEl.textContent = plan.pace + " featuring " + tier.title + " stays: " + tier.note + " Includes private AC transport and dedicated English-speaking chauffeur-guide.";
      }
      if (metaEl) {
        metaEl.textContent = "Includes CMB airport pickup · Daily breakfast · Flexible departure";
      }

      if (listEl) {
        listEl.textContent = "";
        stops.forEach(function (stop, idx) {
          const li = document.createElement("li");
          const num = document.createElement("span");
          num.className = "mono";
          num.textContent = "0" + (idx + 1);
          const txt = document.createElement("span");
          txt.textContent = stop;
          li.appendChild(num);
          li.appendChild(txt);
          listEl.appendChild(li);
        });
      }

      if (ctaEl) {
        const brief = "Route Estimate: " + plan.label + " | Focus: " + estFocus + " | Stay Tier: " + tier.title + " | Stops: " + stops.join(" -> ");
        ctaEl.setAttribute(
          "href",
          "/contact?journey=" + encodeURIComponent(matchedJourney) + "&notes=" + encodeURIComponent(brief)
        );
      }

      durBtns.forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-est-duration") === estDuration); });
      focusBtns.forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-est-focus") === estFocus); });
      tierBtns.forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-est-tier") === estTier); });
    }

    durBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        estDuration = btn.getAttribute("data-est-duration") || "grand";
        renderEstimator();
      });
    });
    focusBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        estFocus = btn.getAttribute("data-est-focus") || "heritage";
        renderEstimator();
      });
    });
    tierBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        estTier = btn.getAttribute("data-est-tier") || "boutique";
        renderEstimator();
      });
    });
    renderEstimator();
  }

  /* ----------------------------------------------------------
     5. ACCORDIONS (ITINERARIES & FAQ)
     ---------------------------------------------------------- */
  document.querySelectorAll(".accordion-header").forEach(function (btn) {
    const content = btn.nextElementSibling;
    if (content && btn.getAttribute("aria-expanded") === "true") {
      content.style.maxHeight = content.scrollHeight + "px";
    }
    btn.addEventListener("click", function () {
      if (!content) return;
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!expanded));
      content.style.maxHeight = expanded ? null : content.scrollHeight + "px";
    });
  });

  /* ----------------------------------------------------------
     6. PACKAGES: MULTI-AXIS FILTER & SIDE-BY-SIDE COMPARE MATRIX
     ---------------------------------------------------------- */
  const filterBtns = Array.from(document.querySelectorAll("[data-package-filter]"));
  const durFilterBtns = Array.from(document.querySelectorAll("[data-duration-filter]"));
  const pkgSections = Array.from(document.querySelectorAll("[data-package-category]"));
  const pkgItems = Array.from(document.querySelectorAll("[data-pkg-duration]"));

  let currentCatFilter = "all";
  let currentDurFilter = "all";

  function applyPackageFilters() {
    pkgItems.forEach(function (item) {
      const cat = item.getAttribute("data-pkg-category") || "";
      const dur = item.getAttribute("data-pkg-duration") || "";
      const catOk = currentCatFilter === "all" || cat === currentCatFilter;
      const durOk = currentDurFilter === "all" || dur === currentDurFilter;
      item.style.display = catOk && durOk ? "" : "none";
    });

    pkgSections.forEach(function (sec) {
      const itemsInSec = Array.from(sec.querySelectorAll("[data-pkg-duration]"));
      if (!itemsInSec.length) return;
      const hasVisible = itemsInSec.some(function (el) { return el.style.display !== "none"; });
      sec.style.display = hasVisible ? "" : "none";
    });
  }

  if (filterBtns.length && pkgItems.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentCatFilter = btn.getAttribute("data-package-filter") || "all";
        filterBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
        applyPackageFilters();
      });
    });
  }

  if (durFilterBtns.length && pkgItems.length) {
    durFilterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentDurFilter = btn.getAttribute("data-duration-filter") || "all";
        durFilterBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
        applyPackageFilters();
      });
    });
  }

  const comparePanel = document.getElementById("comparePanel");
  const compareTableBody = document.getElementById("compareTableBody");
  const compareClearBtn = document.getElementById("compareClearBtn");
  const compareCountBadge = document.getElementById("compareCountText");
  const compareBtns = Array.from(document.querySelectorAll("[data-compare-id]"));

  if (comparePanel && compareTableBody && compareBtns.length) {
    const COMPARE_DATA = {
      grand: {
        name: "The Grand Sri Lanka",
        duration: "14 Nights / 15 Days",
        regions: "Negombo, Sigiriya, Polonnaruwa, Kandy, Nuwara Eliya, Ella, Mirissa, Unawatuna",
        focus: "Full-Island Heritage, Wildlife & Coast",
        season: "Year-round (Peak Dec – Apr)",
        url: "/contact?journey=The%20Grand%20Sri%20Lanka",
      },
      short: {
        name: "Short Escape",
        duration: "10 Nights / 11 Days",
        regions: "Colombo, Nuwara Eliya, Ella, Udawalawe, Sinharaja, Kitulgala",
        focus: "Tea Highlands, Rainforest & Wildlife",
        season: "Dec – Apr & Jul – Sep",
        url: "/contact?journey=Custom%20Sri%20Lanka%20Journey",
      },
      classic: {
        name: "Classic Island Escape",
        duration: "5 Nights / 6 Days",
        regions: "Negombo, Dambulla, Sigiriya, Minneriya, Kandy",
        focus: "Cultural Triangle & Elephant Gathering",
        season: "Year-round (Best May – Oct for Minneriya)",
        url: "/contact?journey=Cultural%20Heritage%20Tour",
      },
      wildlife: {
        name: "Wildlife Adventure",
        duration: "6 Days",
        regions: "Minneriya, Udawalawe, Yala National Park",
        focus: "Private 4x4 Jeep Safaris & Nature Trails",
        season: "Feb – Jul & Dry Months",
        url: "/contact?journey=Wildlife%20Adventure",
      },
      tropical: {
        name: "Tropical Island Escape",
        duration: "Custom (5–8 Days)",
        regions: "Mirissa, Unawatuna, Galle Fort, Bentota",
        focus: "Coastal Resorts, Whale Watching & Sunsets",
        season: "Dec – Apr (South) / May – Sep (East)",
        url: "/contact?journey=Tropical%20Island%20Escape",
      },
      cultural: {
        name: "Cultural Heritage Tour",
        duration: "Custom (6–9 Days)",
        regions: "Sigiriya, Polonnaruwa, Dambulla, Kandy, Galle",
        focus: "UNESCO Cities, Temples & Living Traditions",
        season: "Year-round",
        url: "/contact?journey=Cultural%20Heritage%20Tour",
      },
      adventure: {
        name: "Adventure Expedition",
        duration: "Custom (7–10 Days)",
        regions: "Kitulgala, Horton Plains, Ella, Sinharaja",
        focus: "Mountain Treks, River Rafting & Eco Camps",
        season: "Jan – Apr & Jul – Sep",
        url: "/contact?journey=Adventure%20Expedition",
      },
    };

    let selectedIds = [];

    function renderCompare() {
      if (compareCountBadge) {
        compareCountBadge.textContent = selectedIds.length
          ? "Comparing " + selectedIds.length + " / 3 journeys"
          : "Select up to 3 journeys using Compare buttons below";
      }
      compareBtns.forEach(function (btn) {
        const id = btn.getAttribute("data-compare-id");
        const active = selectedIds.indexOf(id) !== -1;
        btn.classList.toggle("active", active);
        btn.textContent = active ? "Selected ✓" : "+ Compare";
      });

      comparePanel.style.display = selectedIds.length ? "" : "none";
      compareTableBody.textContent = "";
      if (!selectedIds.length) return;

      const rows = [
        { label: "Journey", key: "name", isHeader: true },
        { label: "Duration", key: "duration" },
        { label: "Key Regions", key: "regions" },
        { label: "Travel Focus", key: "focus" },
        { label: "Best Season", key: "season" },
        { label: "Next Step", key: "url", isAction: true },
      ];

      rows.forEach(function (rowDef) {
        const tr = document.createElement("tr");
        const th = document.createElement("th");
        th.textContent = rowDef.label;
        tr.appendChild(th);

        selectedIds.forEach(function (id) {
          const item = COMPARE_DATA[id];
          const td = document.createElement("td");
          if (rowDef.isHeader) {
            const strong = document.createElement("strong");
            strong.textContent = item.name;
            td.appendChild(strong);
          } else if (rowDef.isAction) {
            const a = document.createElement("a");
            a.className = "btn btn-primary btn-sm";
            a.href = item.url;
            a.textContent = "Request Quote";
            td.appendChild(a);
          } else {
            td.textContent = item[rowDef.key];
          }
          tr.appendChild(td);
        });
        compareTableBody.appendChild(tr);
      });
    }

    compareBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-compare-id");
        if (!id || !COMPARE_DATA[id]) return;
        const idx = selectedIds.indexOf(id);
        if (idx !== -1) {
          selectedIds.splice(idx, 1);
        } else {
          if (selectedIds.length >= 3) selectedIds.shift();
          selectedIds.push(id);
        }
        renderCompare();
      });
    });

    if (compareClearBtn) {
      compareClearBtn.addEventListener("click", function () {
        selectedIds = [];
        renderCompare();
      });
    }
    renderCompare();
  }

  /* ----------------------------------------------------------
     7. DEDICATED JOURNEY PAGES: STAY TIER SELECTOR
     ---------------------------------------------------------- */
  const tierSelector = document.getElementById("journeyTierSelector");
  if (tierSelector) {
    const TIER_COPY = {
      "Boutique Heritage": "Handpicked colonial manors, tea-country bungalows, and design-led boutique hotels with daily breakfast.",
      "Luxury Collection": "Premier 5-star resorts, luxury tented safari lodges, and elevated dining options.",
      "Private Villas": "Exclusive-use staffed villas and private residences tailored for families or intimate groups.",
    };
    const tierBtns = Array.from(tierSelector.querySelectorAll("[data-stay-tier]"));
    const tierNote = document.getElementById("journeyTierNote");
    const quoteCta = document.getElementById("journeyQuoteCta");
    const baseHref = quoteCta ? quoteCta.getAttribute("href") || "/contact" : "/contact";

    function selectTier(tier) {
      tierBtns.forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-stay-tier") === tier);
      });
      if (tierNote) tierNote.textContent = TIER_COPY[tier] || "";
      if (quoteCta) {
        const sep = baseHref.indexOf("?") !== -1 ? "&" : "?";
        quoteCta.setAttribute("href", baseHref + sep + "notes=" + encodeURIComponent("Preferred Stay Tier: " + tier));
      }
    }

    tierBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectTier(btn.getAttribute("data-stay-tier") || "Boutique Heritage");
      });
    });
    selectTier("Boutique Heritage");
  }

  /* ----------------------------------------------------------
     8. GALLERY: CATEGORY FILTERS & ENHANCED LIGHTBOX
     ---------------------------------------------------------- */
  const bentoGrid = document.getElementById("bentoGallery");
  const bentoItems = Array.from(document.querySelectorAll(".bento-item"));
  const galleryFilterBtns = Array.from(document.querySelectorAll("[data-gallery-filter]"));
  let activeGalleryCat = "all";

  function getVisibleGalleryItems() {
    return bentoItems.filter(function (item) {
      return item.style.display !== "none" && item.getAttribute("data-admin-hidden") !== "true";
    });
  }

  if (bentoGrid && galleryFilterBtns.length) {
    galleryFilterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeGalleryCat = btn.getAttribute("data-gallery-filter") || "all";
        galleryFilterBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
        bentoGrid.classList.toggle("is-filtered", activeGalleryCat !== "all");
        bentoItems.forEach(function (item) {
          if (item.getAttribute("data-admin-hidden") === "true") {
            item.style.display = "none";
            return;
          }
          const cat = item.getAttribute("data-category") || "all";
          item.style.display = activeGalleryCat === "all" || cat === activeGalleryCat ? "" : "none";
        });
      });
    });
  }

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImage");
  const lbCap = document.getElementById("lightboxCaption");
  const lbClose = document.getElementById("lightboxClose");
  const lbPrev = document.getElementById("lightboxPrev");
  const lbNext = document.getElementById("lightboxNext");
  let currentIdx = 0;

  if (bentoItems.length && lightbox && lbImg && lbCap) {
    function openLightbox(idx) {
      const visible = getVisibleGalleryItems();
      if (!visible.length) return;
      currentIdx = ((idx % visible.length) + visible.length) % visible.length;
      const item = visible[currentIdx];
      const innerImg = item.querySelector("img");
      lbImg.src = item.getAttribute("data-src") || (innerImg ? innerImg.src : "");
      lbImg.alt = item.getAttribute("data-caption") || "";
      const frameNum = String(currentIdx + 1).padStart(2, "0") + " / " + String(visible.length).padStart(2, "0");
      lbCap.textContent = frameNum + " — " + (item.getAttribute("data-caption") || "");
      lightbox.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
      lightbox.classList.remove("open");
      document.body.style.overflow = "";
    }

    bentoItems.forEach(function (item) {
      item.addEventListener("click", function () {
        const visible = getVisibleGalleryItems();
        const idx = visible.indexOf(item);
        openLightbox(idx >= 0 ? idx : 0);
      });
    });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", function () { openLightbox(currentIdx - 1); });
    if (lbNext) lbNext.addEventListener("click", function () { openLightbox(currentIdx + 1); });
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") openLightbox(currentIdx - 1);
      else if (e.key === "ArrowRight") openLightbox(currentIdx + 1);
    });
  }

  /* ----------------------------------------------------------
     9. CONTACT: INQUIRY FORM PREFILL + COLOMBO DESK CLOCK
     ---------------------------------------------------------- */
  const colomboClockEl = document.getElementById("colomboDeskTime");
  if (colomboClockEl) {
    function updateColomboClock() {
      try {
        const now = new Date();
        colomboClockEl.textContent = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Colombo",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(now) + " IST";
      } catch (_err) {}
    }
    updateColomboClock();
    setInterval(updateColomboClock, 30000);
  }

  const inquiryForm = document.getElementById("inquiryForm");
  if (inquiryForm) {
    const params = new URLSearchParams(window.location.search);
    const preselectedJourney = params.get("journey");
    const prefilledNotes = params.get("notes");
    const journeySelect = document.getElementById("inquiryJourney");
    const messageEl = document.getElementById("inquiryMessage");

    if (preselectedJourney && journeySelect) {
      Array.from(journeySelect.options).forEach(function (opt) {
        if (opt.value.toLowerCase() === preselectedJourney.toLowerCase()) {
          journeySelect.value = opt.value;
        }
      });
    }
    if (prefilledNotes && messageEl && !messageEl.value) {
      messageEl.value = prefilledNotes;
    }

    inquiryForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const nameEl = document.getElementById("inquiryName");
      const emailEl = document.getElementById("inquiryEmail");
      const statusEl = document.getElementById("inquiryFormStatus");

      const name = String(nameEl.value || "").trim();
      const email = String(emailEl.value || "").trim();
      const message = String(messageEl.value || "").trim();
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      nameEl.closest(".form-group").classList.toggle("invalid", name.length < 2);
      emailEl.closest(".form-group").classList.toggle("invalid", !emailValid);
      messageEl.closest(".form-group").classList.toggle("invalid", message.length < 5);

      if (name.length < 2 || !emailValid || message.length < 5) {
        statusEl.className = "form-status error";
        statusEl.textContent = "Please provide your name, a valid email address, and a brief note about your trip.";
        return;
      }

      statusEl.className = "form-status success";
      statusEl.textContent =
        "Thank you, " + name + ". Your journey request has been prepared — for immediate assistance, you can also reach our team directly on WhatsApp or vireyaceylon@gmail.com.";
      inquiryForm.reset();
    });
  }

  /* ----------------------------------------------------------
     10. FAQ: SEARCH & CATEGORY FILTER
     ---------------------------------------------------------- */
  const faqSearchInput = document.getElementById("faqSearchInput");
  const faqFilterBtns = Array.from(document.querySelectorAll("[data-faq-filter]"));
  const faqItems = Array.from(document.querySelectorAll(".accordion[data-faq-category]"));
  const faqEmpty = document.getElementById("faqEmptyState");

  if (faqItems.length && (faqSearchInput || faqFilterBtns.length)) {
    let faqCat = "all";

    function filterFaq() {
      const q = faqSearchInput ? String(faqSearchInput.value || "").trim().toLowerCase() : "";
      let visibleCount = 0;

      faqItems.forEach(function (item) {
        const cat = item.getAttribute("data-faq-category") || "";
        const text = (item.textContent || "").toLowerCase();
        const catMatch = faqCat === "all" || cat === faqCat;
        const queryMatch = !q || text.indexOf(q) !== -1;
        const show = catMatch && queryMatch;
        item.style.display = show ? "" : "none";
        if (show) visibleCount += 1;
      });

      if (faqEmpty) {
        faqEmpty.style.display = visibleCount === 0 ? "" : "none";
      }
    }

    faqFilterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        faqCat = btn.getAttribute("data-faq-filter") || "all";
        faqFilterBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
        filterFaq();
      });
    });

    if (faqSearchInput) {
      faqSearchInput.addEventListener("input", filterFaq);
    }
  }

  /* ----------------------------------------------------------
     11. GUEST REVIEWS, FILTERS & STAR PICKER (ON /reviews)
     ---------------------------------------------------------- */
  const reviewsListEl = document.getElementById("reviewsList");
  const reviewForm = document.getElementById("reviewForm");
  if (reviewsListEl || reviewForm) {
    const STORAGE_KEY = "vireya_ceylon_reviews_v1";
    const STAR_PATH = "M12 2.6l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.4l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94z";
    const RATING_LABELS = {
      1: "1 / 5 — Needs Improvement",
      2: "2 / 5 — Fair",
      3: "3 / 5 — Good",
      4: "4 / 5 — Memorable",
      5: "5 / 5 — Extraordinary",
    };

    const defaultReviews = [
      {
        authorName: "Brandon Clarke",
        location: "London, UK",
        journey: "The Grand Sri Lanka",
        rating: 5,
        comment: "Our 15-day trip felt effortlessly paced from Sigiriya to Galle Fort. Our chauffeur-guide knew every quiet viewpoint and local tea estate along the way.",
        dateLabel: "Dec 2026",
      },
      {
        authorName: "Elena & Lukas Weber",
        location: "Zurich, Switzerland",
        journey: "Wildlife Adventure",
        rating: 5,
        comment: "Watching wild elephants gather by the tank in Minneriya and spotting a leopard in Yala at dawn were memories we will keep forever.",
        dateLabel: "Nov 2026",
      },
      {
        authorName: "Nadia Al-Mansoor",
        location: "Dubai, UAE",
        journey: "Tropical Island Escape",
        rating: 5,
        comment: "Every coastal hotel and the highland train connection ran smoothly. Having direct WhatsApp contact with the Colombo team gave us total peace of mind.",
        dateLabel: "Oct 2026",
      },
    ];

    let reviews = defaultReviews.slice();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) reviews = parsed;
      }
    } catch (_err) {}

    let minRatingFilter = 0;
    let journeyFilter = "all";

    function createStarsEl(rating) {
      const wrap = document.createElement("div");
      wrap.className = "review-stars";
      wrap.setAttribute("aria-label", rating + " out of 5 stars");
      for (let i = 1; i <= 5; i++) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        if (i > rating) svg.setAttribute("class", "is-dim");
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", STAR_PATH);
        svg.appendChild(p);
        wrap.appendChild(svg);
      }
      return wrap;
    }

    function renderReviews() {
      const scoreEl = document.getElementById("reviewsSummaryScore");
      if (!reviewsListEl) return;
      reviewsListEl.textContent = "";

      const avg = (
        reviews.reduce(function (s, r) { return s + r.rating; }, 0) / reviews.length
      ).toFixed(1);
      if (scoreEl) {
        scoreEl.textContent = "";
        const strong = document.createElement("strong");
        strong.className = "mono";
        strong.textContent = avg + " / 5.0";
        scoreEl.appendChild(strong);
        scoreEl.appendChild(document.createTextNode(" · " + reviews.length + " verified reflections"));
      }

      const filtered = reviews.filter(function (rev) {
        const ratingOk = rev.rating >= minRatingFilter;
        const journeyOk = journeyFilter === "all" || rev.journey === journeyFilter;
        return ratingOk && journeyOk;
      });

      if (!filtered.length) {
        const empty = document.createElement("div");
        empty.className = "faq-empty";
        empty.textContent = "No reviews match this filter yet.";
        reviewsListEl.appendChild(empty);
        return;
      }

      filtered.forEach(function (rev) {
        const card = document.createElement("article");
        card.className = "review-card";

        const head = document.createElement("div");
        head.className = "review-card-head";

        const meta = document.createElement("div");
        meta.className = "review-meta";
        const author = document.createElement("span");
        author.className = "review-author";
        author.textContent = rev.authorName;
        meta.appendChild(author);

        if (rev.location) {
          const sep1 = document.createElement("span");
          sep1.textContent = "·";
          meta.appendChild(sep1);
          const loc = document.createElement("span");
          loc.textContent = rev.location;
          meta.appendChild(loc);
        }
        if (rev.dateLabel) {
          const sep2 = document.createElement("span");
          sep2.textContent = "·";
          meta.appendChild(sep2);
          const dt = document.createElement("span");
          dt.textContent = rev.dateLabel;
          meta.appendChild(dt);
        }

        head.appendChild(meta);
        head.appendChild(createStarsEl(rev.rating));
        card.appendChild(head);

        const body = document.createElement("p");
        body.className = "review-comment";
        body.textContent = rev.comment;
        card.appendChild(body);

        if (rev.journey) {
          const journey = document.createElement("div");
          journey.className = "review-journey-note";
          journey.textContent = "Journey · " + rev.journey;
          card.appendChild(journey);
        }

        reviewsListEl.appendChild(card);
      });
    }
    renderReviews();

    const ratingFilterBtns = Array.from(document.querySelectorAll("[data-review-rating-filter]"));
    ratingFilterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        minRatingFilter = Number(btn.getAttribute("data-review-rating-filter") || "0");
        ratingFilterBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
        renderReviews();
      });
    });

    const journeyFilterSelect = document.getElementById("reviewJourneyFilter");
    if (journeyFilterSelect) {
      journeyFilterSelect.addEventListener("change", function () {
        journeyFilter = journeyFilterSelect.value || "all";
        renderReviews();
      });
    }

    const starPicker = document.getElementById("reviewStarPicker");
    const ratingInput = document.getElementById("reviewRating");
    const ratingLabel = document.getElementById("reviewStarLabel");

    function updateStars(val) {
      if (ratingInput) ratingInput.value = String(val);
      if (ratingLabel) ratingLabel.textContent = RATING_LABELS[val] || "";
      if (starPicker) {
        starPicker.querySelectorAll(".star-btn").forEach(function (b) {
          const score = Number(b.getAttribute("data-rating") || "0");
          b.classList.toggle("is-active", score <= val);
          b.setAttribute("aria-checked", score === val ? "true" : "false");
        });
      }
    }

    if (starPicker) {
      starPicker.querySelectorAll(".star-btn").forEach(function (b) {
        b.addEventListener("click", function () {
          updateStars(Number(b.getAttribute("data-rating") || "5"));
        });
      });
    }

    if (reviewForm) {
      reviewForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const authorEl = document.getElementById("reviewAuthorName");
        const locationEl = document.getElementById("reviewLocation");
        const journeyEl = document.getElementById("reviewJourney");
        const commentEl = document.getElementById("reviewComment");
        const statusEl = document.getElementById("reviewFormStatus");

        const authorName = String(authorEl.value || "").trim().slice(0, 80);
        const location = String(locationEl.value || "").trim().slice(0, 80);
        const journey = String(journeyEl.value || "").trim().slice(0, 100);
        const comment = String(commentEl.value || "").trim().slice(0, 1000);
        const rating = Math.max(1, Math.min(5, Number(ratingInput.value || 5)));

        authorEl.closest(".form-group").classList.toggle("invalid", authorName.length < 2);
        commentEl.closest(".form-group").classList.toggle("invalid", comment.length < 5);

        if (authorName.length < 2 || comment.length < 5) {
          statusEl.className = "form-status error";
          statusEl.textContent = "Please enter your name (at least 2 characters) and a review (at least 5 characters).";
          return;
        }

        reviews.unshift({
          authorName: authorName,
          location: location,
          journey: journey,
          rating: rating,
          comment: comment,
          dateLabel: "Just now",
        });
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
        } catch (_err) {}
        renderReviews();
        reviewForm.reset();
        updateStars(5);
        statusEl.className = "form-status success";
        statusEl.textContent = "Thank you — your review now appears on the left.";
      });
    }
  }
})();
