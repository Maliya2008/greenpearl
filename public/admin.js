import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDocFromServer,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  limit,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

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

const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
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

let firebaseApp = null;
let auth = null;
let db = null;
let googleProvider = null;

function handleFirestoreError(error, operationType, path) {
  const user = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid || null,
      email: user?.email || null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId || null,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

const state = {
  schema: { pages: [] },
  manifest: { images: {}, gallery: {} },
  media: [],
  storage: { r2Configured: false, mode: "checking", missingEnvVars: [] },
  activeView: "home",
  search: "",
  statusFilter: "all",
  editingSlot: null,
  pendingUploadSlotKey: null,
  confirmDeleteSlotKey: null,
  confirmDeleteMediaName: null,
  currentUser: null,
};

const authGateEl = document.getElementById("authGate");
const authGateTitleEl = document.getElementById("authGateTitle");
const authGateSubtitleEl = document.getElementById("authGateSubtitle");
const authSetupBoxEl = document.getElementById("authSetupBox");
const authErrorBoxEl = document.getElementById("authErrorBox");
const authButtonsWrapEl = document.getElementById("authButtonsWrap");
const authSwitchWrapEl = document.getElementById("authSwitchWrap");
const googleSignInBtn = document.getElementById("googleSignInBtn");
const emailSignInForm = document.getElementById("emailSignInForm");
const authEmailInput = document.getElementById("authEmailInput");
const authPasswordInput = document.getElementById("authPasswordInput");
const switchAccountBtn = document.getElementById("switchAccountBtn");

const adminLayoutEl = document.getElementById("adminLayout");
const adminUserMenuEl = document.getElementById("adminUserMenu");
const adminUserEmailEl = document.getElementById("adminUserEmail");
const adminSignOutBtn = document.getElementById("adminSignOutBtn");
const storageModeBadgeEl = document.getElementById("storageModeBadge");

const overviewNavEl = document.getElementById("overviewNav");
const pagesNavEl = document.getElementById("pagesNav");
const sidebarStatsEl = document.getElementById("sidebarStats");
const adminMainEl = document.getElementById("adminMain");
const adminSearchEl = document.getElementById("adminSearch");
const quickUploadInput = document.getElementById("quickUploadInput");
const toastStackEl = document.getElementById("toastStack");

const drawerBackdrop = document.getElementById("editDrawerBackdrop");
const drawerTitle = document.getElementById("drawerTitle");
const drawerSlotKey = document.getElementById("drawerSlotKey");
const drawerPreviewImg = document.getElementById("drawerPreviewImg");
const drawerDropZone = document.getElementById("drawerDropZone");
const drawerFileInput = document.getElementById("drawerFileInput");
const drawerUploadBtn = document.getElementById("drawerUploadBtn");
const drawerUrlInput = document.getElementById("drawerUrlInput");
const drawerLibraryPickerGroup = document.getElementById("drawerLibraryPickerGroup");
const drawerLibraryGrid = document.getElementById("drawerLibraryGrid");
const drawerAltInput = document.getElementById("drawerAltInput");
const drawerCaptionGroup = document.getElementById("drawerCaptionGroup");
const drawerCaptionInput = document.getElementById("drawerCaptionInput");
const drawerPositionSelect = document.getElementById("drawerPositionSelect");
const drawerSceneSelect = document.getElementById("drawerSceneSelect");
const drawerHiddenRow = document.getElementById("drawerHiddenRow");
const drawerHiddenCheckbox = document.getElementById("drawerHiddenCheckbox");
const drawerDeleteBtn = document.getElementById("drawerDeleteBtn");
const drawerCancelBtn = document.getElementById("drawerCancelBtn");
const drawerCloseBtn = document.getElementById("drawerCloseBtn");
const drawerSaveBtn = document.getElementById("drawerSaveBtn");

function showToast(message, type) {
  const toast = document.createElement("div");
  toast.className = "toast" + (type ? " is-" + type : "");
  toast.textContent = message;
  toastStackEl.appendChild(toast);
  setTimeout(() => toast.remove(), 3600);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function updateStorageBadge() {
  if (!storageModeBadgeEl) return;
  if (state.storage?.r2Configured) {
    storageModeBadgeEl.textContent = "Cloudflare R2 Active";
    storageModeBadgeEl.classList.add("is-r2");
    storageModeBadgeEl.title = "Bucket: " + (state.storage.bucketName || "R2");
  } else {
    storageModeBadgeEl.textContent = "R2 Fallback (Local)";
    storageModeBadgeEl.classList.remove("is-r2");
    storageModeBadgeEl.title = "Add R2 secrets to enable Cloudflare R2 storage";
  }
}

async function authFetch(url, options = {}) {
  const user = auth?.currentUser;
  if (!user) {
    throw new Error("Please sign in to perform admin actions.");
  }
  const token = await user.getIdToken();
  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  return fetch(url, { ...options, headers });
}

function getSlotEntry(slotKey) {
  return (state.manifest && state.manifest.images && state.manifest.images[slotKey]) || null;
}

function isSlotCustomized(slot) {
  const entry = getSlotEntry(slot.key);
  if (!entry) return false;
  return Boolean(
    entry.url ||
      entry.alt ||
      entry.caption ||
      entry.hidden ||
      (entry.scene && entry.scene !== slot.defaultScene) ||
      (entry.objectPosition && entry.objectPosition !== slot.defaultObjectPosition)
  );
}

function resolveSlotPreview(slot) {
  const entry = getSlotEntry(slot.key);
  const scene = (entry && entry.scene) || slot.defaultScene || "misty-highlands";
  const src = entry && entry.url ? entry.url : buildSceneDataUri(scene);
  const objectPosition =
    (entry && entry.objectPosition) || slot.defaultObjectPosition || "center center";
  const alt = (entry && entry.alt) || slot.defaultAlt || slot.label;
  return { src, objectPosition, alt, entry };
}

function getAllSlotsFlat() {
  const out = [];
  state.schema.pages.forEach((page) => {
    page.sections.forEach((section) => {
      section.slots.forEach((slot) => {
        out.push({ page, section, slot });
      });
    });
  });
  return out;
}

function buildFirestoreSlotPayload(slotKey, entry) {
  const user = auth?.currentUser;
  if (!user) return null;
  const payload = {
    slotKey,
    updatedByUid: user.uid,
    updatedAt: serverTimestamp(),
  };
  if (typeof entry.url === "string" && entry.url.trim()) payload.url = entry.url.trim().slice(0, 1000);
  if (typeof entry.r2Key === "string" && entry.r2Key.trim()) payload.r2Key = entry.r2Key.trim().slice(0, 256);
  if (entry.sourceType === "r2" || entry.sourceType === "upload" || entry.sourceType === "url") {
    payload.sourceType = entry.sourceType;
  }
  if (typeof entry.alt === "string" && entry.alt.trim()) payload.alt = entry.alt.trim().slice(0, 200);
  if (typeof entry.caption === "string" && entry.caption.trim()) payload.caption = entry.caption.trim().slice(0, 120);
  if (typeof entry.scene === "string" && entry.scene.trim()) payload.scene = entry.scene.trim().slice(0, 40);
  if (typeof entry.objectPosition === "string" && entry.objectPosition.trim()) {
    payload.objectPosition = entry.objectPosition.trim().slice(0, 40);
  }
  if (typeof entry.hidden === "boolean") payload.hidden = entry.hidden;
  return payload;
}

async function syncSlotToFirestore(slotKey, entry) {
  if (!db || !auth?.currentUser) return;
  const path = `site_media/${slotKey}`;
  try {
    if (!entry) {
      await deleteDoc(doc(db, "site_media", slotKey));
      return;
    }
    const payload = buildFirestoreSlotPayload(slotKey, entry);
    if (!payload) return;
    await setDoc(doc(db, "site_media", slotKey), payload);
  } catch (error) {
    handleFirestoreError(error, entry ? OperationType.WRITE : OperationType.DELETE, path);
  }
}

async function loadState() {
  const res = await authFetch("/api/admin/state");
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || "Failed to load media studio state.");
    err.status = res.status;
    throw err;
  }

  state.schema = data.schema || { pages: [] };
  state.manifest = data.manifest || { images: {}, gallery: {} };
  state.media = data.media || [];
  state.storage = {
    ...(state.storage || {}),
    ...(data.storage || {}),
  };

  if (db) {
    try {
      const q = query(collection(db, "site_media"), limit(100));
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (d && docSnap.id) {
          const existingEntry = state.manifest.images[docSnap.id] || {};
          state.manifest.images[docSnap.id] = {
            ...existingEntry,
            ...d,
            updatedAt:
              d.updatedAt && typeof d.updatedAt.toDate === "function"
                ? d.updatedAt.toDate().toISOString()
                : existingEntry.updatedAt || null,
          };
        }
      });
    } catch (error) {
      console.warn("Firestore site_media read warning:", error?.message || error);
    }
  }

  updateStorageBadge();
  render();
}

