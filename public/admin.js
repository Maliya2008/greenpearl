// Green Pearl Admin — Firebase Auth + Firestore + Cloudflare R2 Media Manager
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDocFromServer,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  limit,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

let auth = null;
let db = null;
let googleProvider = null;

const state = {
  user: null,
  r2Status: null,
  pages: [],
  uploads: [],
  tourPackages: [],
  view: 'page', // 'page' | 'library' | 'packages'
  selectedPageId: 'home',
  selectedSectionId: 'all',
  selectedPackageCategory: 'all',
  searchQuery: '',
  editingSlot: null,
  editingPackage: null,
  uploadMode: 'library', // 'library' | 'add-gallery'
  assigningUploadUrl: null,
  quickSwapTarget: null,
  firestoreSyncedOnce: false,
  packagesSyncedOnce: false,
};

const els = {
  authScreen: document.getElementById('authScreen'),
  authAlert: document.getElementById('authAlert'),
  authControls: document.getElementById('authControls'),
  googleSignInBtn: document.getElementById('googleSignInBtn'),
  emailAuthForm: document.getElementById('emailAuthForm'),
  authEmail: document.getElementById('authEmail'),
  authPassword: document.getElementById('authPassword'),
  adminShell: document.getElementById('adminShell'),
  adminEmailLabel: document.getElementById('adminEmailLabel'),
  signOutBtn: document.getElementById('signOutBtn'),
  sidebar: document.getElementById('sidebar'),
  menuBtn: document.getElementById('menuBtn'),
  sidebarClose: document.getElementById('sidebarClose'),
  pagesNavList: document.getElementById('pagesNavList'),
  navLibraryBtn: document.getElementById('navLibraryBtn'),
  libraryCount: document.getElementById('libraryCount'),
  navPackagesBtn: document.getElementById('navPackagesBtn'),
  packagesCount: document.getElementById('packagesCount'),
  breadcrumb: document.getElementById('breadcrumb'),
  searchInput: document.getElementById('searchInput'),
  topUploadBtn: document.getElementById('topUploadBtn'),
  livePageLink: document.getElementById('livePageLink'),
  r2StatusBanner: document.getElementById('r2StatusBanner'),
  mainContent: document.getElementById('mainContent'),
  editModal: document.getElementById('editModal'),
  editModalClose: document.getElementById('editModalClose'),
  editSlotForm: document.getElementById('editSlotForm'),
  editPreviewImg: document.getElementById('editPreviewImg'),
  editFileInput: document.getElementById('editFileInput'),
  editLibraryPicker: document.getElementById('editLibraryPicker'),
  editLibraryPickerWrap: document.getElementById('editLibraryPickerWrap'),
  editSrcInput: document.getElementById('editSrcInput'),
  editAltInput: document.getElementById('editAltInput'),
  editCaptionField: document.getElementById('editCaptionField'),
  editCaptionInput: document.getElementById('editCaptionInput'),
  editDeleteBtn: document.getElementById('editDeleteBtn'),
  editRestoreBtn: document.getElementById('editRestoreBtn'),
  uploadModal: document.getElementById('uploadModal'),
  uploadModalTitle: document.getElementById('uploadModalTitle'),
  uploadModalClose: document.getElementById('uploadModalClose'),
  uploadCancelBtn: document.getElementById('uploadCancelBtn'),
  uploadForm: document.getElementById('uploadForm'),
  uploadFileInput: document.getElementById('uploadFileInput'),
  uploadLibraryPickerWrap: document.getElementById('uploadLibraryPickerWrap'),
  uploadLibraryPicker: document.getElementById('uploadLibraryPicker'),
  uploadUrlField: document.getElementById('uploadUrlField'),
  uploadUrlInput: document.getElementById('uploadUrlInput'),
  uploadSubmitBtn: document.getElementById('uploadSubmitBtn'),
  heroAltField: document.getElementById('heroAltField'),
  heroAltInput: document.getElementById('heroAltInput'),
  galleryMetaFields: document.getElementById('galleryMetaFields'),
  galleryCategoryField: document.getElementById('galleryCategoryField'),
  galleryCaptionInput: document.getElementById('galleryCaptionInput'),
  galleryCategorySelect: document.getElementById('galleryCategorySelect'),
  assignModal: document.getElementById('assignModal'),
  assignModalClose: document.getElementById('assignModalClose'),
  assignCancelBtn: document.getElementById('assignCancelBtn'),
  assignForm: document.getElementById('assignForm'),
  assignPreviewImg: document.getElementById('assignPreviewImg'),
  assignPageSelect: document.getElementById('assignPageSelect'),
  assignSlotSelect: document.getElementById('assignSlotSelect'),
  packageModal: document.getElementById('packageModal'),
  packageModalTitle: document.getElementById('packageModalTitle'),
  packageModalClose: document.getElementById('packageModalClose'),
  packageForm: document.getElementById('packageForm'),
  pkgPreviewImg: document.getElementById('pkgPreviewImg'),
  pkgFileInput: document.getElementById('pkgFileInput'),
  pkgLibraryPickerWrap: document.getElementById('pkgLibraryPickerWrap'),
  pkgLibraryPicker: document.getElementById('pkgLibraryPicker'),
  pkgTitleInput: document.getElementById('pkgTitleInput'),
  pkgCategorySelect: document.getElementById('pkgCategorySelect'),
  pkgBadgeInput: document.getElementById('pkgBadgeInput'),
  pkgDurationInput: document.getElementById('pkgDurationInput'),
  pkgSortOrderInput: document.getElementById('pkgSortOrderInput'),
  pkgPriceInput: document.getElementById('pkgPriceInput'),
  pkgPriceUnitInput: document.getElementById('pkgPriceUnitInput'),
  pkgDescInput: document.getElementById('pkgDescInput'),
  pkgFeaturesInput: document.getElementById('pkgFeaturesInput'),
  pkgImageInput: document.getElementById('pkgImageInput'),
  pkgLinkInput: document.getElementById('pkgLinkInput'),
  pkgDeleteBtn: document.getElementById('pkgDeleteBtn'),
  pkgRestoreBtn: document.getElementById('pkgRestoreBtn'),
  pkgCancelBtn: document.getElementById('pkgCancelBtn'),
  pkgSubmitBtn: document.getElementById('pkgSubmitBtn'),
  quickSwapInput: document.getElementById('quickSwapInput'),
  toast: document.getElementById('toast'),
};

let toastTimer;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 3600);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

function showAuthAlert(msg, isError = false) {
  els.authAlert.textContent = msg;
  els.authAlert.classList.toggle('error', isError);
  els.authAlert.style.display = 'block';
}

function hideAuthAlert() {
  els.authAlert.style.display = 'none';
}

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testFirestoreConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration and Firestore database ID.');
    }
  }
}