async function uploadFile(file, slotKey) {
  const fd = new FormData();
  fd.append("file", file);
  if (slotKey) fd.append("slotKey", slotKey);

  const res = await authFetch("/api/admin/upload", {
    method: "POST",
    body: fd,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Upload failed.");
  }
  state.manifest = data.manifest;
  state.media = data.media;
  if (data.storage) {
    state.storage = { ...state.storage, ...data.storage };
    updateStorageBadge();
  }

  if (slotKey) {
    await syncSlotToFirestore(slotKey, state.manifest.images[slotKey] || null);
  }
  return data;
}

async function saveSlot(key, payload) {
  const res = await authFetch("/api/admin/slots/" + encodeURIComponent(key), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not save slot.");
  }
  state.manifest = data.manifest;
  state.media = data.media;
  if (data.storage) {
    state.storage = { ...state.storage, ...data.storage };
    updateStorageBadge();
  }
  await syncSlotToFirestore(key, data.entry || null);
  return data;
}

async function deleteSlotOverride(key) {
  const res = await authFetch("/api/admin/slots/" + encodeURIComponent(key), {
    method: "DELETE",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not reset slot.");
  }
  state.manifest = data.manifest;
  state.media = data.media;
  await syncSlotToFirestore(key, null);
  return data;
}

async function deleteMediaFile(filename) {
  const res = await authFetch("/api/admin/media/" + encodeURIComponent(filename), {
    method: "DELETE",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not delete media file.");
  }
  state.manifest = data.manifest;
  state.media = data.media;

  if (Array.isArray(data.unlinkedSlots)) {
    for (const slotKey of data.unlinkedSlots) {
      await syncSlotToFirestore(slotKey, state.manifest.images[slotKey] || null);
    }
  }
  return data;
}

/* ----------------------------------------------------------
   RENDERING
   ---------------------------------------------------------- */
function renderSidebar() {
  overviewNavEl.textContent = "";
  pagesNavEl.textContent = "";

  const flat = getAllSlotsFlat();
  const totalCustomized = flat.filter((item) => isSlotCustomized(item.slot)).length;

  const allBtn = el("button", "sidebar-item" + (state.activeView === "all" ? " active" : ""));
  allBtn.type = "button";
  const allText = el("div", "sidebar-item-text");
  allText.appendChild(el("span", "sidebar-item-title", "All Pages & Sections"));
  allText.appendChild(el("span", "sidebar-item-sub", state.schema.pages.length + " pages · full overview"));
  allBtn.appendChild(allText);
  allBtn.appendChild(el("span", "sidebar-badge", totalCustomized + "/" + flat.length));
  allBtn.addEventListener("click", () => {
    state.activeView = "all";
    render();
  });
  overviewNavEl.appendChild(allBtn);

  const libBtn = el("button", "sidebar-item" + (state.activeView === "library" ? " active" : ""));
  libBtn.type = "button";
  const libText = el("div", "sidebar-item-text");
  libText.appendChild(el("span", "sidebar-item-title", "R2 Media Library"));
  libText.appendChild(el("span", "sidebar-item-sub", "Upload & manage bucket files"));
  libBtn.appendChild(libText);
  libBtn.appendChild(el("span", "sidebar-badge", String(state.media.length)));
  libBtn.addEventListener("click", () => {
    state.activeView = "library";
    render();
  });
  overviewNavEl.appendChild(libBtn);

  state.schema.pages.forEach((page) => {
    let pageSlots = 0;
    let pageCustom = 0;
    page.sections.forEach((sec) => {
      sec.slots.forEach((slot) => {
        pageSlots++;
        if (isSlotCustomized(slot)) pageCustom++;
      });
    });

    const btn = el("button", "sidebar-item" + (state.activeView === page.id ? " active" : ""));
    btn.type = "button";
    const textWrap = el("div", "sidebar-item-text");
    textWrap.appendChild(el("span", "sidebar-item-title", page.title));
    textWrap.appendChild(el("span", "sidebar-item-sub", page.path));
    btn.appendChild(textWrap);
    btn.appendChild(el("span", "sidebar-badge", pageCustom + "/" + pageSlots));
    btn.addEventListener("click", () => {
      state.activeView = page.id;
      render();
    });
    pagesNavEl.appendChild(btn);
  });

  sidebarStatsEl.textContent = "";
  sidebarStatsEl.appendChild(el("strong", "", totalCustomized + " of " + flat.length + " slots customized"));
  sidebarStatsEl.appendChild(
    el(
      "span",
      "",
      state.media.length +
        " image file(s) in " +
        (state.storage?.r2Configured ? "Cloudflare R2." : "local fallback storage.")
    )
  );
}

function matchesFilters(page, section, slot) {
  const customized = isSlotCustomized(slot);
  if (state.statusFilter === "custom" && !customized) return false;
  if (state.statusFilter === "default" && customized) return false;

  const q = state.search.trim().toLowerCase();
  if (!q) return true;
  const entry = getSlotEntry(slot.key);
  const haystack = [
    page.title,
    page.path,
    section.title,
    slot.label,
    slot.key,
    (entry && entry.caption) || slot.defaultCaption || "",
    (entry && entry.alt) || slot.defaultAlt || "",
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

function createSlotCard(slot) {
  const { src, objectPosition, alt, entry } = resolveSlotPreview(slot);
  const customized = isSlotCustomized(slot);
  const isHidden = Boolean(entry && entry.hidden);

  const card = el("article", "slot-card");

  const thumb = el("div", "slot-thumb");
  const img = document.createElement("img");
  img.src = src;
  img.alt = alt;
  img.style.objectPosition = objectPosition;
  thumb.appendChild(img);

  const badgeLabel = isHidden
    ? "Hidden"
    : entry && entry.url
    ? entry.sourceType === "url"
      ? "External URL"
      : entry.sourceType === "r2"
      ? "Cloudflare R2"
      : "Custom Upload"
    : customized
    ? "Customized"
    : "Default Scenic";

  const statusBadge = el(
    "span",
    "slot-status " + (isHidden ? "is-hidden" : customized ? "is-custom" : "is-default"),
    badgeLabel
  );
  thumb.appendChild(statusBadge);
  thumb.appendChild(el("span", "slot-dimensions", slot.dimensions));
  thumb.appendChild(el("div", "slot-drop-hint", "Drop image here to upload to R2"));

  ["dragenter", "dragover"].forEach((evName) => {
    card.addEventListener(evName, (e) => {
      e.preventDefault();
      card.classList.add("is-dragover");
    });
  });
  ["dragleave", "drop"].forEach((evName) => {
    card.addEventListener(evName, (e) => {
      e.preventDefault();
      card.classList.remove("is-dragover");
    });
  });
  card.addEventListener("drop", async (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    try {
      await uploadFile(file, slot.key);
      showToast("Uploaded & published to " + slot.label, "success");
      render();
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  card.appendChild(thumb);

  const body = el("div", "slot-body");
  body.appendChild(el("div", "slot-title", slot.label));
  body.appendChild(el("div", "slot-key-tag", slot.key));
  const captionOrAlt = (entry && entry.caption) || slot.defaultCaption || alt;
  body.appendChild(el("div", "slot-meta", captionOrAlt));

  const actions = el("div", "slot-actions");

  const uploadBtn = el("button", "btn btn-primary btn-sm", "Upload");
  uploadBtn.type = "button";
  uploadBtn.addEventListener("click", () => {
    state.pendingUploadSlotKey = slot.key;
    quickUploadInput.value = "";
    quickUploadInput.click();
  });

  const editBtn = el("button", "btn btn-secondary btn-sm", "Edit");
  editBtn.type = "button";
  editBtn.addEventListener("click", () => openDrawer(slot));

  actions.appendChild(uploadBtn);
  actions.appendChild(editBtn);

  if (customized) {
    const delBtn = el("button", "btn btn-danger btn-sm", "Delete");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => {
      state.confirmDeleteSlotKey = slot.key;
      render();
    });
    actions.appendChild(delBtn);
  }

  body.appendChild(actions);

  if (state.confirmDeleteSlotKey === slot.key) {
    const confirmBar = el("div", "slot-confirm-bar");
    confirmBar.appendChild(el("span", "", "Reset to default?"));
    const btnRow = el("div", "");
    btnRow.style.display = "flex";
    btnRow.style.gap = "6px";

    const yesBtn = el("button", "btn btn-danger-solid btn-sm", "Reset");
    yesBtn.type = "button";
    yesBtn.addEventListener("click", async () => {
      try {
        await deleteSlotOverride(slot.key);
        state.confirmDeleteSlotKey = null;
        showToast("Removed custom image from " + slot.label, "success");
        render();
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    const noBtn = el("button", "btn btn-secondary btn-sm", "Cancel");
    noBtn.type = "button";
    noBtn.addEventListener("click", () => {
      state.confirmDeleteSlotKey = null;
      render();
    });

    btnRow.appendChild(yesBtn);
    btnRow.appendChild(noBtn);
    confirmBar.appendChild(btnRow);
    body.appendChild(confirmBar);
  }

  card.appendChild(body);
  return card;
}

function renderR2NoticeIfNeeded() {
  if (state.storage?.r2Configured) return null;
  const banner = el("div", "storage-banner");
  const strong = el("strong", "", "Cloudflare R2 credentials not detected yet. ");
  banner.appendChild(strong);
  banner.appendChild(
    document.createTextNode(
      "Using local fallback preview. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME (and optional R2_PUBLIC_URL) in Secrets to store & serve images from Cloudflare R2."
    )
  );
  return banner;
}

function renderPageBlock(page, includeBanner) {
  const matchedSections = [];
  page.sections.forEach((sec) => {
    const slots = sec.slots.filter((slot) => matchesFilters(page, sec, slot));
    if (slots.length) matchedSections.push({ section: sec, slots });
  });

  if (!matchedSections.length) return null;

  const block = el("div", "page-block");

  if (includeBanner) {
    const banner = el("div", "page-block-banner");
    const titleGroup = el("div", "");
    const h2 = el("h2", "", page.title);
    h2.style.display = "inline";
    titleGroup.appendChild(h2);
    titleGroup.appendChild(el("span", "", page.path));
    banner.appendChild(titleGroup);

    const liveLink = el("a", "btn btn-secondary btn-sm", "Open Page ↗");
    liveLink.href = page.path;
    liveLink.target = "_blank";
    liveLink.rel = "noopener noreferrer";
    banner.appendChild(liveLink);
    block.appendChild(banner);
  }

  matchedSections.forEach((entry) => {
    const secEl = el("section", "section-block");
    const head = el("div", "section-header");
    head.appendChild(el("h3", "", entry.section.title));
    head.appendChild(el("p", "", entry.section.description));
    secEl.appendChild(head);

    const grid = el("div", "slots-grid");
    entry.slots.forEach((slot) => grid.appendChild(createSlotCard(slot)));
    secEl.appendChild(grid);
    block.appendChild(secEl);
  });

  return block;
}

function renderMediaLibrary() {
  adminMainEl.textContent = "";

  const r2Notice = renderR2NoticeIfNeeded();
  if (r2Notice) adminMainEl.appendChild(r2Notice);

  const header = el("div", "workspace-header");
  const hLeft = el("div", "");
  hLeft.appendChild(
    el(
      "div",
      "workspace-route-pill",
      state.storage?.r2Configured ? "Cloudflare R2 Bucket · /r2/media/*" : "Media Library · /r2/media/*"
    )
  );
  hLeft.appendChild(el("h1", "", "Cloudflare R2 Media Library"));
  hLeft.appendChild(
    el("p", "", "Upload photos to Cloudflare R2, assign them to any site slot, or permanently delete unused bucket objects.")
  );
  header.appendChild(hLeft);
  adminMainEl.appendChild(header);

  const dropZone = el("div", "library-upload-zone");
  dropZone.appendChild(el("h3", "", "Upload Images to Cloudflare R2"));
  dropZone.appendChild(el("p", "", "Drag & drop one or multiple images here (JPG, PNG, WEBP, GIF, AVIF up to 10 MB each)."));

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.multiple = true;
  fileInput.accept = "image/jpeg,image/png,image/webp,image/gif,image/avif";
  fileInput.hidden = true;

  const browseBtn = el("button", "btn btn-primary", "Choose Image Files");
  browseBtn.type = "button";
  browseBtn.addEventListener("click", () => fileInput.click());

  async function handleBulkFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    let uploadedCount = 0;
    for (const file of files) {
      try {
        await uploadFile(file, "");
        uploadedCount++;
      } catch (err) {
        showToast(file.name + ": " + err.message, "error");
      }
    }
    if (uploadedCount > 0) {
      showToast("Uploaded " + uploadedCount + " image(s).", "success");
      render();
    }
  }

  fileInput.addEventListener("change", () => {
    handleBulkFiles(fileInput.files);
    fileInput.value = "";
  });

  ["dragenter", "dragover"].forEach((evName) => {
    dropZone.addEventListener(evName, (e) => {
      e.preventDefault();
      dropZone.classList.add("is-dragover");
    });
  });
  ["dragleave", "drop"].forEach((evName) => {
    dropZone.addEventListener(evName, (e) => {
      e.preventDefault();
      dropZone.classList.remove("is-dragover");
    });
  });
  dropZone.addEventListener("drop", (e) => {
    handleBulkFiles(e.dataTransfer && e.dataTransfer.files);
  });

  dropZone.appendChild(fileInput);
  dropZone.appendChild(browseBtn);
  adminMainEl.appendChild(dropZone);

  if (!state.media.length) {
    adminMainEl.appendChild(
      el("div", "empty-state", "No uploaded image files yet. Upload files above or drop an image directly onto any page slot.")
    );
    return;
  }

  const allSlots = getAllSlotsFlat();
  const grid = el("div", "media-grid");

  state.media.forEach((item) => {
    const card = el("article", "media-card");
    const thumb = el("div", "media-thumb");
    const img = document.createElement("img");
    img.src = item.url;
    img.alt = item.filename;
    thumb.appendChild(img);
    card.appendChild(thumb);

    const body = el("div", "media-body");
    body.appendChild(el("div", "media-name", item.filename));
    const usageText = item.usedInSlots.length
      ? "Used in: " + item.usedInSlots.join(", ")
      : "Not assigned to any slot";
    body.appendChild(el("div", "media-info", formatBytes(item.size) + " · " + usageText));

    const assignRow = el("div", "media-assign-row");
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Assign " + item.filename + " to slot");
    const placeholderOpt = document.createElement("option");
    placeholderOpt.value = "";
    placeholderOpt.textContent = "Assign to slot...";
    select.appendChild(placeholderOpt);

    allSlots.forEach((entry) => {
      const opt = document.createElement("option");
      opt.value = entry.slot.key;
      opt.textContent = entry.page.title + " → " + entry.slot.label;
      select.appendChild(opt);
    });

    const assignBtn = el("button", "btn btn-secondary btn-sm", "Set");
    assignBtn.type = "button";
    assignBtn.addEventListener("click", async () => {
      if (!select.value) return;
      try {
        await saveSlot(select.value, { url: item.url, r2Key: item.key });
        showToast("Assigned " + item.filename + " to " + select.value, "success");
        render();
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    assignRow.appendChild(select);
    assignRow.appendChild(assignBtn);
    body.appendChild(assignRow);

    const actions = el("div", "slot-actions");
    const delBtn = el("button", "btn btn-danger btn-sm", "Delete From R2");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => {
      state.confirmDeleteMediaName = item.filename;
      render();
    });
    actions.appendChild(delBtn);
    body.appendChild(actions);

    if (state.confirmDeleteMediaName === item.filename) {
      const confirmBar = el("div", "slot-confirm-bar");
      confirmBar.appendChild(el("span", "", "Delete permanently?"));
      const btnRow = el("div", "");
      btnRow.style.display = "flex";
      btnRow.style.gap = "6px";

      const yesBtn = el("button", "btn btn-danger-solid btn-sm", "Delete");
      yesBtn.type = "button";
      yesBtn.addEventListener("click", async () => {
        try {
          await deleteMediaFile(item.filename);
          state.confirmDeleteMediaName = null;
          showToast("Deleted " + item.filename, "success");
          render();
        } catch (err) {
          showToast(err.message, "error");
        }
      });

      const noBtn = el("button", "btn btn-secondary btn-sm", "Cancel");
      noBtn.type = "button";
      noBtn.addEventListener("click", () => {
        state.confirmDeleteMediaName = null;
        render();
      });

      btnRow.appendChild(yesBtn);
      btnRow.appendChild(noBtn);
      confirmBar.appendChild(btnRow);
      body.appendChild(confirmBar);
    }

    card.appendChild(body);
    grid.appendChild(card);
  });

  adminMainEl.appendChild(grid);
}

function render() {
  renderSidebar();

  if (state.activeView === "library") {
    renderMediaLibrary();
    return;
  }

  adminMainEl.textContent = "";

  const r2Notice = renderR2NoticeIfNeeded();
  if (r2Notice) adminMainEl.appendChild(r2Notice);

  if (state.activeView === "all") {
    const header = el("div", "workspace-header");
    const left = el("div", "");
    left.appendChild(el("div", "workspace-route-pill", "All Pages & Sections"));
    left.appendChild(el("h1", "", "Complete Site Image Map"));
    left.appendChild(
      el("p", "", "Upload to Cloudflare R2, replace, edit metadata, or reset images across every page and section.")
    );
    header.appendChild(left);
    adminMainEl.appendChild(header);

    let anyRendered = false;
    state.schema.pages.forEach((page) => {
      const block = renderPageBlock(page, true);
      if (block) {
        adminMainEl.appendChild(block);
        anyRendered = true;
      }
    });

    if (!anyRendered) {
      adminMainEl.appendChild(el("div", "empty-state", "No image slots match your current search or filter."));
    }
    return;
  }

  const page =
    state.schema.pages.find((p) => p.id === state.activeView) || state.schema.pages[0];

  if (!page) {
    adminMainEl.appendChild(el("div", "empty-state", "No pages configured."));
    return;
  }

  const header = el("div", "workspace-header");
  const left = el("div", "");
  left.appendChild(el("div", "workspace-route-pill", page.path));
  left.appendChild(el("h1", "", page.title + " — Images"));
  left.appendChild(el("p", "", page.description));
  header.appendChild(left);

  const actions = el("div", "workspace-actions");
  const openLiveBtn = el("a", "btn btn-primary", "View " + page.title + " Live ↗");
  openLiveBtn.href = page.path;
  openLiveBtn.target = "_blank";
  openLiveBtn.rel = "noopener noreferrer";
  actions.appendChild(openLiveBtn);
  header.appendChild(actions);

  adminMainEl.appendChild(header);

  const block = renderPageBlock(page, false);
  if (block) {
    adminMainEl.appendChild(block);
  } else {
    adminMainEl.appendChild(
      el("div", "empty-state", "No image slots on this page match your current search or filter.")
    );
  }
}

/* ----------------------------------------------------------
   EDIT DRAWER
   ---------------------------------------------------------- */
function updateDrawerPreview() {
  if (!state.editingSlot) return;
  const urlVal = drawerUrlInput.value.trim();
  const sceneVal = drawerSceneSelect.value || state.editingSlot.defaultScene;
  drawerPreviewImg.src = urlVal || buildSceneDataUri(sceneVal);
  drawerPreviewImg.style.objectPosition = drawerPositionSelect.value || "center center";
}

function renderDrawerLibraryPicker() {
  drawerLibraryGrid.textContent = "";
  if (!state.media.length) {
    drawerLibraryPickerGroup.style.display = "none";
    return;
  }
  drawerLibraryPickerGroup.style.display = "";
  const currentUrl = drawerUrlInput.value.trim();

  state.media.forEach((item) => {
    const btn = el("button", "library-pick-btn" + (currentUrl === item.url ? " selected" : ""));
    btn.type = "button";
    btn.title = item.filename;
    const img = document.createElement("img");
    img.src = item.url;
    img.alt = item.filename;
    btn.appendChild(img);
    btn.addEventListener("click", () => {
      drawerUrlInput.value = item.url;
      drawerUrlInput.dataset.r2Key = item.key || "";
      updateDrawerPreview();
      renderDrawerLibraryPicker();
    });
    drawerLibraryGrid.appendChild(btn);
  });
}

function openDrawer(slot) {
  state.editingSlot = slot;
  const entry = getSlotEntry(slot.key) || {};

  drawerTitle.textContent = slot.label;
  drawerSlotKey.textContent = slot.key + " · " + slot.dimensions;
  drawerUrlInput.value = entry.url || "";
  drawerUrlInput.dataset.r2Key = entry.r2Key || "";
  drawerAltInput.value = entry.alt || slot.defaultAlt || "";
  drawerCaptionInput.value = entry.caption || slot.defaultCaption || "";
  drawerPositionSelect.value = entry.objectPosition || slot.defaultObjectPosition || "center center";
  drawerSceneSelect.value = entry.scene || slot.defaultScene || "misty-highlands";
  drawerHiddenCheckbox.checked = Boolean(entry.hidden);

  drawerCaptionGroup.style.display = slot.isGallery ? "" : "none";
  drawerHiddenRow.style.display = slot.isGallery ? "" : "none";

  updateDrawerPreview();
  renderDrawerLibraryPicker();
  drawerBackdrop.classList.add("open");
  drawerBackdrop.setAttribute("aria-hidden", "false");
}

function closeDrawer() {
  state.editingSlot = null;
  drawerBackdrop.classList.remove("open");
  drawerBackdrop.setAttribute("aria-hidden", "true");
}

drawerCloseBtn.addEventListener("click", closeDrawer);
drawerCancelBtn.addEventListener("click", closeDrawer);
drawerBackdrop.addEventListener("click", (e) => {
  if (e.target === drawerBackdrop) closeDrawer();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && drawerBackdrop.classList.contains("open")) {
    closeDrawer();
  }
});

drawerUrlInput.addEventListener("input", () => {
  drawerUrlInput.dataset.r2Key = "";
  updateDrawerPreview();
  renderDrawerLibraryPicker();
});
drawerPositionSelect.addEventListener("change", updateDrawerPreview);
drawerSceneSelect.addEventListener("change", updateDrawerPreview);

drawerUploadBtn.addEventListener("click", () => {
  drawerFileInput.value = "";
  drawerFileInput.click();
});

async function handleDrawerUpload(file) {
  if (!file || !state.editingSlot) return;
  try {
    const result = await uploadFile(file, state.editingSlot.key);
    drawerUrlInput.value = result.file.url;
    drawerUrlInput.dataset.r2Key = result.file.key || "";
    updateDrawerPreview();
    renderDrawerLibraryPicker();
    render();
    showToast("Uploaded new image to " + state.editingSlot.label, "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

drawerFileInput.addEventListener("change", () => {
  const file = drawerFileInput.files && drawerFileInput.files[0];
  if (file) handleDrawerUpload(file);
});

["dragenter", "dragover"].forEach((evName) => {
  drawerDropZone.addEventListener(evName, (e) => {
    e.preventDefault();
    drawerDropZone.classList.add("is-dragover");
  });
});
["dragleave", "drop"].forEach((evName) => {
  drawerDropZone.addEventListener(evName, (e) => {
    e.preventDefault();
    drawerDropZone.classList.remove("is-dragover");
  });
});
drawerDropZone.addEventListener("drop", (e) => {
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) handleDrawerUpload(file);
});

drawerSaveBtn.addEventListener("click", async () => {
  if (!state.editingSlot) return;
  const slot = state.editingSlot;
  const payload = {
    url: drawerUrlInput.value.trim(),
    r2Key: drawerUrlInput.dataset.r2Key || "",
    alt: drawerAltInput.value.trim(),
    objectPosition: drawerPositionSelect.value,
    scene: drawerSceneSelect.value,
  };
  if (slot.isGallery) {
    payload.caption = drawerCaptionInput.value.trim();
    payload.hidden = drawerHiddenCheckbox.checked;
  }

  try {
    await saveSlot(slot.key, payload);
    showToast("Saved changes for " + slot.label, "success");
    closeDrawer();
    render();
  } catch (err) {
    showToast(err.message, "error");
  }
});

drawerDeleteBtn.addEventListener("click", async () => {
  if (!state.editingSlot) return;
  const slot = state.editingSlot;
  try {
    await deleteSlotOverride(slot.key);
    showToast("Reset " + slot.label + " to default scenic artwork", "success");
    closeDrawer();
    render();
  } catch (err) {
    showToast(err.message, "error");
  }
});

quickUploadInput.addEventListener("change", async () => {
  const file = quickUploadInput.files && quickUploadInput.files[0];
  const slotKey = state.pendingUploadSlotKey;
  state.pendingUploadSlotKey = null;
  if (!file || !slotKey) return;
  try {
    await uploadFile(file, slotKey);
    showToast("Uploaded & published image to " + slotKey, "success");
    render();
  } catch (err) {
    showToast(err.message, "error");
  }
});

adminSearchEl.addEventListener("input", () => {
  state.search = adminSearchEl.value || "";
  render();
});

document.querySelectorAll("[data-status-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.statusFilter = btn.getAttribute("data-status-filter") || "all";
    document.querySelectorAll("[data-status-filter]").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    render();
  });
});

/* ----------------------------------------------------------
   FIREBASE AUTH GATE & BOOTSTRAP
   ---------------------------------------------------------- */
function showAuthGate({ title, subtitle, errorText, showButtons, showSwitch, missingEnvVars }) {
  adminLayoutEl.hidden = true;
  authGateEl.hidden = false;
  authGateTitleEl.textContent = title || "Sign in to Media Studio";
  authGateSubtitleEl.textContent =
    subtitle ||
    "Authenticate with your Firebase admin account to manage Cloudflare R2 images across pages and sections.";

  if (errorText) {
    authErrorBoxEl.textContent = errorText;
    authErrorBoxEl.hidden = false;
  } else {
    authErrorBoxEl.hidden = true;
  }

  if (Array.isArray(missingEnvVars) && missingEnvVars.length) {
    authSetupBoxEl.textContent = "";
    authSetupBoxEl.appendChild(
      el("strong", "", "Required environment variables missing in AI Studio Secrets / .env:")
    );
    const ul = document.createElement("ul");
    missingEnvVars.forEach((varName) => {
      const li = document.createElement("li");
      li.appendChild(el("code", "", varName));
      ul.appendChild(li);
    });
    authSetupBoxEl.appendChild(ul);
    authSetupBoxEl.hidden = false;
  } else {
    authSetupBoxEl.hidden = true;
  }

  authButtonsWrapEl.hidden = !showButtons;
  authSwitchWrapEl.hidden = !showSwitch;
}

function showWorkspace(user) {
  authGateEl.hidden = true;
  adminLayoutEl.hidden = false;
  adminUserEmailEl.textContent = user.email || user.uid;
  adminUserMenuEl.hidden = false;
}

async function bootstrap() {
  try {
    const cfgRes = await fetch("/api/firebase-config");
    const cfg = await cfgRes.json();

    state.storage = {
      ...(cfg.r2 || {}),
      missingEnvVars: cfg.missingEnvVars || [],
    };
    updateStorageBadge();

    if (!cfg.configured || !cfg.apiKey) {
      showAuthGate({
        title: "Complete Firebase & R2 Setup",
        subtitle:
          "Firebase project silver-booking-rsjh2 is linked, but FIREBASE_API_KEY is not set in environment Secrets yet.",
        showButtons: false,
        showSwitch: false,
        missingEnvVars: cfg.missingEnvVars || ["FIREBASE_API_KEY"],
      });
      return;
    }

    const firebaseConfig = {
      apiKey: cfg.apiKey,
      authDomain: cfg.authDomain,
      projectId: cfg.projectId,
      storageBucket: cfg.storageBucket,
      messagingSenderId: cfg.messagingSenderId,
      appId: cfg.appId,
    };

    firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(firebaseApp);
    db = getFirestore(firebaseApp, cfg.firestoreDatabaseId);
    googleProvider = new GoogleAuthProvider();

    if (typeof window !== "undefined") {
      testConnection();
    }

    googleSignInBtn.addEventListener("click", async () => {
      authErrorBoxEl.hidden = true;
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (err) {
        authErrorBoxEl.textContent = err.message || "Google sign-in failed.";
        authErrorBoxEl.hidden = false;
      }
    });

    emailSignInForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      authErrorBoxEl.hidden = true;
      const email = String(authEmailInput.value || "").trim();
      const password = String(authPasswordInput.value || "");
      if (!email || !password) {
        authErrorBoxEl.textContent = "Please enter both email and password.";
        authErrorBoxEl.hidden = false;
        return;
      }
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (err) {
        authErrorBoxEl.textContent = err.message || "Email sign-in failed.";
        authErrorBoxEl.hidden = false;
      }
    });

    const handleSignOut = async () => {
      if (!auth) return;
      await signOut(auth);
      adminUserMenuEl.hidden = true;
      state.currentUser = null;
    };
    adminSignOutBtn.addEventListener("click", handleSignOut);
    switchAccountBtn.addEventListener("click", handleSignOut);

    onAuthStateChanged(auth, async (user) => {
      state.currentUser = user || null;
      if (!user) {
        adminUserMenuEl.hidden = true;
        showAuthGate({
          title: "Sign in to Media Studio",
          subtitle:
            "Sign in with your authorized Firebase account to upload, edit, and delete Cloudflare R2 site images.",
          showButtons: true,
          showSwitch: false,
        });
        return;
      }

      try {
        await loadState();
        showWorkspace(user);
      } catch (err) {
        adminUserMenuEl.hidden = false;
        adminUserEmailEl.textContent = user.email || user.uid;
        showAuthGate({
          title: "Admin Authorization Required",
          subtitle: `Signed in as ${user.email || user.uid}.`,
          errorText: err.message || "Your account could not access the Media Studio.",
          showButtons: false,
          showSwitch: true,
        });
      }
    });
  } catch (err) {
    showAuthGate({
      title: "Unable to Initialize Media Studio",
      subtitle: "Could not load Firebase configuration from the server.",
      errorText: err.message || "Initialization failed.",
      showButtons: false,
      showSwitch: false,
    });
  }
}

bootstrap();