async function authFetch(url, options = {}) {
  if (!state.user) {
    throw new Error('Please sign in first.');
  }
  const token = await state.user.getIdToken();
  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${token}`,
  };
  const resp = await fetch(url, { ...options, headers });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
}

// Persist Cloudflare R2 asset record to Firestore
async function saveAssetToFirestore(file) {
  if (!db || !state.user) return;
  const assetId = file.filename.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `media_assets/${assetId}`;
  try {
    await setDoc(doc(db, 'media_assets', assetId), {
      key: file.key,
      filename: file.filename,
      url: file.url,
      mimeType: file.mimeType || 'image/jpeg',
      size: Number(file.size || 1),
      storage: 'r2',
      uploadedByUid: state.user.uid,
      uploadedByEmail: state.user.email || '',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      showToast('Saved to R2, but Firestore rules rejected media_assets write.');
    }
  }
}

async function removeAssetFromFirestore(key) {
  if (!db || !state.user || !key) return;
  const filename = key.split('/').pop() || key;
  const assetId = filename.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `media_assets/${assetId}`;
  try {
    await deleteDoc(doc(db, 'media_assets', assetId));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // ignore if asset doc wasn't indexed yet
    }
  }
}

// Persist site slot state to Firestore
async function saveSlotToFirestore(slot) {
  if (!db || !state.user || !slot) return;
  const docId = `${slot.pageId}__${slot.slotId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const docRef = doc(db, 'site_media', docId);
  const path = `site_media/${docId}`;
  try {
    const snap = await getDoc(docRef);
    const payload = {
      pageId: slot.pageId,
      slotId: slot.slotId,
      sectionId: slot.sectionId,
      sectionName: slot.sectionName,
      label: slot.label || '',
      src: slot.src || '',
      r2Key: slot.r2Key || '',
      alt: slot.alt || '',
      caption: slot.caption || '',
      category: slot.category || '',
      deleted: Boolean(slot.deleted),
      customAdded: Boolean(slot.customAdded),
      updatedByUid: state.user.uid,
      updatedByEmail: state.user.email || '',
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      payload.createdAt = serverTimestamp();
    } else {
      payload.createdAt = snap.data().createdAt || serverTimestamp();
    }
    await setDoc(docRef, payload);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      showToast('Updated live page, but Firestore rules rejected site_media write.');
    }
  }
}

async function removeSlotFromFirestore(pageId, slotId) {
  if (!db || !state.user) return;
  const docId = `${pageId}__${slotId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `site_media/${docId}`;
  try {
    await deleteDoc(doc(db, 'site_media', docId));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // ignore if missing
    }
  }
}

async function syncFirestoreSlotsToServer() {
  if (!db || !state.user || state.firestoreSyncedOnce) return;
  state.firestoreSyncedOnce = true;
  try {
    const q = query(collection(db, 'site_media'), limit(250));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const slots = snap.docs.map((d) => d.data());
    await authFetch('/api/admin/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slots }),
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, 'site_media');
    } catch {
      // Non-fatal on initial load if rules aren't published to external Firestore yet
    }
  }
}

const VALID_PKG_CATEGORIES = ['culture', 'beach', 'wildlife', 'adventure'];

function buildTourPackageFirestorePayload(pkg, existingSnap) {
  const cleanFeatures = (Array.isArray(pkg.features) ? pkg.features : [])
    .map((f) => String(f || '').trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 8);
  const category = VALID_PKG_CATEGORIES.includes(pkg.category) ? pkg.category : 'adventure';
  const payload = {
    id: String(pkg.id || '').slice(0, 128),
    title: String(pkg.title || 'Sri Lanka Tour').slice(0, 120),
    category,
    badge: String(pkg.badge || '').slice(0, 40),
    duration: String(pkg.duration || '5 Days').slice(0, 40),
    description: String(pkg.description || '').slice(0, 500),
    features: cleanFeatures,
    price: String(pkg.price || '$599').slice(0, 30),
    priceUnit: String(pkg.priceUnit || 'per person').slice(0, 40),
    image: String(pkg.image || '').slice(0, 600),
    link: String(pkg.link || '').slice(0, 300),
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(pkg.sortOrder || 0)))),
    deleted: Boolean(pkg.deleted),
    customAdded: existingSnap?.exists()
      ? Boolean(existingSnap.data().customAdded)
      : Boolean(pkg.customAdded),
    updatedByUid: state.user.uid,
    createdAt: existingSnap?.exists() && existingSnap.data().createdAt
      ? existingSnap.data().createdAt
      : serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  return payload;
}

async function savePackageToFirestore(pkg, ensureCatalogSeeded = true) {
  if (!db || !state.user || !pkg?.id) return false;
  const docRef = doc(db, 'tour_packages', pkg.id);
  const docPath = `tour_packages/${pkg.id}`;
  try {
    const snap = await getDoc(docRef);
    await setDoc(docRef, buildTourPackageFirestorePayload(pkg, snap));

    if (ensureCatalogSeeded && state.tourPackages.length > 0) {
      const existingSnap = await getDocs(query(collection(db, 'tour_packages'), limit(100)));
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));
      for (const item of state.tourPackages) {
        if (!item?.id || item.id === pkg.id || existingIds.has(item.id)) continue;
        const itemRef = doc(db, 'tour_packages', item.id);
        await setDoc(itemRef, buildTourPackageFirestorePayload(item, null));
      }
    }
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    } catch {
      showToast('Saved package on site, but Firestore rejected tour_packages write.');
    }
    return false;
  }
}

async function removePackageFromFirestore(packageId) {
  if (!db || !state.user || !packageId) return false;
  const docPath = `tour_packages/${packageId}`;
  try {
    await deleteDoc(doc(db, 'tour_packages', packageId));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    } catch {
      showToast('Removed on site, but Firestore rejected tour_packages delete.');
    }
    return false;
  }
}

async function syncAllPackagesToFirestore() {
  if (!db || !state.user) return false;
  try {
    const existingSnap = await getDocs(query(collection(db, 'tour_packages'), limit(100)));
    const snapById = new Map(existingSnap.docs.map((d) => [d.id, d]));
    for (const pkg of state.tourPackages) {
      if (!pkg?.id) continue;
      const docRef = doc(db, 'tour_packages', pkg.id);
      await setDoc(docRef, buildTourPackageFirestorePayload(pkg, snapById.get(pkg.id)));
    }
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, 'tour_packages');
    } catch {
      showToast('Firestore rules rejected syncing tour_packages.');
    }
    return false;
  }
}

async function syncFirestorePackagesToServer() {
  if (!db || !state.user || state.packagesSyncedOnce) return;
  state.packagesSyncedOnce = true;
  try {
    const q = query(collection(db, 'tour_packages'), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const packages = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    await authFetch('/api/admin/packages/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packages }),
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, 'tour_packages');
    } catch {
      // Non-fatal on initial load if rules aren't published to external Firestore yet
    }
  }
}

async function fetchAdminState() {
  const [pagesData, packagesData] = await Promise.all([
    authFetch('/api/admin/pages'),
    authFetch('/api/admin/packages').catch(() => ({ packages: [] })),
  ]);
  state.pages = pagesData.pages || [];
  state.uploads = pagesData.uploads || [];
  state.r2Status = pagesData.r2Status || null;
  state.tourPackages = packagesData.packages || [];
  if (!state.pages.some((p) => p.id === state.selectedPageId) && state.pages.length) {
    state.selectedPageId = state.pages[0].id;
  }
  renderAll();
}

function renderAll() {
  renderR2Banner();
  renderSidebar();
  renderTopbar();
  if (state.view === 'library') {
    renderLibraryView();
  } else if (state.view === 'packages') {
    renderPackagesView();
  } else {
    renderPageView();
  }
}

function renderR2Banner() {
  const s = state.r2Status;
  if (!s) {
    els.r2StatusBanner.innerHTML = '';
    return;
  }
  if (!s.configured) {
    els.r2StatusBanner.innerHTML = `
      <div class="status-banner warn">
        <div>
          <strong>Cloudflare R2 Setup Needed:</strong> Add <span class="mono">${escapeHtml(s.missing.join(', '))}</span> in environment secrets to enable R2 uploads &amp; serving.
        </div>
        <span class="status-flow">Admin Panel &rarr; Cloudflare R2 &rarr; Site UI</span>
      </div>
    `;
    return;
  }
  if (s.error) {
    els.r2StatusBanner.innerHTML = `
      <div class="status-banner warn">
        <div>
          <strong>Cloudflare R2 Connection Notice:</strong> ${escapeHtml(s.error)}
        </div>
        <span class="status-flow">Bucket: ${escapeHtml(s.bucket || '')}</span>
      </div>
    `;
    return;
  }
  const modeLabel = s.servingMode === 'r2-public-url' ? s.publicUrl : '/media/r2/* (R2 Proxy)';
  els.r2StatusBanner.innerHTML = `
    <div class="status-banner ok">
      <div>
        <strong>Storage Connected:</strong> Bucket <span class="mono">${escapeHtml(s.bucket)}</span> &middot; Serving via <span class="mono">${escapeHtml(modeLabel)}</span>
      </div>
      <span class="status-flow">Admin Panel &rarr; Cloudflare R2 &rarr; Site UI</span>
    </div>
  `;
}

function renderSidebar() {
  els.libraryCount.textContent = String(state.uploads.length);
  els.navLibraryBtn.classList.toggle('active', state.view === 'library');

  const activePackageCount = state.tourPackages.filter((p) => !p.deleted).length;
  els.packagesCount.textContent = String(activePackageCount);
  els.navPackagesBtn.classList.toggle('active', state.view === 'packages');

  els.adminEmailLabel.textContent = state.user?.email || '';

  els.pagesNavList.innerHTML = state.pages
    .map((p) => {
      const active = state.view === 'page' && state.selectedPageId === p.id;
      return `
        <button type="button" class="nav-item ${active ? 'active' : ''}" data-select-page="${escapeHtml(p.id)}">
          <span class="nav-name">${escapeHtml(p.title)}</span>
          <span class="nav-count">${p.activeImages}</span>
        </button>
      `;
    })
    .join('');

  els.pagesNavList.querySelectorAll('[data-select-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = 'page';
      state.selectedPageId = btn.getAttribute('data-select-page');
      state.selectedSectionId = 'all';
      els.sidebar.classList.remove('open');
      renderAll();
    });
  });
}

function renderTopbar() {
  if (state.view === 'library') {
    els.breadcrumb.innerHTML = `<span>Cloudflare R2</span> / <strong>Media Library</strong>`;
    els.livePageLink.href = '/';
    els.livePageLink.textContent = 'View Live Site ↗';
    return;
  }
  if (state.view === 'packages') {
    els.breadcrumb.innerHTML = `<span>Catalog</span> / <strong>Tour Packages</strong>`;
    els.livePageLink.href = '/packages.html';
    els.livePageLink.textContent = 'View Packages ↗';
    return;
  }
  const page = state.pages.find((p) => p.id === state.selectedPageId);
  if (!page) return;
  const sec = page.sections.find((s) => s.id === state.selectedSectionId);
  const secTrail = sec ? ` / <span>${escapeHtml(sec.name)}</span>` : '';
  els.breadcrumb.innerHTML = `<span>Pages</span> / <strong>${escapeHtml(page.title)}</strong>${secTrail}`;
  els.livePageLink.href = page.route;
  els.livePageLink.textContent = 'Preview Page ↗';
}

function renderPageView() {
  const page = state.pages.find((p) => p.id === state.selectedPageId);
  if (!page) return;

  const q = state.searchQuery.trim().toLowerCase();
  const visibleSections = page.sections
    .filter((s) => state.selectedSectionId === 'all' || s.id === state.selectedSectionId)
    .map((s) => ({
      ...s,
      slots: s.slots.filter((slot) => {
        if (!q) return true;
        return (
          slot.label.toLowerCase().includes(q) ||
          slot.alt.toLowerCase().includes(q) ||
          slot.src.toLowerCase().includes(q) ||
          slot.slotId.toLowerCase().includes(q)
        );
      }),
    }))
    .filter((s) => s.slots.length > 0);

  const sectionTabsHtml =
    page.sections.length > 1
      ? `
      <div class="tabs" role="tablist" aria-label="Filter by section">
        <button type="button" class="tab-btn ${state.selectedSectionId === 'all' ? 'active' : ''}" data-select-section="all">
          All Sections (${page.totalImages})
        </button>
        ${page.sections
          .map(
            (s) => `
          <button type="button" class="tab-btn ${state.selectedSectionId === s.id ? 'active' : ''}" data-select-section="${escapeHtml(s.id)}">
            ${escapeHtml(s.name)} (${s.slots.length})
          </button>
        `
          )
          .join('')}
      </div>
    `
      : '';

  const addHeroBtnHtml = page.hasHero
    ? `<button type="button" class="btn btn-secondary" id="addHeroBtn">+ Add Hero Slide</button>`
    : '';

  const addGalleryBtnHtml = page.hasGallery
    ? `<button type="button" class="btn btn-primary" id="addGalleryBtn">+ Add R2 Photo to Gallery</button>`
    : '';

  const sectionsHtml = visibleSections.length
    ? visibleSections
        .map(
          (sec) => `
        <section class="section-block">
          <div class="section-header">
            <h2 class="section-title">${escapeHtml(sec.name)}</h2>
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="section-sub">${sec.slots.length} ${sec.slots.length === 1 ? 'image' : 'images'}</span>
              ${sec.id === 'hero' ? `<button type="button" class="btn btn-primary btn-sm" data-add-hero-inline>+ Add Hero Slide</button>` : ''}
            </div>
          </div>
          <div class="slot-grid">
            ${sec.slots.map((slot) => renderSlotCard(slot)).join('')}
          </div>
        </section>
      `
        )
        .join('')
    : `
      <div class="empty-state">
        <h3>${page.totalImages === 0 ? 'No image slots on this page' : 'No matching images found'}</h3>
        <p>${
          page.totalImages === 0
            ? 'This is a text-only page. Select another page from the sidebar to manage its section images.'
            : 'Clear your search query or switch to All Sections.'
        }</p>
      </div>
    `;

  els.mainContent.innerHTML = `
    <div class="overview-bar">
      <div>
        <h1 class="page-heading">${escapeHtml(page.title)}</h1>
        <div class="page-meta">
          <span class="mono">${escapeHtml(page.route)}</span>
          <span>&middot;</span>
          <span class="mono">${page.activeImages} active</span>
          ${page.deletedImages > 0 ? `<span>&middot;</span><span class="mono state-deleted">${page.deletedImages} deleted</span>` : ''}
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${addHeroBtnHtml}
        ${addGalleryBtnHtml}
      </div>
    </div>
    ${sectionTabsHtml}
    ${sectionsHtml}
  `;

  els.mainContent.querySelectorAll('[data-select-section]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedSectionId = btn.getAttribute('data-select-section');
      renderTopbar();
      renderPageView();
    });
  });

  const addHeroBtn = document.getElementById('addHeroBtn');
  if (addHeroBtn) {
    addHeroBtn.addEventListener('click', () => openUploadModal('add-hero'));
  }

  els.mainContent.querySelectorAll('[data-add-hero-inline]').forEach((btn) => {
    btn.addEventListener('click', () => openUploadModal('add-hero'));
  });

  const addGalleryBtn = document.getElementById('addGalleryBtn');
  if (addGalleryBtn) {
    addGalleryBtn.addEventListener('click', () => openUploadModal('add-gallery'));
  }

  bindSlotCardActions();
}

function renderSlotCard(slot) {
  const statusLabel = slot.deleted
    ? '<span class="state-text state-deleted">Deleted</span>'
    : slot.storage === 'r2'
    ? '<span class="state-text state-active">Cloudflare R2</span>'
    : slot.isModified
    ? '<span class="state-text state-modified">Modified URL</span>'
    : '<span class="state-text state-active">Active</span>';

  const thumb = slot.deleted
    ? `<div class="slot-empty-thumb"><span>Image removed from live page</span></div>`
    : `<img src="${escapeHtml(slot.src)}" alt="${escapeHtml(slot.alt)}" loading="lazy" />`;

  const restoreBtn =
    slot.defaultSrc && (slot.isModified || slot.deleted)
      ? `<button type="button" class="btn btn-secondary btn-sm" data-restore-slot="${escapeHtml(slot.slotId)}" data-page="${escapeHtml(slot.pageId)}">Restore</button>`
      : '';

  const deleteLabel = slot.customAdded ? 'Remove' : slot.deleted ? 'Deleted' : 'Delete';
  const deleteDisabled = slot.deleted ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : '';

  return `
    <article class="slot-card">
      <div class="slot-thumb">${thumb}</div>
      <div class="slot-body">
        <div class="slot-title">${escapeHtml(slot.label)}</div>
        <div class="slot-info">
          <span class="mono">${escapeHtml(slot.slotId)}</span>
          <span>&middot;</span>
          ${statusLabel}
        </div>
        <div class="slot-url" title="${escapeHtml(slot.src)}">${escapeHtml(slot.src || 'No image assigned')}</div>
      </div>
      <div class="slot-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-edit-slot="${escapeHtml(slot.slotId)}" data-page="${escapeHtml(slot.pageId)}">Edit</button>
        <button type="button" class="btn btn-primary btn-sm" data-quick-upload="${escapeHtml(slot.slotId)}" data-page="${escapeHtml(slot.pageId)}">Upload R2</button>
        ${restoreBtn}
        <button type="button" class="btn btn-danger btn-sm" ${deleteDisabled} data-delete-slot="${escapeHtml(slot.slotId)}" data-page="${escapeHtml(slot.pageId)}">${deleteLabel}</button>
      </div>
    </article>
  `;
}

function bindSlotCardActions() {
  els.mainContent.querySelectorAll('[data-edit-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openEditModal(btn.getAttribute('data-page'), btn.getAttribute('data-edit-slot'));
    });
  });

  els.mainContent.querySelectorAll('[data-quick-upload]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.quickSwapTarget = {
        pageId: btn.getAttribute('data-page'),
        slotId: btn.getAttribute('data-quick-upload'),
      };
      els.quickSwapInput.value = '';
      els.quickSwapInput.click();
    });
  });

  els.mainContent.querySelectorAll('[data-restore-slot]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pageId = btn.getAttribute('data-page');
      const slotId = btn.getAttribute('data-restore-slot');
      try {
        await authFetch(`/api/admin/slots/${pageId}/${slotId}/restore`, { method: 'POST' });
        await removeSlotFromFirestore(pageId, slotId);
        showToast('Restored original image');
        await fetchAdminState();
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  els.mainContent.querySelectorAll('[data-delete-slot]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pageId = btn.getAttribute('data-page');
      const slotId = btn.getAttribute('data-delete-slot');
      try {
        const data = await authFetch(`/api/admin/slots/${pageId}/${slotId}`, { method: 'DELETE' });
        if (data.removedPermanently) {
          await removeSlotFromFirestore(pageId, slotId);
        } else if (data.slot) {
          await saveSlotToFirestore(data.slot);
        }
        showToast(data.removedPermanently ? 'Gallery item removed' : 'Image deleted from live page');
        await fetchAdminState();
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

function renderLibraryView() {
  const q = state.searchQuery.trim().toLowerCase();
  const uploads = state.uploads.filter((u) => !q || u.filename.toLowerCase().includes(q) || u.key.toLowerCase().includes(q));

  const gridHtml = uploads.length
    ? `
      <div class="section-block">
        <div class="section-header">
          <h2 class="section-title">Cloudflare R2 Bucket Assets</h2>
          <span class="section-sub">${uploads.length} files</span>
        </div>
        <div class="slot-grid">
          ${uploads
            .map(
              (u) => `
            <article class="slot-card">
              <div class="slot-thumb"><img src="${escapeHtml(u.url)}" alt="${escapeHtml(u.filename)}" loading="lazy" /></div>
              <div class="slot-body">
                <div class="slot-title">${escapeHtml(u.filename)}</div>
                <div class="slot-info">
                  <span class="mono">${formatBytes(u.size)}</span>
                  <span>&middot;</span>
                  <span class="state-text state-active">Cloudflare R2</span>
                </div>
                <div class="slot-url">${escapeHtml(u.url)}</div>
              </div>
              <div class="slot-actions">
                <button type="button" class="btn btn-primary btn-sm" data-assign-upload="${escapeHtml(u.url)}">Assign to Page</button>
                <button type="button" class="btn btn-secondary btn-sm" data-copy-url="${escapeHtml(u.url)}">Copy URL</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-r2="${escapeHtml(u.key)}" data-name="${escapeHtml(u.filename)}">Delete R2</button>
              </div>
            </article>
          `
            )
            .join('')}
        </div>
      </div>
    `
    : `
      <div class="empty-state">
        <h3>No images in Cloudflare R2 yet</h3>
        <p>Drop image files above or click Upload to R2 to store assets and serve them across the site.</p>
      </div>
    `;

  els.mainContent.innerHTML = `
    <div class="overview-bar">
      <div>
        <h1 class="page-heading">Cloudflare R2 Media Library</h1>
        <div class="page-meta">
          <span>Images uploaded here are stored in <span class="mono">Cloudflare R2</span> and served directly to the live site</span>
        </div>
      </div>
      <button type="button" class="btn btn-primary" id="libUploadBtn">+ Upload to R2</button>
    </div>

    <div class="dropzone" id="dropzone">
      <p class="dropzone-title">Drag and drop images here to upload to Cloudflare R2</p>
      <p class="dropzone-sub">Supports JPG, PNG, WebP, GIF, and SVG up to 10 MB</p>
    </div>

    ${gridHtml}
  `;

  document.getElementById('libUploadBtn')?.addEventListener('click', () => openUploadModal('library'));

  const dz = document.getElementById('dropzone');
  if (dz) {
    dz.addEventListener('dragover', (e) => {
      e.preventDefault();
      dz.classList.add('dragover');
    });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', async (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      const files = Array.from(e.dataTransfer.files || []).filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;
      try {
        for (const file of files) {
          await uploadSingleFile(file);
        }
        showToast(`Uploaded ${files.length} image${files.length > 1 ? 's' : ''} to Cloudflare R2`);
        await fetchAdminState();
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  els.mainContent.querySelectorAll('[data-copy-url]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const url = btn.getAttribute('data-copy-url');
      try {
        await navigator.clipboard.writeText(url);
        showToast(`Copied ${url}`);
      } catch {
        showToast(url);
      }
    });
  });

  els.mainContent.querySelectorAll('[data-assign-upload]').forEach((btn) => {
    btn.addEventListener('click', () => openAssignModal(btn.getAttribute('data-assign-upload')));
  });

  els.mainContent.querySelectorAll('[data-delete-r2]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const key = btn.getAttribute('data-delete-r2');
      const name = btn.getAttribute('data-name');
      try {
        const res = await authFetch(`/api/admin/uploads?key=${encodeURIComponent(key)}`, { method: 'DELETE' });
        await removeAssetFromFirestore(key);
        if (Array.isArray(res.detachedSlots)) {
          for (const affected of res.detachedSlots) {
            if (affected.removedPermanently) {
              await removeSlotFromFirestore(affected.pageId, affected.slotId);
            } else if (affected.slot) {
              await saveSlotToFirestore(affected.slot);
            }
          }
        }
        showToast(`Deleted ${name} from Cloudflare R2`);
        await fetchAdminState();
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

const PACKAGE_CATEGORY_LABELS = {
  culture: 'Culture',
  beach: 'Beaches',
  wildlife: 'Wildlife',
  adventure: 'Hill & Adventure',
};

function renderPackagesView() {
  const all = state.tourPackages;
  const activeCount = all.filter((p) => !p.deleted).length;
  const deletedCount = all.filter((p) => p.deleted).length;
  const q = state.searchQuery.trim().toLowerCase();

  const filtered = all.filter((pkg) => {
    if (state.selectedPackageCategory === 'deleted') {
      if (!pkg.deleted) return false;
    } else if (state.selectedPackageCategory !== 'all') {
      if (pkg.deleted || pkg.category !== state.selectedPackageCategory) return false;
    } else if (pkg.deleted) {
      return false;
    }

    if (!q) return true;
    const featsText = Array.isArray(pkg.features) ? pkg.features.join(' ').toLowerCase() : '';
    return (
      pkg.title.toLowerCase().includes(q) ||
      pkg.badge.toLowerCase().includes(q) ||
      pkg.category.toLowerCase().includes(q) ||
      pkg.duration.toLowerCase().includes(q) ||
      pkg.price.toLowerCase().includes(q) ||
      pkg.description.toLowerCase().includes(q) ||
      featsText.includes(q)
    );
  });

  const tabsHtml = `
    <div class="tabs" role="tablist" aria-label="Filter tour packages">
      <button type="button" class="tab-btn ${state.selectedPackageCategory === 'all' ? 'active' : ''}" data-pkg-cat="all">
        All Active (${activeCount})
      </button>
      ${Object.entries(PACKAGE_CATEGORY_LABELS)
        .map(([catKey, catLabel]) => {
          const count = all.filter((p) => !p.deleted && p.category === catKey).length;
          return `
            <button type="button" class="tab-btn ${state.selectedPackageCategory === catKey ? 'active' : ''}" data-pkg-cat="${catKey}">
              ${escapeHtml(catLabel)} (${count})
            </button>
          `;
        })
        .join('')}
      ${
        deletedCount > 0
          ? `<button type="button" class="tab-btn ${state.selectedPackageCategory === 'deleted' ? 'active' : ''}" data-pkg-cat="deleted">Deleted (${deletedCount})</button>`
          : ''
      }
    </div>
  `;

  const gridHtml = filtered.length
    ? `
      <div class="section-block">
        <div class="section-header">
          <h2 class="section-title">Tour Package Listings</h2>
          <span class="section-sub">${filtered.length} ${filtered.length === 1 ? 'package' : 'packages'}</span>
        </div>
        <div class="slot-grid">
          ${filtered.map((pkg) => renderPackageAdminCard(pkg)).join('')}
        </div>
      </div>
    `
    : `
      <div class="empty-state">
        <h3>No tour packages in this view</h3>
        <p>${q ? 'Clear your search query or select All Active.' : 'Click + Add Tour Package to publish a new Sri Lanka itinerary.'}</p>
      </div>
    `;

  els.mainContent.innerHTML = `
    <div class="overview-bar">
      <div>
        <h1 class="page-heading">Tour Packages</h1>
        <div class="page-meta">
          <span class="mono">${activeCount} active</span>
          ${deletedCount > 0 ? `<span>&middot;</span><span class="mono state-deleted">${deletedCount} deleted</span>` : ''}
          <span>&middot;</span>
          <span>Served to <span class="mono">/</span>, <span class="mono">/packages</span> &amp; <span class="mono">/contact</span></span>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary" id="syncPackagesFirestoreBtn">Sync to Firestore</button>
        <button type="button" class="btn btn-primary" id="addPackageBtn">+ Add Tour Package</button>
      </div>
    </div>
    ${tabsHtml}
    ${gridHtml}
  `;

  els.mainContent.querySelectorAll('[data-pkg-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedPackageCategory = btn.getAttribute('data-pkg-cat') || 'all';
      renderPackagesView();
    });
  });

  document.getElementById('addPackageBtn')?.addEventListener('click', () => openPackageModal(null));
  document.getElementById('syncPackagesFirestoreBtn')?.addEventListener('click', async () => {
    const ok = await syncAllPackagesToFirestore();
    if (ok) {
      showToast('Synced all tour packages to Firestore');
    }
  });

  els.mainContent.querySelectorAll('[data-edit-pkg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-edit-pkg');
      const pkg = state.tourPackages.find((p) => p.id === id);
      if (pkg) openPackageModal(pkg);
    });
  });

  els.mainContent.querySelectorAll('[data-restore-pkg]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-restore-pkg');
      try {
        const res = await authFetch(`/api/admin/packages/${encodeURIComponent(id)}/restore`, { method: 'POST' });
        await fetchAdminState();
        if (res.package) {
          await savePackageToFirestore(res.package);
        }
        showToast('Restored tour package to defaults');
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  els.mainContent.querySelectorAll('[data-delete-pkg]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete-pkg');
      try {
        const res = await authFetch(`/api/admin/packages/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await fetchAdminState();
        if (res.removedPermanently) {
          await removePackageFromFirestore(id);
        } else if (res.package) {
          await savePackageToFirestore(res.package);
        }
        showToast(res.removedPermanently ? 'Tour package permanently deleted' : 'Tour package hidden from live site');
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

function renderPackageAdminCard(pkg) {
  const thumb = pkg.deleted
    ? `<div class="slot-empty-thumb"><span>Package hidden from live site</span></div>`
    : pkg.image
    ? `<img src="${escapeHtml(pkg.image)}" alt="${escapeHtml(pkg.title)}" loading="lazy" />`
    : `<div class="slot-empty-thumb"><span>No cover image</span></div>`;

  const catLabel = PACKAGE_CATEGORY_LABELS[pkg.category] || pkg.category;
  const statusLabel = pkg.deleted
    ? '<span class="state-text state-deleted">Deleted</span>'
    : pkg.customAdded
    ? '<span class="state-text state-modified">Custom</span>'
    : '<span class="state-text state-active">Live</span>';

  const featuresHtml = (Array.isArray(pkg.features) ? pkg.features : [])
    .slice(0, 4)
    .map((f) => `<span class="pkg-meta-tag">${escapeHtml(f)}</span>`)
    .join('');

  const restoreBtn = !pkg.customAdded
    ? `<button type="button" class="btn btn-secondary btn-sm" data-restore-pkg="${escapeHtml(pkg.id)}">Restore</button>`
    : '';
  const deleteLabel = pkg.customAdded ? 'Remove' : pkg.deleted ? 'Deleted' : 'Delete';
  const deleteDisabled = pkg.deleted && !pkg.customAdded ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : '';

  return `
    <article class="slot-card">
      <div class="slot-thumb">${thumb}</div>
      <div class="slot-body">
        <div class="slot-title">${escapeHtml(pkg.title)}</div>
        <div class="slot-info">
          <span>${escapeHtml(catLabel)}</span>
          <span>&middot;</span>
          <span class="mono">${escapeHtml(pkg.duration)}</span>
          <span>&middot;</span>
          ${statusLabel}
        </div>
        ${pkg.description ? `<p class="pkg-card-desc">${escapeHtml(pkg.description)}</p>` : ''}
        <div class="pkg-meta-tags">
          <span class="pkg-meta-tag"><strong>${escapeHtml(pkg.price)}</strong> ${escapeHtml(pkg.priceUnit)}</span>
          ${pkg.badge ? `<span class="pkg-meta-tag">${escapeHtml(pkg.badge)}</span>` : ''}
          ${featuresHtml}
        </div>
      </div>
      <div class="slot-actions">
        <button type="button" class="btn btn-primary btn-sm" data-edit-pkg="${escapeHtml(pkg.id)}">Edit</button>
        ${restoreBtn}
        <button type="button" class="btn btn-danger btn-sm" ${deleteDisabled} data-delete-pkg="${escapeHtml(pkg.id)}">${deleteLabel}</button>
      </div>
    </article>
  `;
}

async function uploadSingleFile(file, targetSlot = null) {
  const dataBase64 = await readFileAsBase64(file);
  const body = {
    filename: file.name,
    mimeType: file.type,
    dataBase64,
  };
  if (targetSlot) {
    body.pageId = targetSlot.pageId;
    body.slotId = targetSlot.slotId;
  }
  const data = await authFetch('/api/admin/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await saveAssetToFirestore(data.file);
  if (data.updatedSlot) {
    await saveSlotToFirestore(data.updatedSlot);
  }
  return data.file;
}

// Edit Modal
function openEditModal(pageId, slotId) {
  const page = state.pages.find((p) => p.id === pageId);
  const slot = page?.sections.flatMap((s) => s.slots).find((s) => s.slotId === slotId);
  if (!slot) return;

  state.editingSlot = slot;
  els.editSrcInput.value = slot.src || '';
  els.editAltInput.value = slot.alt || '';
  els.editPreviewImg.src = slot.src || '';
  els.editFileInput.value = '';

  const isGallery = slot.sectionId === 'gallery';
  els.editCaptionField.style.display = isGallery ? 'grid' : 'none';
  els.editCaptionInput.value = slot.caption || '';

  els.editRestoreBtn.style.display = slot.defaultSrc ? 'inline-flex' : 'none';

  if (state.uploads.length) {
    els.editLibraryPickerWrap.style.display = 'grid';
    els.editLibraryPicker.innerHTML = state.uploads
      .map(
        (u) => `
      <button type="button" class="lib-thumb-btn ${u.url === slot.src ? 'selected' : ''}" data-pick-url="${escapeHtml(u.url)}" title="${escapeHtml(u.filename)}">
        <img src="${escapeHtml(u.url)}" alt="${escapeHtml(u.filename)}" />
      </button>
    `
      )
      .join('');
    els.editLibraryPicker.querySelectorAll('[data-pick-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-pick-url');
        els.editSrcInput.value = url;
        els.editPreviewImg.src = url;
        els.editLibraryPicker.querySelectorAll('.lib-thumb-btn').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
  } else {
    els.editLibraryPickerWrap.style.display = 'none';
  }

  els.editModal.classList.add('open');
}

function closeEditModal() {
  els.editModal.classList.remove('open');
  state.editingSlot = null;
}

els.editSrcInput.addEventListener('input', () => {
  els.editPreviewImg.src = els.editSrcInput.value.trim();
});

els.editFileInput.addEventListener('change', async () => {
  const file = els.editFileInput.files?.[0];
  if (!file) return;
  try {
    const uploaded = await uploadSingleFile(file);
    els.editSrcInput.value = uploaded.url;
    els.editPreviewImg.src = uploaded.url;
    showToast(`Uploaded ${uploaded.filename} to Cloudflare R2`);
    await fetchAdminState();
  } catch (err) {
    showToast(err.message);
  }
});

els.editSlotForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.editingSlot) return;
  const { pageId, slotId } = state.editingSlot;
  try {
    const data = await authFetch(`/api/admin/slots/${pageId}/${slotId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        src: els.editSrcInput.value.trim(),
        alt: els.editAltInput.value.trim(),
        caption: els.editCaptionField.style.display !== 'none' ? els.editCaptionInput.value.trim() : undefined,
      }),
    });
    if (data.slot) {
      await saveSlotToFirestore(data.slot);
    }
    closeEditModal();
    showToast('Page image updated');
    await fetchAdminState();
  } catch (err) {
    showToast(err.message);
  }
});

els.editDeleteBtn.addEventListener('click', async () => {
  if (!state.editingSlot) return;
  const { pageId, slotId } = state.editingSlot;
  try {
    const data = await authFetch(`/api/admin/slots/${pageId}/${slotId}`, { method: 'DELETE' });
    if (data.removedPermanently) {
      await removeSlotFromFirestore(pageId, slotId);
    } else if (data.slot) {
      await saveSlotToFirestore(data.slot);
    }
    closeEditModal();
    showToast('Image deleted from live page');
    await fetchAdminState();
  } catch (err) {
    showToast(err.message);
  }
});

els.editRestoreBtn.addEventListener('click', async () => {
  if (!state.editingSlot) return;
  const { pageId, slotId } = state.editingSlot;
  try {
    await authFetch(`/api/admin/slots/${pageId}/${slotId}/restore`, { method: 'POST' });
    await removeSlotFromFirestore(pageId, slotId);
    closeEditModal();
    showToast('Restored original image');
    await fetchAdminState();
  } catch (err) {
    showToast(err.message);
  }
});

// Upload / Add Hero Slide / Add Gallery Modal
function openUploadModal(mode = 'library') {
  state.uploadMode = mode;
  els.uploadForm.reset();
  const isGallery = mode === 'add-gallery';
  const isHero = mode === 'add-hero';
  els.uploadModalTitle.textContent = isHero
    ? 'Add Hero Slide Image'
    : isGallery
    ? 'Add Cloudflare R2 Photo to Gallery'
    : 'Upload Image to Cloudflare R2';

  els.uploadSubmitBtn.textContent = isHero
    ? 'Add Hero Slide'
    : isGallery
    ? 'Add to Gallery'
    : 'Upload to R2';

  els.uploadFileInput.required = mode === 'library';
  els.uploadUrlField.style.display = isHero || isGallery ? 'grid' : 'none';
  els.heroAltField.style.display = isHero ? 'grid' : 'none';
  els.galleryMetaFields.style.display = isGallery ? 'grid' : 'none';
  els.galleryCategoryField.style.display = isGallery && state.selectedPageId === 'gallery' ? 'grid' : 'none';

  if ((isHero || isGallery) && state.uploads.length) {
    els.uploadLibraryPickerWrap.style.display = 'grid';
    els.uploadLibraryPicker.innerHTML = state.uploads
      .map(
        (u) => `
      <button type="button" class="lib-thumb-btn" data-upload-pick-url="${escapeHtml(u.url)}" title="${escapeHtml(u.filename)}">
        <img src="${escapeHtml(u.url)}" alt="${escapeHtml(u.filename)}" />
      </button>
    `
      )
      .join('');
    els.uploadLibraryPicker.querySelectorAll('[data-upload-pick-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        els.uploadUrlInput.value = btn.getAttribute('data-upload-pick-url') || '';
        els.uploadLibraryPicker.querySelectorAll('.lib-thumb-btn').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
  } else {
    els.uploadLibraryPickerWrap.style.display = 'none';
  }

  els.uploadModal.classList.add('open');
}

function closeUploadModal() {
  els.uploadModal.classList.remove('open');
}

els.uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const file = els.uploadFileInput.files?.[0];
  const enteredUrl = els.uploadUrlInput.value.trim();

  if (state.uploadMode === 'library' && !file) {
    showToast('Please select an image file to upload.');
    return;
  }
  if ((state.uploadMode === 'add-hero' || state.uploadMode === 'add-gallery') && !file && !enteredUrl) {
    showToast('Upload a file, pick an R2 image, or enter an image URL.');
    return;
  }

  try {
    let imageUrl = enteredUrl;
    let uploadedFilename = '';
    if (file) {
      const uploaded = await uploadSingleFile(file);
      imageUrl = uploaded.url;
      uploadedFilename = uploaded.filename;
    }

    if (state.uploadMode === 'add-hero') {
      const added = await authFetch(`/api/admin/pages/${state.selectedPageId}/hero`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          src: imageUrl,
          alt: els.heroAltInput.value.trim() || file?.name || 'Hero slide',
        }),
      });
      if (added.slot) {
        await saveSlotToFirestore(added.slot);
      }
      showToast('Added image to Hero slideshow');
    } else if (state.uploadMode === 'add-gallery') {
      const added = await authFetch(`/api/admin/pages/${state.selectedPageId}/gallery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          src: imageUrl,
          alt: els.galleryCaptionInput.value.trim() || file?.name || 'Gallery image',
          caption: els.galleryCaptionInput.value.trim() || '🌿 Sri Lanka Moment',
          category: els.galleryCategorySelect.value,
        }),
      });
      if (added.slot) {
        await saveSlotToFirestore(added.slot);
      }
      showToast('Added photo to gallery');
    } else {
      showToast(`Uploaded ${uploadedFilename} to Cloudflare R2`);
    }
    closeUploadModal();
    await fetchAdminState();
  } catch (err) {
    showToast(err.message);
  }
});

// Assign Modal (from Media Library)
function openAssignModal(url) {
  state.assigningUploadUrl = url;
  els.assignPreviewImg.src = url;
  const pagesWithSlots = state.pages.filter((p) => p.sections.length > 0);
  els.assignPageSelect.innerHTML = pagesWithSlots
    .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.title)}</option>`)
    .join('');
  populateAssignSlots(els.assignPageSelect.value);
  els.assignModal.classList.add('open');
}

function populateAssignSlots(pageId) {
  const page = state.pages.find((p) => p.id === pageId);
  if (!page) return;
  const slots = page.sections.flatMap((s) => s.slots);
  const specialOptions = [];
  if (page.hasHero) {
    specialOptions.push('<option value="__ADD_HERO__">+ Add as New Hero Slide (Slideshow)</option>');
  }
  if (page.hasGallery) {
    specialOptions.push('<option value="__ADD_GALLERY__">+ Add as New Gallery Photo</option>');
  }
  const existingOptions = slots.map(
    (s) => `<option value="${escapeHtml(s.slotId)}">${escapeHtml(s.sectionName)} — ${escapeHtml(s.label)}</option>`
  );
  els.assignSlotSelect.innerHTML = [...specialOptions, ...existingOptions].join('');
}

els.assignPageSelect.addEventListener('change', () => {
  populateAssignSlots(els.assignPageSelect.value);
});

els.assignForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const pageId = els.assignPageSelect.value;
  const slotId = els.assignSlotSelect.value;
  if (!pageId || !slotId || !state.assigningUploadUrl) return;
  try {
    let data;
    if (slotId === '__ADD_HERO__') {
      data = await authFetch(`/api/admin/pages/${pageId}/hero`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ src: state.assigningUploadUrl }),
      });
    } else if (slotId === '__ADD_GALLERY__') {
      data = await authFetch(`/api/admin/pages/${pageId}/gallery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ src: state.assigningUploadUrl }),
      });
    } else {
      data = await authFetch(`/api/admin/slots/${pageId}/${slotId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ src: state.assigningUploadUrl }),
      });
    }
    if (data.slot) {
      await saveSlotToFirestore(data.slot);
    }
    els.assignModal.classList.remove('open');
    showToast(
      slotId === '__ADD_HERO__'
        ? 'Added R2 image to Hero slideshow'
        : slotId === '__ADD_GALLERY__'
        ? 'Added R2 image to Gallery'
        : 'Assigned R2 image to page slot'
    );
    await fetchAdminState();
  } catch (err) {
    showToast(err.message);
  }
});

// Quick 1-click upload swap on card
els.quickSwapInput.addEventListener('change', async () => {
  const file = els.quickSwapInput.files?.[0];
  if (!file || !state.quickSwapTarget) return;
  try {
    await uploadSingleFile(file, state.quickSwapTarget);
    showToast('Uploaded to Cloudflare R2 and updated site image');
    await fetchAdminState();
  } catch (err) {
    showToast(err.message);
  } finally {
    state.quickSwapTarget = null;
  }
});

// Add / Edit Tour Package Modal
function openPackageModal(pkg = null) {
  state.editingPackage = pkg;
  const isNew = !pkg;
  els.packageModalTitle.textContent = isNew ? 'Add Tour Package' : `Edit: ${pkg.title}`;
  els.pkgSubmitBtn.textContent = isNew ? 'Create Package' : 'Save Changes';

  const defaultImg =
    state.uploads[0]?.url ||
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80';
  const currentImg = pkg ? pkg.image || '' : defaultImg;

  els.pkgFileInput.value = '';
  els.pkgTitleInput.value = pkg ? pkg.title || '' : '';
  els.pkgCategorySelect.value = pkg ? pkg.category || 'adventure' : 'adventure';
  els.pkgBadgeInput.value = pkg ? pkg.badge || '' : 'Featured';
  els.pkgDurationInput.value = pkg ? pkg.duration || '5 Days' : '5 Days';
  els.pkgSortOrderInput.value = String(pkg ? pkg.sortOrder ?? 0 : state.tourPackages.length);
  els.pkgPriceInput.value = pkg ? pkg.price || '$599' : '$699';
  els.pkgPriceUnitInput.value = pkg ? pkg.priceUnit || 'per person' : 'per person';
  els.pkgDescInput.value = pkg ? pkg.description || '' : '';
  els.pkgFeaturesInput.value = pkg && Array.isArray(pkg.features) ? pkg.features.join(', ') : '';
  els.pkgImageInput.value = currentImg;
  els.pkgLinkInput.value = pkg ? pkg.link || '' : '';
  els.pkgPreviewImg.src = currentImg || defaultImg;

  els.pkgDeleteBtn.style.display = isNew ? 'none' : 'inline-flex';
  els.pkgDeleteBtn.textContent = pkg?.customAdded ? 'Remove Permanently' : 'Delete Package';
  els.pkgDeleteBtn.disabled = Boolean(pkg?.deleted && !pkg?.customAdded);
  els.pkgRestoreBtn.style.display = !isNew && !pkg?.customAdded ? 'inline-flex' : 'none';

  if (state.uploads.length) {
    els.pkgLibraryPickerWrap.style.display = 'grid';
    els.pkgLibraryPicker.innerHTML = state.uploads
      .map(
        (u) => `
      <button type="button" class="lib-thumb-btn ${u.url === currentImg ? 'selected' : ''}" data-pkg-pick-url="${escapeHtml(u.url)}" title="${escapeHtml(u.filename)}">
        <img src="${escapeHtml(u.url)}" alt="${escapeHtml(u.filename)}" />
      </button>
    `
      )
      .join('');
    els.pkgLibraryPicker.querySelectorAll('[data-pkg-pick-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-pkg-pick-url') || '';
        els.pkgImageInput.value = url;
        els.pkgPreviewImg.src = url;
        els.pkgLibraryPicker.querySelectorAll('.lib-thumb-btn').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });
  } else {
    els.pkgLibraryPickerWrap.style.display = 'none';
  }

  els.packageModal.classList.add('open');
}

function closePackageModal() {
  els.packageModal.classList.remove('open');
  state.editingPackage = null;
}

els.pkgImageInput.addEventListener('input', () => {
  const val = els.pkgImageInput.value.trim();
  if (val) els.pkgPreviewImg.src = val;
});

els.pkgFileInput.addEventListener('change', async () => {
  const file = els.pkgFileInput.files?.[0];
  if (!file) return;
  try {
    const uploaded = await uploadSingleFile(file);
    els.pkgImageInput.value = uploaded.url;
    els.pkgPreviewImg.src = uploaded.url;
    showToast(`Uploaded ${uploaded.filename} to Cloudflare R2`);
    await fetchAdminState();
  } catch (err) {
    showToast(err.message);
  }
});

els.packageForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = els.pkgTitleInput.value.trim();
  if (!title) {
    showToast('Please enter a package name.');
    return;
  }
  const features = els.pkgFeaturesInput.value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8);

  const payload = {
    title,
    category: els.pkgCategorySelect.value,
    badge: els.pkgBadgeInput.value.trim(),
    duration: els.pkgDurationInput.value.trim(),
    sortOrder: Number(els.pkgSortOrderInput.value || 0),
    price: els.pkgPriceInput.value.trim(),
    priceUnit: els.pkgPriceUnitInput.value.trim(),
    description: els.pkgDescInput.value.trim(),
    features,
    image: els.pkgImageInput.value.trim(),
    link: els.pkgLinkInput.value.trim() || `/contact.html?tour=${encodeURIComponent(title)}`,
  };

  try {
    const isEdit = Boolean(state.editingPackage);
    const endpoint = isEdit
      ? `/api/admin/packages/${encodeURIComponent(state.editingPackage.id)}`
      : '/api/admin/packages';
    const res = await authFetch(endpoint, {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    closePackageModal();
    await fetchAdminState();
    if (res.package) {
      await savePackageToFirestore(res.package);
    }
    showToast(isEdit ? 'Tour package updated & synced' : 'New tour package created & synced');
  } catch (err) {
    showToast(err.message);
  }
});

els.pkgDeleteBtn.addEventListener('click', async () => {
  if (!state.editingPackage) return;
  const id = state.editingPackage.id;
  try {
    const res = await authFetch(`/api/admin/packages/${encodeURIComponent(id)}`, { method: 'DELETE' });
    closePackageModal();
    await fetchAdminState();
    if (res.removedPermanently) {
      await removePackageFromFirestore(id);
    } else if (res.package) {
      await savePackageToFirestore(res.package);
    }
    showToast(res.removedPermanently ? 'Tour package permanently deleted' : 'Tour package hidden from live site');
  } catch (err) {
    showToast(err.message);
  }
});

els.pkgRestoreBtn.addEventListener('click', async () => {
  if (!state.editingPackage) return;
  const id = state.editingPackage.id;
  try {
    const res = await authFetch(`/api/admin/packages/${encodeURIComponent(id)}/restore`, { method: 'POST' });
    closePackageModal();
    await fetchAdminState();
    if (res.package) {
      await savePackageToFirestore(res.package);
    }
    showToast('Restored tour package to defaults');
  } catch (err) {
    showToast(err.message);
  }
});

// Global UI handlers
els.navLibraryBtn.addEventListener('click', () => {
  state.view = 'library';
  els.sidebar.classList.remove('open');
  renderAll();
});
els.navPackagesBtn.addEventListener('click', () => {
  state.view = 'packages';
  els.sidebar.classList.remove('open');
  renderAll();
});
els.topUploadBtn.addEventListener('click', () => openUploadModal('library'));
els.searchInput.addEventListener('input', () => {
  state.searchQuery = els.searchInput.value;
  if (state.view === 'library') renderLibraryView();
  else if (state.view === 'packages') renderPackagesView();
  else renderPageView();
});

els.menuBtn.addEventListener('click', () => els.sidebar.classList.add('open'));
els.sidebarClose.addEventListener('click', () => els.sidebar.classList.remove('open'));
els.editModalClose.addEventListener('click', closeEditModal);
els.uploadModalClose.addEventListener('click', closeUploadModal);
els.uploadCancelBtn.addEventListener('click', closeUploadModal);
els.assignModalClose.addEventListener('click', () => els.assignModal.classList.remove('open'));
els.assignCancelBtn.addEventListener('click', () => els.assignModal.classList.remove('open'));
els.packageModalClose.addEventListener('click', closePackageModal);
els.pkgCancelBtn.addEventListener('click', closePackageModal);

[els.editModal, els.uploadModal, els.assignModal, els.packageModal].forEach((modal) => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('open');
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeEditModal();
    closeUploadModal();
    closePackageModal();
    els.assignModal.classList.remove('open');
    els.sidebar.classList.remove('open');
  }
});

// Firebase Auth & Boot
async function bootAdmin() {
  try {
    const resp = await fetch('/api/admin/firebase-config');
    const data = await resp.json();
    const cfg = data.config || {};
    state.r2Status = data.r2Status || null;

    if (!data.authConfigured || !cfg.apiKey) {
      els.authControls.style.display = 'none';
      showAuthAlert(
        'Firebase Web API Key is required to sign in. Add FIREBASE_API_KEY (from Firebase Console → Project Settings → silver-booking-rsjh2) to your environment secrets and restart.',
        false
      );
      return;
    }

    const app = initializeApp(cfg);
    auth = getAuth(app);
    db = getFirestore(app, cfg.firestoreDatabaseId);
    googleProvider = new GoogleAuthProvider();

    els.googleSignInBtn.addEventListener('click', async () => {
      hideAuthAlert();
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (err) {
        showAuthAlert(err.message || 'Google sign-in failed.', true);
      }
    });

    els.emailAuthForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideAuthAlert();
      try {
        await signInWithEmailAndPassword(auth, els.authEmail.value.trim(), els.authPassword.value);
      } catch (err) {
        showAuthAlert(err.message || 'Email sign-in failed.', true);
      }
    });

    els.signOutBtn.addEventListener('click', async () => {
      state.firestoreSyncedOnce = false;
      state.packagesSyncedOnce = false;
      await signOut(auth);
    });

    onAuthStateChanged(auth, async (user) => {
      state.user = user;
      if (!user) {
        els.adminShell.style.display = 'none';
        els.authScreen.style.display = 'flex';
        return;
      }

      if (!user.emailVerified) {
        els.adminShell.style.display = 'none';
        els.authScreen.style.display = 'flex';
        showAuthAlert(`Please verify the email address for ${user.email} before accessing the admin panel.`, true);
        return;
      }

      hideAuthAlert();
      els.authScreen.style.display = 'none';
      els.adminShell.style.display = 'grid';

      try {
        await testFirestoreConnection();
        await Promise.all([syncFirestoreSlotsToServer(), syncFirestorePackagesToServer()]);
        await fetchAdminState();
      } catch (err) {
        els.mainContent.innerHTML = `<div class="empty-state"><h3>Access Denied</h3><p>${escapeHtml(err.message)}</p></div>`;
      }
    });
  } catch (err) {
    showAuthAlert(`Unable to initialize admin authentication: ${err.message}`, true);
  }
}

bootAdmin();
