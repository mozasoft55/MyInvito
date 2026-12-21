import { PhotoUploadComponent } from '../utils/PhotoUploadComponent.js';
import { ONBOARDING_CONFIG } from '../onboarding-config.js';
import {
  AVAILABLE_TEMPLATES,
  DEFAULT_STYLES,
  DEFAULT_THEMES,
  DEFAULT_EVENTS,
  STANDARDIZED_EVENTS,
  getEventImage,
  buildUpiUri,
  formatINR,
  validateCashRequest,
  validateOnboarding,
  normalizePhone10,
  maskOrderCouple,
  OrderSecurityShield,
  matchOrderCredentials,
  normalizeOrderReference,
  classifyRpcFailure,
  computePollRetryDelayMs
} from '../onboarding-core.js';

const form = document.getElementById('onboarding-form');
const steps = [...document.querySelectorAll('.form-step')];
const nextButton = document.getElementById('next-button');
const backButton = document.getElementById('back-button');
const submitButton = document.getElementById('submit-button');
const errorBox = document.getElementById('form-error');
const packageList = document.getElementById('package-list');
const upiPanel = document.getElementById('upi-panel');
const cashPanel = document.getElementById('cash-panel');
const eventList = document.getElementById('event-list');
const designWarning = document.getElementById('design-warning');
let currentStep = 0;
let currentOrderReference = '';
let currentDashboardToken = '';
let eventRows = DEFAULT_EVENTS.map(event => ({ ...event, event_date: '', note: '' }));
let packages = [];
let appliedPromo = null;
let paymentConfig = { upi_vpa: '', merchant_name: '' };
let themes = [];
let captchaWidget;
let packageConfigurationLoaded = false;
let designConfigurationLoaded = false;
let cashRequestMode = false;
let busy = false;

// ── Safe Storage Wrapper with Quota Protection ────────────────────────
export function safeStorageSet(storage, key, value) {
  try {
    storage.setItem(key, value);
    return true;
  } catch (err) {
    if (err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014)) {
      console.warn(`[Storage] Storage quota reached writing "${key}". Evicting stale caches...`);
      try {
        const activeTpl = typeof localStorage !== 'undefined' ? localStorage.getItem('selected_invitation_template') : '';
        for (let i = (storage.length - 1); i >= 0; i--) {
          const k = storage.key(i);
          if (k && k.startsWith('template_photo_') && (!activeTpl || !k.includes(`_${activeTpl}_`))) {
            storage.removeItem(k);
          }
          if (k && (k.startsWith('wedding-') || k.startsWith('onboard-'))) {
            storage.removeItem(k);
          }
        }
        storage.setItem(key, value);
        return true;
      } catch (_) {
        return false;
      }
    }
    return false;
  }
}

// ── Photo Upload & Compression Pipeline ──────────────────────────────
function persistUploadedPhoto(slot, result) {
  const dataUrl = result.dataUrl || result.previewUrl || '';
  if (!dataUrl) return;

  const selectedTpl = form?.elements?.template_style?.value
    || (typeof localStorage !== 'undefined' && localStorage.getItem('selected_invitation_template'))
    || 'template-02';

  try {
    sessionStorage.setItem(`onboard_session_${slot}_photo`, dataUrl);
    // Bind to template-scoped storage so it binds to the selected template instance
    if (selectedTpl) {
      safeStorageSet(localStorage, `template_photo_${selectedTpl}_${slot}`, dataUrl);
      sessionStorage.setItem(`template_photo_${selectedTpl}_${slot}`, dataUrl);
    }
    // Immediately update primeecard_onboard_draft in localStorage
    try {
      const draft = JSON.parse(localStorage.getItem('primeecard_onboard_draft') || '{}');
      draft[`${slot}_photo`] = dataUrl;
      if (slot === 'couple') draft.hero_image = dataUrl;
      if (slot === 'venue') draft.venue_image = dataUrl;
      if (selectedTpl) draft.template_style = selectedTpl;
      safeStorageSet(localStorage, 'primeecard_onboard_draft', JSON.stringify(draft));
    } catch (_) {}

    // Purge any legacy un-scoped keys so customer photos never leak to other templates or Studio
    localStorage.removeItem(`wedding-${slot}-photo`);
    localStorage.removeItem(`wedding_${slot}_photo`);
    sessionStorage.removeItem(`wedding-${slot}-photo`);
    sessionStorage.removeItem(`onboard-${slot}-photo`);
  } catch (err) {
    console.warn(`[Onboard] Could not persist ${slot} photo to storage:`, err);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('wedding-photo-updated', { detail: { slot, dataUrl, templateId: selectedTpl } }));
  }
}

function clearUploadedPhoto(slot) {
  const selectedTpl = form?.elements?.template_style?.value
    || (typeof localStorage !== 'undefined' && localStorage.getItem('selected_invitation_template'))
    || 'template-02';

  try {
    sessionStorage.removeItem(`onboard_session_${slot}_photo`);
    if (selectedTpl) {
      localStorage.removeItem(`template_photo_${selectedTpl}_${slot}`);
      sessionStorage.removeItem(`template_photo_${selectedTpl}_${slot}`);
    }
    try {
      const draft = JSON.parse(localStorage.getItem('primeecard_onboard_draft') || '{}');
      delete draft[`${slot}_photo`];
      if (slot === 'couple') delete draft.hero_image;
      if (slot === 'venue') delete draft.venue_image;
      safeStorageSet(localStorage, 'primeecard_onboard_draft', JSON.stringify(draft));
    } catch (_) {}

    localStorage.removeItem(`wedding-${slot}-photo`);
    localStorage.removeItem(`wedding_${slot}_photo`);
    sessionStorage.removeItem(`wedding-${slot}-photo`);
    sessionStorage.removeItem(`onboard-${slot}-photo`);
  } catch (_) {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('wedding-photo-removed', { detail: { slot, templateId: selectedTpl } }));
  }
}

let photoUploader = null;
const uploaderContainer = document.getElementById('onboard-photo-uploader');
if (uploaderContainer) {
  try {
    photoUploader = new PhotoUploadComponent({
      container: uploaderContainer,
      maxWidth: 1200,
      quality: 0.8,
      onPhotoReady: (slot, result) => {
        persistUploadedPhoto(slot, result);
      },
      onPhotoRemoved: (slot) => {
        clearUploadedPhoto(slot);
      }
    });

    try {
      // Purge legacy un-scoped keys to ensure strict privacy and data isolation
      ['groom', 'bride', 'couple', 'venue'].forEach(s => {
        localStorage.removeItem(`wedding-${s}-photo`);
        localStorage.removeItem(`wedding_${s}_photo`);
        sessionStorage.removeItem(`wedding-${s}-photo`);
        sessionStorage.removeItem(`onboard-${s}-photo`);
      });

      let draftPhotos = null;
      try {
        draftPhotos = JSON.parse(localStorage.getItem('primeecard_onboard_draft') || '{}');
      } catch (_) {}

      const savedGroom = sessionStorage.getItem('onboard_session_groom_photo') || draftPhotos?.groom_photo;
      const savedBride = sessionStorage.getItem('onboard_session_bride_photo') || draftPhotos?.bride_photo;
      const savedCouple = sessionStorage.getItem('onboard_session_couple_photo') || draftPhotos?.couple_photo;
      const savedVenue = sessionStorage.getItem('onboard_session_venue_photo') || draftPhotos?.venue_photo;
      if (savedGroom) { sessionStorage.setItem('onboard_session_groom_photo', savedGroom); photoUploader.loadExisting('groom', savedGroom, 'Saved'); }
      if (savedBride) { sessionStorage.setItem('onboard_session_bride_photo', savedBride); photoUploader.loadExisting('bride', savedBride, 'Saved'); }
      if (savedCouple) { sessionStorage.setItem('onboard_session_couple_photo', savedCouple); photoUploader.loadExisting('couple', savedCouple, 'Saved'); }
      if (savedVenue) { sessionStorage.setItem('onboard_session_venue_photo', savedVenue); photoUploader.loadExisting('venue', savedVenue, 'Saved'); }
    } catch (_) {}
  } catch (err) {
    console.warn('[Onboard] PhotoUploadComponent initialization deferred:', err);
  }
}

function getOnboardUploadScope() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      let scope = sessionStorage.getItem('onboard_upload_scope');
      if (scope && /^[A-Za-z0-9_-]{10,64}$/.test(scope)) return scope;
      const rand = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
        : (Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
      scope = 'ord_' + rand;
      sessionStorage.setItem('onboard_upload_scope', scope);
      return scope;
    }
  } catch (_) {}
  return 'ord_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function dataUrlToUploadBlob(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const header = dataUrl.slice(5, commaIdx);
    const mimeMatch = header.match(/^([^;]+)/);
    const mime = mimeMatch ? mimeMatch[1].toLowerCase() : 'image/webp';
    const b64 = dataUrl.slice(commaIdx + 1);
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch (_) {
    return null;
  }
}

async function fetchUploadWithTimeout(url, options, timeoutMs = 20000) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, { ...options, signal: controller ? controller.signal : undefined });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function uploadPhotoToSupabase(file, prefix = 'photo') {
  if (!file) return '';

  // 1. If already a remote URL, return immediately (stops duplicate storage creation)
  if (typeof file === 'string') {
    const trimmed = file.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (trimmed.startsWith('data:image/')) {
      const converted = dataUrlToUploadBlob(trimmed);
      if (!converted) return '';
      file = converted;
    } else {
      return '';
    }
  }

  // 2. Check if component already cached uploaded URL
  if (photoUploader?.state?.[prefix]?.uploadedUrl && /^https?:\/\//i.test(photoUploader.state[prefix].uploadedUrl)) {
    return photoUploader.state[prefix].uploadedUrl;
  }

  const supabaseBase = String(
    ONBOARDING_CONFIG.supabaseUrl
    || (ONBOARDING_CONFIG.onboardingEndpoint ? ONBOARDING_CONFIG.onboardingEndpoint.split('/functions/')[0] : '')
  ).replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  const bucket = 'wedding-photos';
  const scope = getOnboardUploadScope();
  const mimeLower = String(file.type || 'image/webp').toLowerCase();
  const ext = mimeLower === 'image/jpeg' || mimeLower === 'image/jpg' ? 'jpg' : (mimeLower === 'image/png' ? 'png' : 'webp');
  const contentType = mimeLower.startsWith('image/') ? mimeLower : 'image/webp';
  const cleanName = `${scope}/${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const uploadUrl = `${supabaseBase}/storage/v1/object/${bucket}/${cleanName}`;

  let res = null;
  let lastErr = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      res = await fetchUploadWithTimeout(uploadUrl, {
        method: 'POST',
        headers: {
          'apikey': ONBOARDING_CONFIG.publishableKey,
          'Authorization': `Bearer ${ONBOARDING_CONFIG.publishableKey}`,
          'Content-Type': contentType,
          'x-upsert': 'false'
        },
        body: file
      });
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 408)) break;
    } catch (e) {
      lastErr = e;
    }
    if (attempt < 2) await new Promise(r => setTimeout(r, 450));
  }

  if (!res || !res.ok) {
    const errText = res ? await res.text().catch(() => '') : (lastErr?.message || 'Timeout');
    throw new Error(`Could not upload ${prefix} photo to cloud storage (${res ? 'HTTP ' + res.status : errText}${res && errText ? ': ' + errText.slice(0, 120) : ''}). Please retry.`);
  }

  const publicUrl = `${supabaseBase}/storage/v1/object/public/${bucket}/${cleanName}`;
  if (photoUploader?.state?.[prefix]) {
    photoUploader.state[prefix].uploadedUrl = publicUrl;
    photoUploader.state[prefix].dataUrl = publicUrl;
  }
  return publicUrl;
}

async function uploadAudioToSupabase(blobOrFile, prefix = 'custom-song') {
  if (!blobOrFile) return '';
  if (typeof blobOrFile === 'string') {
    const trimmed = blobOrFile.trim();
    if (/^(https?:\/\/|\.\.\/music\/|\.\/music\/|\/music\/)/i.test(trimmed)) return trimmed;
    return '';
  }

  const supabaseBase = String(
    ONBOARDING_CONFIG.supabaseUrl
    || (ONBOARDING_CONFIG.onboardingEndpoint ? ONBOARDING_CONFIG.onboardingEndpoint.split('/functions/')[0] : '')
  ).replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  const bucket = 'wedding-music';
  const scope = getOnboardUploadScope();
  const nameMatch = String(blobOrFile.name || '').match(/\.(mp3|m4a|aac|wav|ogg)$/i);
  const extFromName = nameMatch ? nameMatch[1].toLowerCase() : '';
  const typeLower = String(blobOrFile.type || '').toLowerCase();
  const ext = extFromName
    || (typeLower.includes('wav') ? 'wav' : typeLower.includes('ogg') ? 'ogg' : typeLower.includes('mp4') || typeLower.includes('m4a') ? 'm4a' : typeLower.includes('aac') ? 'aac' : 'mp3');
  const contentType = blobOrFile.type || (ext === 'wav' ? 'audio/wav' : ext === 'ogg' ? 'audio/ogg' : ext === 'm4a' ? 'audio/mp4' : ext === 'aac' ? 'audio/aac' : 'audio/mpeg');
  const cleanName = `${scope}/${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const uploadUrl = `${supabaseBase}/storage/v1/object/${bucket}/${cleanName}`;

  let res = null;
  let lastErr = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      res = await fetchUploadWithTimeout(uploadUrl, {
        method: 'POST',
        headers: {
          'apikey': ONBOARDING_CONFIG.publishableKey,
          'Authorization': `Bearer ${ONBOARDING_CONFIG.publishableKey}`,
          'Content-Type': contentType,
          'x-upsert': 'false'
        },
        body: blobOrFile
      });
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 408)) break;
    } catch (e) {
      lastErr = e;
    }
    if (attempt < 2) await new Promise(r => setTimeout(r, 450));
  }

  if (!res || !res.ok) {
    const errText = res ? await res.text().catch(() => '') : (lastErr?.message || 'Timeout');
    throw new Error(`Could not upload custom song to cloud storage (${res ? 'HTTP ' + res.status : errText}${res && errText ? ': ' + errText.slice(0, 120) : ''}). Please retry.`);
  }

  return `${supabaseBase}/storage/v1/object/public/${bucket}/${cleanName}`;
}

async function syncOrderMediaToDatabase(supabaseBase, orderRef, accessToken, media = {}) {
  const normalizedRef = normalizeOrderReference(orderRef);
  if (!normalizedRef || !supabaseBase) {
    return { ok: false, skipped: true, status: 0, error: 'Missing order reference or server URL.' };
  }

  const cleanImage = val => {
    const s = typeof val === 'string' ? val.trim() : '';
    return /^https?:\/\//i.test(s) ? s : '';
  };
  const cleanMusic = val => {
    const s = typeof val === 'string' ? val.trim() : '';
    return /^(https?:\/\/|\.\.\/music\/|\.\/music\/|\/music\/)/i.test(s) ? s : '';
  };

  const cleanAddr = val => {
    const s = typeof val === 'string' ? val.trim().slice(0, 250) : '';
    return s;
  };

  const payload = {
    groom_photo: cleanImage(media.groom_photo),
    bride_photo: cleanImage(media.bride_photo),
    couple_photo: cleanImage(media.couple_photo),
    venue_photo: cleanImage(media.venue_photo),
    landing_background: cleanImage(media.landing_background || media.page_background),
    music_url: cleanMusic(media.music_url),
    music_title: typeof media.music_title === 'string' ? media.music_title.trim() : '',
    bride_address: cleanAddr(media.bride_address),
    groom_address: cleanAddr(media.groom_address)
  };
  const hasAnyMedia = Boolean(
    payload.groom_photo || payload.bride_photo || payload.couple_photo ||
    payload.venue_photo || payload.landing_background || payload.music_url ||
    payload.bride_address || payload.groom_address
  );
  if (!hasAnyMedia) return { ok: true, skipped: true };

  const base = String(supabaseBase).replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  const body = JSON.stringify({
    p_order_reference: normalizedRef,
    p_media: payload,
    p_access_token: String(accessToken || '')
  });

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(`${base}/rest/v1/rpc/save_order_media`, {
        method: 'POST',
        headers: {
          'apikey': ONBOARDING_CONFIG.publishableKey,
          'Authorization': `Bearer ${ONBOARDING_CONFIG.publishableKey}`,
          'Content-Type': 'application/json'
        },
        body,
        cache: 'no-store'
      });
      if (res.ok) {
        return { ok: true, skipped: false, status: res.status };
      }
      const errText = await res.text().catch(() => '');
      console.error('[Onboard] save_order_media failed', res.status, errText);
      // Do not retry non-transient 4xx errors (e.g. 404 PGRST202 / 400 validation)
      if (res.status >= 400 && res.status < 500 && res.status !== 408) {
        return { ok: false, skipped: false, status: res.status, error: errText || `HTTP ${res.status}` };
      }
      if (attempt < 2) {
        await new Promise(r => setTimeout(r, 400));
        continue;
      }
      return { ok: false, skipped: false, status: res.status, error: errText || `HTTP ${res.status}` };
    } catch (err) {
      console.error('[Onboard] save_order_media network error:', err?.message || err);
      if (attempt < 2) {
        await new Promise(r => setTimeout(r, 400));
        continue;
      }
      return { ok: false, skipped: false, status: 0, error: err?.message || 'Network error' };
    }
  }
  return { ok: false, skipped: false, status: 0, error: 'Media save failed.' };
}

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));

// ── Wedding Invitation Music Engine & Picker ──────────────────────────
const MP_TRACKS = [
  { id: 'raataan-lambiyan', title: 'Raataan Lambiyan', sub: 'Shershaah · soft and warm',        src: '../music/raataan-lambiyan.mp3' },
  { id: 'tere-vaaste',      title: 'Tere Vaaste',      sub: 'Zara Hatke Zara Bachke · sweet',   src: '../music/tere-vaaste.mp3' },
  { id: 'din-shagna-da',    title: 'Din Shagna Da',    sub: 'Phillauri · wedding classic',      src: '../music/din-shagna-da.mp3' },
  { id: 'kabira-encore',    title: 'Kabira (Encore)',  sub: 'Yeh Jawaani Hai Deewani · emotional', src: '../music/kabira-encore.mp3' },
  { id: 'piya-ghar-aavenge',title: 'Piya Ghar Aavenge',sub: 'Folk · warm and traditional',      src: '../music/piya-ghar-aavenge.mp3' },
  { id: 'aaj-se-teri',      title: 'Aaj Se Teri',      sub: 'Padman · romantic',                src: '../music/aaj-se-teri.mp3' },
  { id: 'tere-dware',       title: 'Tere Dware Pe Aayi Baraat', sub: 'Baraat · festive',        src: '../music/tere-dware-pe-aayi-baraat.mp3' },
  { id: 'flute',            title: 'Flute',            sub: 'Instrumental · calm',              src: '../music/flute.mp3' },
  { id: 'instrumental-1',   title: 'Instrumental 1',   sub: 'Instrumental',                     src: '../music/instrumental-1.mp3' },
  { id: 'instrumental-2',   title: 'Instrumental 2',   sub: 'Instrumental',                     src: '../music/instrumental-2.mp3' }
];

const MP_UPLOAD_ENDPOINT = '/api/music';
const MP_MAX_INPUT = 1024 * 1024; // 1 MB
const MP_TARGET_KB = 200;
const MP_MAX_SECONDS = 40;

const ICON_PLAY = '<svg viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 14 14"><path d="M2.5 1.5h3v11h-3zM8.5 1.5h3v11h-3z"/></svg>';

let selectedMusic = null; // { id, title, sub, src, type }
let mpTracks = MP_TRACKS.slice();
let mpSelId = null;
let mpUpload = null;
let mpAudio = new Audio();
let mpPlayingId = null;

function updateSelectedMusicUi() {
  const card = document.getElementById('selected-music-card');
  const openBtn = document.getElementById('open-music-picker-btn');
  const titleEl = document.getElementById('selected-music-title');
  const subEl = document.getElementById('selected-music-sub');
  const idInput = document.getElementById('input-music-id');
  const titleInput = document.getElementById('input-music-title');
  const urlInput = document.getElementById('input-music-url');

  if (selectedMusic && selectedMusic.id) {
    if (card) card.style.display = 'flex';
    if (openBtn) openBtn.style.display = 'none';
    if (titleEl) titleEl.textContent = selectedMusic.title;
    if (subEl) subEl.textContent = selectedMusic.sub || 'Selected wedding soundtrack';
    if (idInput) idInput.value = selectedMusic.id;
    if (titleInput) titleInput.value = selectedMusic.title;
    if (urlInput) urlInput.value = selectedMusic.src;
  } else {
    if (card) card.style.display = 'none';
    if (openBtn) {
      openBtn.style.display = 'inline-flex';
      openBtn.textContent = '♪ Select your Music';
    }
    if (idInput) idInput.value = '';
    if (titleInput) titleInput.value = '';
    if (urlInput) urlInput.value = '';
  }
}

function renderMpList() {
  const list = document.getElementById('mpList');
  if (!list) return;
  list.innerHTML = '';
  const allTracks = mpUpload ? [mpUpload.track, ...mpTracks] : mpTracks;
  allTracks.forEach(t => {
    const row = document.createElement('div');
    row.className = 'mp-row' + (t.id === mpSelId ? ' sel' : '');
    row.setAttribute('role', 'radio');
    row.setAttribute('aria-checked', t.id === mpSelId);
    row.tabIndex = 0;
    row.innerHTML = `
      <button type="button" class="mp-play" aria-label="Play ${escapeHtml(t.title)}">${mpPlayingId === t.id ? ICON_PAUSE : ICON_PLAY}</button>
      <div class="mp-txt"><b>${escapeHtml(t.title)}</b><span>${escapeHtml(t.sub || '')}</span></div>
      <div class="mp-dot"></div>
    `;
    const playBtn = row.querySelector('.mp-play');
    playBtn.onclick = e => {
      e.stopPropagation();
      toggleMpAudio(t);
    };
    row.onclick = () => {
      mpSelId = t.id;
      const saveBtn = document.getElementById('mpSave');
      if (saveBtn) saveBtn.disabled = false;
      renderMpList();
    };
    row.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        row.click();
      }
    };
    list.appendChild(row);
  });
}

function toggleMpAudio(t) {
  if (mpPlayingId === t.id) {
    mpAudio.pause();
    mpPlayingId = null;
    return renderMpList();
  }
  mpAudio.src = t.src;
  const p = mpAudio.play();
  if (p && typeof p.catch === 'function') p.catch(() => {});
  mpPlayingId = t.id;
  renderMpList();
}
mpAudio.onended = () => {
  mpPlayingId = null;
  renderMpList();
};

function stopMpAudio() {
  try {
    mpAudio.pause();
  } catch (_) {}
  mpPlayingId = null;
}

function openMpModal() {
  const modal = document.getElementById('mpBack');
  if (!modal) return;
  modal.style.display = 'flex';
  modal.classList.add('on');
  mpSelId = selectedMusic ? selectedMusic.id : null;
  const saveBtn = document.getElementById('mpSave');
  if (saveBtn) saveBtn.disabled = !mpSelId;
  renderMpList();
  const closeBtn = document.getElementById('mpClose');
  if (closeBtn) closeBtn.focus();
}

function closeMpModal() {
  stopMpAudio();
  const modal = document.getElementById('mpBack');
  if (!modal) return;
  modal.classList.remove('on');
  modal.style.display = 'none';
  renderMpList();
}

function setMpMsg(text, isErr = false) {
  const m = document.getElementById('mpMsg');
  if (!m) return;
  m.textContent = text;
  m.className = 'mp-msg' + (isErr ? ' err' : '');
}

function loadLameJs() {
  return new Promise((resolve, reject) => {
    if (window.lamejs) return resolve(window.lamejs);
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js';
    s.onload = () => resolve(window.lamejs);
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function compressMpAudio(file) {
  await loadLameJs();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  const buf = await ctx.decodeAudioData(await file.arrayBuffer());
  ctx.close();

  const RATE = 22050;
  const secs = Math.min(buf.duration, MP_MAX_SECONDS);
  const frames = Math.floor(secs * RATE);
  const off = new OfflineAudioContext(1, frames, RATE);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start(0);

  const pcm = (await off.startRendering()).getChannelData(0);
  const fade = Math.min(2 * RATE, frames);
  const i16 = new Int16Array(frames);
  for (let i = 0; i < frames; i++) {
    let v = pcm[i];
    if (i > frames - fade) v *= (frames - i) / fade;
    i16[i] = Math.max(-1, Math.min(1, v)) * 32767;
  }
  const kbps = Math.max(24, Math.min(64, Math.floor(MP_TARGET_KB * 1024 * 8 / secs / 1000)));
  const enc = new window.lamejs.Mp3Encoder(1, RATE, kbps);
  const out = [];
  for (let i = 0; i < i16.length; i += 1152) {
    const c = enc.encodeBuffer(i16.subarray(i, i + 1152));
    if (c.length) out.push(c);
  }
  const end = enc.flush();
  if (end.length) out.push(end);
  return new Blob(out, { type: 'audio/mpeg' });
}

function initMusicPicker() {
  const openBtn = document.getElementById('open-music-picker-btn');
  const changeBtn = document.getElementById('change-music-btn');
  const removeBtn = document.getElementById('remove-music-btn');
  const closeBtn = document.getElementById('mpClose');
  const skipBtn = document.getElementById('mpSkip');
  const saveBtn = document.getElementById('mpSave');
  const modalBack = document.getElementById('mpBack');
  const upBtn = document.getElementById('mpUpBtn');
  const fileInput = document.getElementById('mpFile');

  if (openBtn) openBtn.onclick = openMpModal;
  if (changeBtn) changeBtn.onclick = openMpModal;
  if (closeBtn) closeBtn.onclick = closeMpModal;
  if (modalBack) {
    modalBack.onclick = e => {
      if (e.target === modalBack) closeMpModal();
    };
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modalBack && modalBack.classList.contains('on')) {
      closeMpModal();
    }
  });

  if (removeBtn) {
    removeBtn.onclick = () => {
      selectedMusic = null;
      mpSelId = null;
      try {
        localStorage.removeItem('wedding-music-url');
        localStorage.removeItem('wedding-music-title');
        localStorage.removeItem('wedding-music-id');
        sessionStorage.removeItem('wedding-music-url');
      } catch (_) {}
      updateSelectedMusicUi();
    };
  }

  if (skipBtn) {
    skipBtn.onclick = () => {
      selectedMusic = null;
      mpSelId = null;
      try {
        localStorage.removeItem('wedding-music-url');
        localStorage.removeItem('wedding-music-title');
        localStorage.removeItem('wedding-music-id');
        sessionStorage.removeItem('wedding-music-url');
      } catch (_) {}
      updateSelectedMusicUi();
      closeMpModal();
    };
  }

  if (upBtn && fileInput) {
    upBtn.onclick = () => fileInput.click();
    fileInput.onchange = async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|wav|ogg)$/i.test(f.name)) {
        return setMpMsg('Please choose an audio file (MP3, M4A, AAC, WAV or OGG).', true);
      }
      if (f.size > MP_MAX_INPUT) {
        return setMpMsg(`That file is ${(f.size / 1048576).toFixed(1)} MB. Please choose a song under 1 MB.`, true);
      }
      upBtn.disabled = true;
      setMpMsg('Preparing and optimizing your song…');

      let blob = null;
      let usedFallbackOriginal = false;
      try {
        blob = await compressMpAudio(f);
      } catch (err) {
        console.warn('Audio compression skipped, using original audio file:', err?.message || err);
        if (f.size <= MP_MAX_INPUT) {
          blob = f;
          usedFallbackOriginal = true;
        }
      }

      if (blob) {
        if (mpUpload && mpUpload.url) URL.revokeObjectURL(mpUpload.url);
        const url = URL.createObjectURL(blob);
        const cleanTitle = f.name.replace(/\.[^.]+$/, '');
        mpUpload = {
          blob,
          url,
          track: {
            id: 'upload',
            title: cleanTitle,
            sub: 'Your song · ' + Math.round(blob.size / 1024) + ' KB',
            src: url,
            type: 'upload'
          }
        };
        mpSelId = 'upload';
        if (saveBtn) saveBtn.disabled = false;
        renderMpList();
        setMpMsg(
          usedFallbackOriginal
            ? `Ready: ${(blob.size / 1024).toFixed(0)} KB audio file attached.`
            : `Optimized: ${(f.size / 1024).toFixed(0)} KB reduced to ${Math.round(blob.size / 1024)} KB.`
        );
      } else {
        setMpMsg('We could not read that file. Try another MP3 or WAV.', true);
      }
      upBtn.disabled = false;
    };
  }

  if (saveBtn) {
    saveBtn.onclick = async () => {
      stopMpAudio();
      if (mpSelId === 'upload' && mpUpload) {
        let finalSrc = '';
        saveBtn.disabled = true;
        setMpMsg('Uploading your song to cloud storage…');

        try {
          finalSrc = await uploadAudioToSupabase(mpUpload.blob, 'custom-song');
        } catch (uploadErr) {
          console.error('[Onboard] Audio cloud upload failed:', uploadErr);
          setMpMsg(uploadErr?.message || 'Could not upload song to cloud storage. Please try again.', true);
          saveBtn.disabled = false;
          return;
        }

        if (!finalSrc || !/^https?:\/\//i.test(finalSrc)) {
          setMpMsg('Could not upload song to cloud storage. Please try again.', true);
          saveBtn.disabled = false;
          return;
        }

        selectedMusic = {
          id: 'custom-upload',
          title: mpUpload.track.title,
          sub: 'Custom uploaded song (Cloud)',
          src: finalSrc,
          blob: null,
          type: 'upload'
        };
      } else {
        const found = mpTracks.find(t => t.id === mpSelId);
        if (found) {
          selectedMusic = { ...found, type: 'preset' };
        } else {
          selectedMusic = null;
        }
      }

      if (selectedMusic) {
        try {
          localStorage.setItem('wedding-music-url', selectedMusic.src);
          localStorage.setItem('wedding-music-title', selectedMusic.title);
          localStorage.setItem('wedding-music-id', selectedMusic.id);
          sessionStorage.setItem('wedding-music-url', selectedMusic.src);
          sessionStorage.setItem('wedding-music-title', selectedMusic.title);
        } catch (_) {}
      }

      updateSelectedMusicUi();
      closeMpModal();
    };
  }

  // Restore saved music if present
  try {
    const savedUrl = localStorage.getItem('wedding-music-url') || sessionStorage.getItem('wedding-music-url');
    const savedTitle = localStorage.getItem('wedding-music-title') || sessionStorage.getItem('wedding-music-title');
    const savedId = localStorage.getItem('wedding-music-id') || sessionStorage.getItem('wedding-music-id');
    if (savedUrl && savedTitle) {
      selectedMusic = {
        id: savedId || 'saved-song',
        title: savedTitle,
        sub: 'Selected wedding soundtrack',
        src: savedUrl,
        type: savedId === 'custom-upload' ? 'upload' : 'preset'
      };
      updateSelectedMusicUi();
    }
  } catch (_) {}
}

// ── Time helpers (12h AM/PM <-> 24h HH:MM) ──────────────────────────────────
function to12h(time24) {
  if (!time24 || !/^\d{2}:\d{2}$/.test(time24)) return { hour12: '', minute: '', ampm: '' };
  let [h, m] = time24.split(':').map(Number);
  const ampm = h < 12 ? 'AM' : 'PM';
  h = h % 12 || 12;
  return { hour12: String(h).padStart(2, '0'), minute: String(m).padStart(2, '0'), ampm };
}
function to24h(hour12, minute, ampm) {
  const h = parseInt(hour12, 10);
  const m = parseInt(minute, 10);
  if (!hour12 || !minute || !ampm || isNaN(h) || isNaN(m)) return '';
  const h24 = ampm === 'PM' ? (h === 12 ? 12 : h + 12) : (h === 12 ? 0 : h);
  return String(h24).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
function buildTimePicker12h(value, prefix, eventIndex) {
  const t = to12h(value);
  const di = eventIndex !== undefined ? 'data-event-index="' + eventIndex + '"' : '';
  const ho = ['','01','02','03','04','05','06','07','08','09','10','11','12'].map(function(v) {
    return '<option value="' + v + '"' + (t.hour12 === v ? ' selected' : '') + '>' + (v === '' ? 'HH' : parseInt(v, 10)) + '</option>';
  }).join('');
  const mo = ['','00','15','30','45'].map(function(v) {
    return '<option value="' + v + '"' + (t.minute === v ? ' selected' : '') + '>' + (v === '' ? 'MM' : v) + '</option>';
  }).join('');
  const ao = ['','AM','PM'].map(function(v) {
    return '<option value="' + v + '"' + (t.ampm === v ? ' selected' : '') + '>' + (v === '' ? 'AM/PM' : v) + '</option>';
  }).join('');
  return '<div class="time-picker-row" data-time-prefix="' + prefix + '" ' + di + '>' +
    '<select class="time-part" data-time-part="hour" data-time-prefix="' + prefix + '" ' + di + '>' + ho + '</select>' +
    '<span class="time-sep">:</span>' +
    '<select class="time-part" data-time-part="minute" data-time-prefix="' + prefix + '" ' + di + '>' + mo + '</select>' +
    '<select class="time-part time-ampm" data-time-part="ampm" data-time-prefix="' + prefix + '" ' + di + '>' + ao + '</select>' +
    '</div>';
}


function checkIsPaymentVerified(paymentStatus, advanceVerifiedPaise = 0, orderStatus = '', isVerifiedFlag = false) {
  if (isVerifiedFlag === true) return true;
  const p = String(paymentStatus || '').trim().toLowerCase();
  const o = String(orderStatus || '').trim().toLowerCase();
  if (['confirmed', 'active', 'delivered'].includes(o)) return true;
  if (Number(advanceVerifiedPaise) > 0) return true;
  if (p.includes('reject')) return false;
  if (['paid', 'partially paid', 'verified', 'settled', 'confirmed'].includes(p)) return true;
  return false;
}

function applyPaymentStatusState(paymentStatus, advanceVerifiedPaise = 0, orderStatus = '', isVerifiedFlag = false) {
  const isVerified = checkIsPaymentVerified(paymentStatus, advanceVerifiedPaise, orderStatus, isVerifiedFlag);
  const paymentEl = document.getElementById('success-payment');
  const dashboardLink = document.getElementById('dashboard-link');
  const previewLink = document.getElementById('preview-invitation-link');
  const linkIcon = document.getElementById('dashboard-link-icon');
  const linkText = document.getElementById('dashboard-link-text');
  const pendingNotice = document.getElementById('payment-pending-notice');
  const verifiedNotice = document.getElementById('payment-verified-notice');
  const finePrint = document.getElementById('dashboard-fine-print');
  const refreshMsg = document.getElementById('refresh-status-msg');

  const displayStatus = paymentStatus || (isVerified ? 'Paid' : 'Pending Verification');

  if (paymentEl) {
    paymentEl.innerHTML = isVerified
      ? '<span class="badge-status badge-verified">✓ ' + escapeHtml(displayStatus) + '</span>'
      : '<span class="badge-status badge-pending">⏱ ' + escapeHtml(displayStatus) + '</span>';
  }

  if (isVerified) {
    if (dashboardLink) {
      dashboardLink.classList.remove('is-disabled');
      dashboardLink.setAttribute('aria-disabled', 'false');
      dashboardLink.href = '../dashboard/?order=' + encodeURIComponent(currentOrderReference) + '&token=' + encodeURIComponent(currentDashboardToken);
    }
    if (previewLink) {
      previewLink.hidden = false;
      previewLink.classList.remove('is-disabled');
      previewLink.setAttribute('aria-disabled', 'false');
      previewLink.href = '../share.html?order=' + encodeURIComponent(currentOrderReference);
    }
    if (linkIcon) linkIcon.textContent = '➔';
    if (linkText) linkText.textContent = 'Open Secure Dashboard';
    if (pendingNotice) pendingNotice.hidden = true;
    if (verifiedNotice) verifiedNotice.hidden = false;
    if (finePrint) finePrint.hidden = false;
  } else {
    if (dashboardLink) {
      dashboardLink.classList.add('is-disabled');
      dashboardLink.setAttribute('aria-disabled', 'true');
      dashboardLink.href = 'javascript:void(0)';
    }
    if (previewLink) {
      previewLink.hidden = true;
      previewLink.classList.add('is-disabled');
      previewLink.setAttribute('aria-disabled', 'true');
      previewLink.href = 'javascript:void(0)';
    }
    if (linkIcon) linkIcon.textContent = '🔒';
    if (linkText) linkText.textContent = 'Open Secure Dashboard (Pending Verification)';
    if (pendingNotice) pendingNotice.hidden = false;
    if (verifiedNotice) verifiedNotice.hidden = true;
    if (finePrint) finePrint.hidden = true;
  }
}
function showError(message, fieldErrors = {}) {
  const fieldMessages = Object.values(fieldErrors).filter(fieldMessage => !message.includes(fieldMessage));
  errorBox.textContent = [message, ...fieldMessages].filter(Boolean).join(' ');
  errorBox.hidden = !message;
  for (const control of form.querySelectorAll('[name]')) {
    const invalid = Boolean(fieldErrors[control.name]);
    control.setAttribute('aria-invalid', String(invalid));
  }
  for (const control of eventList.querySelectorAll('[data-event-field]')) {
    const key = `event_${control.dataset.eventIndex}_${control.dataset.eventField}`;
    control.setAttribute('aria-invalid', String(Boolean(fieldErrors[key])));
  }
  const firstError = Object.keys(fieldErrors)[0];
  if (firstError) {
    const eventMatch = firstError.match(/^event_(\d+)_(name|date|time)$/);
    const control = eventMatch
      ? eventList.querySelector(`[data-event-index="${eventMatch[1]}"][data-event-field="${eventMatch[2]}"]`)
      : firstError === 'events'
        ? document.getElementById('add-event')
        : form.elements[firstError];
    control?.focus();
  }
}

function renderStep({ focus = true } = {}) {
  steps.forEach((step, index) => { step.hidden = index !== currentStep; });
  document.querySelectorAll('[data-progress]').forEach(item => {
    const index = Number(item.dataset.progress);
    item.classList.toggle('active', index === currentStep);
    item.classList.toggle('complete', index < currentStep);
    if (index === currentStep) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
  document.getElementById('step-count').textContent = `Step ${currentStep + 1} of ${steps.length}`;
  backButton.hidden = currentStep === 0;
  nextButton.hidden = currentStep === steps.length - 1;
  submitButton.hidden = currentStep !== steps.length - 1;
  submitButton.textContent = cashRequestMode ? 'Send cash quote request' : 'Create my order';
  if (currentStep === 3) updateReview();
  if (currentStep === 2) {
    updatePaymentPanel();
    updateConfigurationWarnings();
    if (cashRequestMode) document.getElementById('cash-fallback').hidden = false;
  }
  syncNavigationAvailability();
  syncSubmitAvailability();
  showError('');
  if (focus) {
    const heading = steps[currentStep].querySelector('h3');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    }
  }
}

function getTodayIsoString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function resolveEventThumbSrc(imgVal, eventName = '') {
  const raw = String(imgVal || '').trim();
  const cleanName = String(eventName || '').trim();
  if (raw && (/^https?:\/\//i.test(raw) || raw.startsWith('data:image/'))) {
    return raw;
  }
  if (cleanName) {
    return `../assets/${getEventImage(cleanName)}`;
  }
  if (!raw) return '../assets/reception.webp';
  if (raw.startsWith('../assets/')) return raw;
  if (/^\.?\/?assets\//i.test(raw)) return `../assets/${raw.replace(/^\.?\/?assets\//i, '')}`;
  return `../assets/${raw}`;
}

function renderEvents() {
  if (!eventRows.length) {
    eventList.innerHTML = '<p class="event-empty">No programme events yet. Add at least one event to continue.</p>';
    return;
  }
  const minDate = getTodayIsoString();
  eventList.innerHTML = eventRows.map((event, index) => {
    const curName = (event.event_name || '').trim();
    const isCustom = Boolean(curName && !STANDARDIZED_EVENTS.some(se => se.name.toLowerCase() === curName.toLowerCase()));
    const thumbSrc = resolveEventThumbSrc(event.image, curName);

    const options = [
      '<option value="">-- Select Event Name --</option>',
      ...STANDARDIZED_EVENTS.map(se => {
        const sel = se.name.toLowerCase() === curName.toLowerCase() ? ' selected' : '';
        const optionText = se.label || se.name;
        return `<option value="${escapeHtml(se.name)}"${sel}>${escapeHtml(optionText)} (${escapeHtml(se.tradition)})</option>`;
      }),
      `<option value="__custom__"${isCustom ? ' selected' : ''}>✍ Custom Type / Enter Your Own...</option>`
    ].join('');

    return `
    <article class="event-card" data-event-card="${index}">
      <div class="event-card-head">
        <div class="event-select-wrap">
          <select class="event-dropdown" aria-label="Event ${index + 1} type" data-event-index="${index}" data-event-field="select_name" required>
            ${options}
          </select>
          <input class="event-custom-input" aria-label="Custom event name" data-event-index="${index}" data-event-field="custom_name" value="${isCustom ? escapeHtml(curName) : ''}" maxlength="100" placeholder="Enter custom ceremony name..." ${isCustom ? '' : 'style="display:none;"'}>
        </div>
        <div class="event-thumb-preview" title="Linked ceremony image">
          <img src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(curName || 'Ceremony')} preview" class="event-thumb-img" onerror="this.onerror=null;this.src='../assets/reception.webp'">
        </div>
        <button type="button" class="event-action" data-move="${index}" data-direction="-1" aria-label="Move event up" ${index === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" class="event-action" data-move="${index}" data-direction="1" aria-label="Move event down" ${index === eventRows.length - 1 ? 'disabled' : ''}>↓</button>
        <button type="button" class="event-action" data-remove="${index}" aria-label="Remove event">Remove</button>
      </div>
      <div class="event-fields">
        <label class="field">Date<input type="date" min="${minDate}" data-event-index="${index}" data-event-field="date" value="${escapeHtml(event.event_date)}" required></label>
        <label class="field">Time${buildTimePicker12h(event.event_time, `event-time`, index)}</label>
        <label class="field field-wide">Notes<input data-event-index="${index}" data-event-field="note" value="${escapeHtml(event.note)}" maxlength="500" placeholder="Optional notes"></label>
      </div>
    </article>`;
  }).join('');
}

function readEventInputs() {
  eventRows = eventRows.map((event, index) => {
    const selectEl = eventList.querySelector(`[data-event-index="${index}"][data-event-field="select_name"]`);
    const customEl = eventList.querySelector(`[data-event-index="${index}"][data-event-field="custom_name"]`);
    const selVal = selectEl?.value ?? '';
    const nameVal = selVal === '__custom__' ? (customEl?.value.trim() || '') : selVal;
    const getValue = field => eventList.querySelector(`[data-event-index="${index}"][data-event-field="${field}"]`)?.value ?? '';
    const getTimePart = part => eventList.querySelector(`[data-time-prefix="event-time"][data-event-index="${index}"][data-time-part="${part}"]`)?.value ?? '';
    const eventTime24 = to24h(getTimePart('hour'), getTimePart('minute'), getTimePart('ampm')) || event.event_time || '';
    const finalName = nameVal || event.event_name;
    const eventImg = getEventImage(finalName);

    return {
      event_name: finalName,
      event_date: getValue('date') || event.event_date,
      event_time: eventTime24,
      note: getValue('note'),
      image: eventImg
    };
  });
}

function calculatePackagePricing(item) {
  if (!item) return null;
  let globalDiscount = item.discount_paise || 0;
  let promoDiscount = 0;
  if (appliedPromo && appliedPromo.valid) {
    promoDiscount = appliedPromo.promo_discount_paise || 0;
    if (!appliedPromo.is_stackable) {
      globalDiscount = 0;
    }
  }
  const totalDiscount = globalDiscount + promoDiscount;
  const netPayable = Math.max(0, item.list_price_paise - totalDiscount);
  const advanceExpected = Math.min(item.advance_paise, netPayable);
  const balance = Math.max(0, netPayable - advanceExpected);
  return {
    list_price_paise: item.list_price_paise,
    global_discount_paise: globalDiscount,
    promo_discount_paise: promoDiscount,
    total_discount_paise: totalDiscount,
    net_payable_paise: netPayable,
    advance_paise: advanceExpected,
    balance_paise: balance
  };
}

function renderPackageChoices() {
  if (!packages || !packages.length) {
    packages = [
      {
        code: 'standard',
        name: 'Standard Package',
        list_price_paise: 400000,
        discount_paise: 100000,
        advance_paise: 150000,
        features: ['Personalized Invite Links', 'RSVP Tracking', 'Google Maps Integration']
      },
      {
        code: 'premium',
        name: 'Royal Arch Premium',
        list_price_paise: 600000,
        discount_paise: 0,
        advance_paise: 300000,
        features: ['Custom Themes & Audio', 'Full 5-Day Event Timeline', 'Dedicated Support']
      }
    ];
  }
  document.getElementById('cash-fallback').hidden = true;
  const checkedRadio = form.querySelector('input[name="package_code"]:checked');
  const previousChoice = checkedRadio ? checkedRadio.value : form.elements.package_code?.value;
  packageList.innerHTML = packages.map((item, index) => {
    const pricing = calculatePackagePricing(item);
    const features = Array.isArray(item.features)
      ? `<ul>${item.features.map(feature => `<li>${escapeHtml(feature)}</li>`).join('')}</ul>`
      : '';
    const promoBadge = (appliedPromo && appliedPromo.valid)
      ? `<span class="promo-applied-tag">Promo: -${formatINR(pricing.promo_discount_paise)}</span>`
      : '';
    const isChecked = (previousChoice && item.code === previousChoice) || (!previousChoice && index === 0);
    return `<label class="package-card">
      <input type="radio" name="package_code" value="${escapeHtml(item.code)}" ${isChecked ? 'checked' : ''}>
      <span class="package-copy">
        <b>${escapeHtml(item.name || item.display_name || item.code)} ${promoBadge}</b>
        <span class="package-price">${formatINR(pricing.net_payable_paise)}</span>
        <small>List ${formatINR(pricing.list_price_paise)} · Advance ${formatINR(pricing.advance_paise)}</small>
        <small>Discount ${formatINR(pricing.total_discount_paise)} · Balance ${formatINR(pricing.balance_paise)}</small>
        ${features}
      </span>
    </label>`;
  }).join('');

  if (!form.querySelector('input[name="package_code"]:checked')) {
    const firstRadio = form.querySelector('input[name="package_code"]');
    if (firstRadio) firstRadio.checked = true;
  }
  syncSubmitAvailability();
}

function renderThemePreview() {
  const theme = themes.find(item => item.theme_name === form.elements.theme_name.value);
  const preview = document.getElementById('theme-preview');
  if (!theme) {
    preview.textContent = 'Choose a palette to preview its colours.';
    return;
  }
  const colors = [theme.primary_color, theme.primary_dark_color, theme.accent_color, theme.paper_top_color, theme.paper_bottom_color, theme.text_color]
    .filter(color => /^#[\da-f]{6}$/i.test(String(color || '')));
  preview.replaceChildren(document.createTextNode(`${theme.label || theme.theme_name} palette `));
  for (const color of colors) {
    const swatch = document.createElement('span');
    swatch.className = 'theme-swatch';
    swatch.style.backgroundColor = color;
    swatch.setAttribute('aria-label', color);
    preview.append(swatch);
  }
}

function updateTemplatePreview() {
  const select = form.elements.template_style;
  const link = document.getElementById('template-preview-link');
  if (link && select) {
    const val = select.value || 'template-02';
    link.href = `../studio.html#${encodeURIComponent(val)}`;
    link.textContent = `👁 Preview ${val} ↗`;
  }
  toggleTemplate15BackgroundUploads();
}

function toggleTemplate15BackgroundUploads() {
  const section = document.getElementById('template-15-bg-section');
  if (!section) return;
  const isT15 = (form?.elements?.template_style?.value === 'template-15');
  section.hidden = !isT15;
}

function renderDesignChoices(styles, availableThemes, warning = '') {
  themes = availableThemes;
  const styleMap = new Map();
  DEFAULT_STYLES.forEach(s => styleMap.set(s.template_id, s));
  if (Array.isArray(styles)) {
    styles.forEach(s => {
      if (s && s.template_id) styleMap.set(s.template_id, s);
    });
  }
  const allStyles = Array.from(styleMap.values());
  form.elements.template_style.innerHTML = '<option value="">Choose a style</option>' + allStyles
    .map(style => `<option value="${escapeHtml(style.template_id)}">${escapeHtml(style.template_id)} · ${escapeHtml(style.style_name)}</option>`).join('');
  form.elements.theme_name.innerHTML = '<option value="">Choose a theme</option>' + themes
    .map(theme => `<option value="${escapeHtml(theme.theme_name)}">${escapeHtml(theme.label || theme.theme_name)}</option>`).join('');
  const urlParams = new URLSearchParams(window.location.search);
  const requestedTemplate = (urlParams.get('template') || localStorage.getItem('selected_invitation_template') || '').trim();
  const requestedTheme = (urlParams.get('theme') || urlParams.get('color') || localStorage.getItem('selected_invitation_theme') || '').trim();

  let defaultTemplate = 'template-02';
  if (requestedTemplate) {
    const match = allStyles.find(s => s.template_id.toLowerCase() === requestedTemplate.toLowerCase())
      || (requestedTemplate.includes('crimson') || requestedTemplate.includes('alta') ? allStyles.find(s => s.template_id === 'template-06') : null)
      || (requestedTemplate.includes('noor') || requestedTemplate.includes('muslim') ? allStyles.find(s => s.template_id === 'template-04') : null)
      || (requestedTemplate.includes('anand') || requestedTemplate.includes('sikh') ? allStyles.find(s => s.template_id === 'template-05') : null)
      || (requestedTemplate.includes('noir') || requestedTemplate.includes('royal') ? allStyles.find(s => s.template_id === 'template-01') : null);
    if (match) defaultTemplate = match.template_id;
  }

  let defaultTheme = 'maroon';
  if (requestedTheme) {
    const matchTheme = themes.find(t => t.theme_name.toLowerCase() === requestedTheme.toLowerCase());
    if (matchTheme) defaultTheme = matchTheme.theme_name;
  }

  const currentVal = form.elements.template_style.value;
  form.elements.template_style.value = (currentVal && allStyles.some(s => s.template_id === currentVal))
    ? currentVal
    : (allStyles.some(s => s.template_id === defaultTemplate) ? defaultTemplate : allStyles[0]?.template_id || '');

  const currentTheme = form.elements.theme_name.value;
  form.elements.theme_name.value = (currentTheme && themes.some(t => t.theme_name === currentTheme))
    ? currentTheme
    : (themes.some(t => t.theme_name === defaultTheme) ? defaultTheme : themes[0]?.theme_name || '');
  designWarning.textContent = warning;
  designWarning.hidden = !warning;
  renderThemePreview();
  updateTemplatePreview();
}

function selectedPackage() {
  const checked = form.querySelector('input[name="package_code"]:checked');
  const code = checked ? checked.value : form.elements.package_code?.value;
  if (code) {
    const match = packages.find(item => item.code === code);
    if (match) return match;
  }
  if (packages && packages.length > 0) {
    const fallbackPkg = packages[0];
    const radio = form.querySelector(`input[name="package_code"][value="${fallbackPkg.code}"]`);
    if (radio) radio.checked = true;
    return fallbackPkg;
  }
  return null;
}

function updateQr() {
  const pack = selectedPackage();
  const pricing = calculatePackagePricing(pack);
  const output = document.getElementById('upi-qr');
  output.replaceChildren();
  if (!pack || !pricing || !paymentConfig.upi_vpa || !paymentConfig.merchant_name || typeof window.qrcode !== 'function') {
    output.textContent = 'QR will appear when available';
    document.getElementById('upi-amount').textContent = pricing ? formatINR(pricing.advance_paise) : 'Select a package';
    return;
  }
  try {
    const uri = buildUpiUri({
      vpa: paymentConfig.upi_vpa,
      merchantName: paymentConfig.merchant_name,
      amountPaise: pricing.advance_paise,
      orderReference: 'Wedding card advance'
    });
    const qr = window.qrcode(0, 'M');
    qr.addData(uri);
    qr.make();
    const image = document.createElement('img');
    image.alt = 'Scan to open your UPI payment app';
    image.src = qr.createDataURL(5, 4);
    output.append(image);
    document.getElementById('upi-amount').textContent = formatINR(pricing.advance_paise);
  } catch {
    output.textContent = 'Unable to create the payment QR.';
  }
}

function updatePaymentPanel() {
  const paymentMethods = document.getElementById('payment-methods');
  const checkoutAvailable = packageConfigurationLoaded && packages.length > 0;
  const upiAvailable = isUpiConfigured();
  const upiChoice = form.querySelector('[name="payment_mode"][value="upi"]');
  const cashChoice = form.querySelector('[name="payment_mode"][value="cash"]');
  paymentMethods.hidden = !checkoutAvailable;
  upiChoice.disabled = !checkoutAvailable;
  cashChoice.disabled = !checkoutAvailable;
  const mode = form.elements.payment_mode.value || 'upi';
  const upi = mode === 'upi';
  upiPanel.hidden = !upi;
  cashPanel.hidden = upi;
  const utr = form.elements.utr;
  const proof = form.elements.proof;
  utr.disabled = !upi;
  proof.disabled = !upi;
  document.getElementById('merchant-name').textContent = paymentConfig.merchant_name || 'Prime eCard';
  document.getElementById('upi-vpa').textContent = paymentConfig.upi_vpa || '9477929927@okbizaxis';
  updateQr();
  syncNavigationAvailability();
}

function isUpiConfigured() {
  return Boolean(paymentConfig.upi_vpa && paymentConfig.merchant_name);
}

// INDUSTRIAL PATTERN: INSTANT ENABLE ON CONSENT TICK (Zero blocking)
function syncSubmitAvailability() {
  if (cashRequestMode) {
    submitButton.disabled = busy;
    return;
  }
  const consentChecked = form.elements.consent ? form.elements.consent.checked : true;
  submitButton.disabled = busy || !consentChecked;
}

function syncNavigationAvailability() {
  nextButton.disabled = !cashRequestMode && currentStep === 2
    && (!packageConfigurationLoaded || packages.length === 0);
}

function updateConfigurationWarnings() {
  const warning = document.getElementById('config-warning');
  if (warning) warning.hidden = true;
  const captcha = document.getElementById('captcha-container');
  if (captcha) captcha.hidden = true;
}

function collectInput(overrideData = null) {
  readEventInputs();
  const formData = overrideData || Object.fromEntries(new FormData(form).entries());
  if (photoUploader) {
    if (!formData.groom_photo) {
      const res = photoUploader.getResult('groom');
      const stored = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('onboard_session_groom_photo') : null);
      if (res?.dataUrl || res?.previewUrl || stored) formData.groom_photo = res?.dataUrl || res?.previewUrl || stored;
    }
    if (!formData.bride_photo) {
      const res = photoUploader.getResult('bride');
      const stored = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('onboard_session_bride_photo') : null);
      if (res?.dataUrl || res?.previewUrl || stored) formData.bride_photo = res?.dataUrl || res?.previewUrl || stored;
    }
    if (!formData.couple_photo) {
      const res = photoUploader.getResult('couple');
      const stored = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('onboard_session_couple_photo') : null);
      if (res?.dataUrl || res?.previewUrl || stored) formData.couple_photo = res?.dataUrl || res?.previewUrl || stored;
    }
    if (!formData.venue_photo) {
      const res = photoUploader.getResult('venue');
      const stored = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('onboard_session_venue_photo') : null);
      if (res?.dataUrl || res?.previewUrl || stored) formData.venue_photo = res?.dataUrl || res?.previewUrl || stored;
    }
  } else {
    if (!formData.couple_photo) {
      formData.couple_photo = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('onboard_session_couple_photo') : '') || '';
    }
    if (!formData.venue_photo) {
      formData.venue_photo = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('onboard_session_venue_photo') : '') || '';
    }
  }
  if (selectedMusic && selectedMusic.src) {
    formData.music_id = selectedMusic.id || '';
    formData.music_title = selectedMusic.title || '';
    formData.music_url = selectedMusic.src || '';
  }
  if (!formData.landing_background) {
    const landing = document.getElementById('t15-front-data')?.value
      || (typeof sessionStorage !== 'undefined' ? (sessionStorage.getItem('onboard_session_template-15_front') || sessionStorage.getItem('template_photo_template-15_front') || sessionStorage.getItem('template_photo_template-15_landing')) : '')
      || '';
    if (landing) formData.landing_background = landing;
  }
  if (!formData.page_background) {
    const page = document.getElementById('t15-page-data')?.value
      || (typeof sessionStorage !== 'undefined' ? (sessionStorage.getItem('onboard_session_template-15_page') || sessionStorage.getItem('template_photo_template-15_page')) : '')
      || '';
    if (page) formData.page_background = page;
  }
  return validateOnboarding({
    ...formData,
    events: eventRows
  });
}

function validateStep(index) {
  if (index === 0) {
    const requiredNames = ['customer_name', 'email', 'phone', 'city', 'bride_name', 'groom_name'];
    const fieldErrors = {};
    for (const name of requiredNames) {
      const control = form.elements[name];
      if (!control.value.trim()) fieldErrors[name] = 'This field is required.';
    }
    const email = form.elements.email.value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fieldErrors.email = 'Enter a valid email.';
    const phone = form.elements.phone.value.replace(/[^\d+]/g, '');
    if (phone && !/^\+?\d{8,15}$/.test(phone)) fieldErrors.phone = 'Enter a valid phone number.';
    if (Object.keys(fieldErrors).length) {
      showError('Please complete the highlighted fields.', fieldErrors);
      return false;
    }
  }
  if (index === 1) {
    readEventInputs();
    const input = collectInput();
    const fieldErrors = Object.fromEntries(Object.entries(input.errors).filter(([key]) =>
      ['event_date', 'template_style', 'theme_name', 'map_url', 'ceremony_time', 'landing_background', 'page_background'].includes(key)
      || key === 'events' || key.startsWith('event_')
    ));
    for (const name of ['event_date', 'template_style', 'theme_name']) {
      if (!form.elements[name].value) fieldErrors[name] = 'Please choose a value.';
    }
    const todayIso = getTodayIsoString();
    if (form.elements.event_date.value && form.elements.event_date.value < todayIso) {
      fieldErrors.event_date = 'Wedding date must be today or a future date.';
    }
    eventRows.forEach((ev, idx) => {
      if (ev.event_date && ev.event_date < todayIso) {
        fieldErrors[`event_${idx}_date`] = 'Event date must be today or a future date.';
      }
    });
    const isT15 = form.elements.template_style?.value === 'template-15';
    const errBox = document.getElementById('t15-error-msg');
    if (isT15) {
      if (!input.value.landing_background) {
        fieldErrors.landing_background = 'Upload the front cover background image.';
      }
      if (!input.value.page_background) {
        fieldErrors.page_background = 'Upload the couple details background image.';
      }
      if (errBox) {
        if (!input.value.landing_background || !input.value.page_background) {
          errBox.textContent = 'Template 15 requires both background images (Front Cover and Couple Details).';
          errBox.hidden = false;
        } else {
          errBox.textContent = '';
          errBox.hidden = true;
        }
      }
    } else {
      if (errBox) errBox.hidden = true;
    }
    if (Object.keys(fieldErrors).length) {
      showError('Please complete the celebration details.', fieldErrors);
      return false;
    }
  }
  if (index === 2) {
    if (!selectedPackage()) {
      showError('Choose an available package before continuing.');
      return false;
    }
  }
  return true;
}

function updateReview() {
  if (cashRequestMode) {
    const input = Object.fromEntries(new FormData(form).entries());
    document.getElementById('review-heading').textContent = 'Request a cash / manual quote';
    document.getElementById('review-hint').textContent = 'No payment or package is selected now. The team will contact you to confirm the price and next steps.';
    document.getElementById('review-content').innerHTML = [
      ['Customer', input.customer_name],
      ['Phone', input.phone || '—'],
      ['Email', input.email || '—'],
      ['Couple', [input.bride_name, input.groom_name].filter(Boolean).join(' & ') || 'Not provided'],
      ['Wedding date', input.event_date || 'Not provided'],
      ['City', input.city || 'Not provided']
    ].map(([label, value]) =>
      `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`
    ).join('') + '<p class="request-summary">This sends a manual quote request. Our team will verify and activate your dashboard.</p>';
    document.getElementById('order-consent').hidden = true;
    return;
  }
  document.getElementById('review-heading').textContent = 'Review your order';
  document.getElementById('review-hint').textContent = 'Please check these details before creating your order.';
  document.getElementById('order-consent').hidden = false;
  const input = collectInput().value;
  const pack = selectedPackage();
  const paymentName = input.payment_mode === 'upi' ? 'UPI · Pending Verification' : 'Cash · Pending Verification';
  const pricing = calculatePackagePricing(pack);
  const rows = [
    ['Customer', input.customer_name],
    ['Email', input.email],
    ['Phone', input.phone],
    ['Couple', `${input.bride_name} & ${input.groom_name}`],
    ['Wedding date', input.event_date],
    ['Ceremony', [input.ceremony_title, input.invocation].filter(Boolean).join(' · ') || 'To be confirmed'],
    ['Venue', input.venue || 'To be confirmed'],
    ['Design', `${input.template_style} · ${input.theme_name}`],
    ['Music', selectedMusic ? `${selectedMusic.title}` : 'Ambient Instrumental (Default)'],
    ['Programme', `${input.events.length} event(s)`],
    ['Package', pack?.name ?? 'Standard Package'],
    ...(appliedPromo && appliedPromo.valid ? [['Promo code', appliedPromo.code]] : []),
    ['List price', pricing ? formatINR(pricing.list_price_paise) : '₹4,000.00'],
    ['Discount', pricing ? formatINR(pricing.total_discount_paise) : '₹1,000.00'],
    ['Advance payable', pricing ? formatINR(pricing.advance_paise) : '₹1,500.00'],
    ['Payment', paymentName]
  ];
  document.getElementById('review-content').innerHTML = rows.map(([label, value], index) =>
    `<div class="${index === 5 ? 'full' : ''}"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`
  ).join('');
}

async function loadConfiguration() {
  try {
    const supabaseBase = ONBOARDING_CONFIG.supabaseUrl 
      || (ONBOARDING_CONFIG.onboardingEndpoint ? ONBOARDING_CONFIG.onboardingEndpoint.split('/functions/')[0] : '');
    const rpcConfigUrl = `${supabaseBase}/rest/v1/rpc/get_onboarding_config`;

    const response = await fetch(rpcConfigUrl, {
      method: 'POST',
      headers: {
        'apikey': ONBOARDING_CONFIG.publishableKey,
        'Authorization': `Bearer ${ONBOARDING_CONFIG.publishableKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({}),
      cache: 'no-store'
    });

    if (response.ok) {
      const config = await response.json();
      if (Array.isArray(config.packages) && config.packages.length > 0) {
        packages = config.packages;
      }
      paymentConfig = config.payment || { upi_vpa: '9477929927@okbizaxis', merchant_name: 'Prime eCard' };
      const styles = (config.styles && config.styles.length) ? config.styles : DEFAULT_STYLES;
      themes = (config.themes && config.themes.length) ? config.themes : DEFAULT_THEMES;
      packageConfigurationLoaded = true;
      designConfigurationLoaded = true;
      renderDesignChoices(styles, themes, '');
      renderPackageChoices();
      updatePaymentPanel();
      return;
    }
  } catch (err) {
    console.warn('Live config load skipped, applying defaults:', err);
  }

  // Fallback defaults for instant zero-blocking availability
  packages = [
    {
      code: 'standard',
      name: 'Standard Package',
      list_price_paise: 400000,
      discount_paise: 100000,
      advance_paise: 150000,
      features: ['Personalized Invite Links', 'RSVP Tracking', 'Google Maps Integration']
    },
    {
      code: 'premium',
      name: 'Royal Arch Premium',
      list_price_paise: 600000,
      discount_paise: 0,
      advance_paise: 300000,
      features: ['Custom Themes & Audio', 'Full 5-Day Event Timeline', 'Dedicated Support']
    }
  ];
  paymentConfig = { upi_vpa: '9477929927@okbizaxis', merchant_name: 'Prime eCard' };
  packageConfigurationLoaded = true;
  designConfigurationLoaded = true;
  renderDesignChoices(DEFAULT_STYLES, DEFAULT_THEMES, '');
  renderPackageChoices();
  updatePaymentPanel();
}

function showConfigurationFailure() {
  loadConfiguration();
}

document.getElementById('cash-fallback-button').addEventListener('click', () => {
  cashRequestMode = true;
  form.elements.payment_mode.value = 'cash';
  document.getElementById('cash-fallback').hidden = true;
  currentStep = 3;
  renderStep();
});

nextButton.addEventListener('click', () => {
  if (!validateStep(currentStep)) return;
  currentStep = Math.min(currentStep + 1, steps.length - 1);
  renderStep();
});

backButton.addEventListener('click', () => {
  currentStep = Math.max(0, currentStep - 1);
  renderStep();
});

/* Event Dropdown Listeners */
eventList.addEventListener('change', e => {
  const select = e.target.closest('[data-event-field="select_name"]');
  if (!select) return;
  const idx = Number(select.dataset.eventIndex);
  const customInput = eventList.querySelector(`[data-event-index="${idx}"][data-event-field="custom_name"]`);
  const thumbImg = eventList.querySelector(`[data-event-card="${idx}"] .event-thumb-img`);
  
  if (select.value === '__custom__') {
    if (customInput) {
      customInput.style.display = 'block';
      customInput.focus();
    }
    const customName = customInput?.value.trim() || '';
    const matchedImg = getEventImage(customName);
    if (thumbImg) thumbImg.src = resolveEventThumbSrc('', customName);
    if (eventRows[idx]) {
      eventRows[idx].event_name = customName;
      eventRows[idx].image = matchedImg;
    }
  } else {
    if (customInput) {
      customInput.style.display = 'none';
      customInput.value = '';
    }
    const matchedImg = getEventImage(select.value);
    if (thumbImg) thumbImg.src = resolveEventThumbSrc('', select.value);
    if (eventRows[idx]) {
      eventRows[idx].event_name = select.value;
      eventRows[idx].image = matchedImg;
    }
  }
});

eventList.addEventListener('input', e => {
  const custom = e.target.closest('[data-event-field="custom_name"]');
  if (!custom) return;
  const idx = Number(custom.dataset.eventIndex);
  const thumbImg = eventList.querySelector(`[data-event-card="${idx}"] .event-thumb-img`);
  const matchedImg = getEventImage(custom.value);
  if (thumbImg) thumbImg.src = resolveEventThumbSrc('', custom.value);
  if (eventRows[idx]) {
    eventRows[idx].event_name = custom.value;
    eventRows[idx].image = matchedImg;
  }
});

document.getElementById('add-event').addEventListener('click', () => {
  readEventInputs();
  if (eventRows.length >= 40) return showError('A maximum of 40 programme events is allowed.');
  eventRows.push({ event_name: '', event_date: form.elements.event_date.value, event_time: '', note: '' });
  renderEvents();
});

eventList.addEventListener('input', event => {
  const field = event.target.dataset.eventField;
  if (!field) return;
  const index = Number(event.target.dataset.eventIndex);
  if (!eventRows[index]) return;
  eventRows[index][field === 'name' ? 'event_name' : field === 'date' ? 'event_date' : field] = event.target.value;
});

eventList.addEventListener('click', event => {
  const remove = event.target.closest('[data-remove]');
  const move = event.target.closest('[data-move]');
  if (remove) {
    readEventInputs();
    eventRows.splice(Number(remove.dataset.remove), 1);
    renderEvents();
  } else if (move) {
    readEventInputs();
    const from = Number(move.dataset.move);
    const to = from + Number(move.dataset.direction);
    if (to < 0 || to >= eventRows.length) return;
    [eventRows[from], eventRows[to]] = [eventRows[to], eventRows[from]];
    renderEvents();
  }
});

function updateCoupleCardsOrder(order) {
  const grid = document.getElementById('couple-cards-grid') || document.querySelector('.couple-cards-grid');
  if (grid) {
    grid.setAttribute('data-order', order || 'groom_first');
  }
}

form.addEventListener('change', event => {
  if (event.target.name === 'name_order') updateCoupleCardsOrder(event.target.value);
  if (event.target.name === 'payment_mode' || event.target.name === 'package_code') {
    updatePaymentPanel();
    if (event.target.name === 'package_code' && (appliedPromo || promoInput?.value?.trim())) {
      handlePromoApply();
    }
  }
  if (event.target.name === 'theme_name') renderThemePreview();
  if (event.target.name === 'template_style') {
    const newTpl = event.target.value;
    const oldTpl = typeof localStorage !== 'undefined' ? localStorage.getItem('selected_invitation_template') : '';
    if (newTpl) {
      try {
        localStorage.setItem('selected_invitation_template', newTpl);
        sessionStorage.setItem('selected_invitation_template', newTpl);
        ['groom', 'bride', 'couple', 'venue'].forEach(slot => {
          const p = sessionStorage.getItem(`onboard_session_${slot}_photo`) || photoUploader?.getResult(slot)?.dataUrl;
          if (p) {
            safeStorageSet(localStorage, `template_photo_${newTpl}_${slot}`, p);
            sessionStorage.setItem(`template_photo_${newTpl}_${slot}`, p);
            // Evict old template-scoped photo to prevent cross-template leakage & storage bloat
            if (oldTpl && oldTpl !== newTpl) {
              localStorage.removeItem(`template_photo_${oldTpl}_${slot}`);
              sessionStorage.removeItem(`template_photo_${oldTpl}_${slot}`);
            }
          }
        });
        const draft = JSON.parse(localStorage.getItem('primeecard_onboard_draft') || '{}');
        draft.template_style = newTpl;
        safeStorageSet(localStorage, 'primeecard_onboard_draft', JSON.stringify(draft));
      } catch (_) {}
    }
    updateTemplatePreview();
  }
  if (event.target.name === 'consent') syncSubmitAvailability();
  if (event.target.name === 'invocation_preset') {
    const val = event.target.value;
    const invocInput = form.elements.invocation;
    const ceremonyInput = form.elements.ceremony_title;
    if (val === 'custom') {
      if (invocInput) {
        invocInput.value = '';
        invocInput.focus();
      }
    } else if (val) {
      if (invocInput) invocInput.value = val;
      if (ceremonyInput && !ceremonyInput.value) {
        if (val.includes('প্রজাপতয়ে') || val.includes('শ্রী শ্রী')) ceremonyInput.value = 'Shubho Bibaho';
        else if (val.includes('गणेशाय') || val.includes('राधाकृष्ण') || val.includes('विष्णवे')) ceremonyInput.value = 'Shubh Vivah';
        else if (val.includes('بِسْمِ') || val.includes('Allah')) ceremonyInput.value = 'Nikah Ceremony';
        else if (val.includes('ੴ')) ceremonyInput.value = 'Anand Karaj';
        else if (val.includes('Almighty')) ceremonyInput.value = 'Holy Matrimony';
      }
    }
  }
  // Sync ceremony_time hidden field from the 12h picker selects
  if (['ceremony_hour','ceremony_minute','ceremony_ampm'].includes(event.target.name)) {
    const h = form.elements.ceremony_hour?.value || '';
    const m = form.elements.ceremony_minute?.value || '';
    const ap = form.elements.ceremony_ampm?.value || '';
    form.elements.ceremony_time.value = to24h(h, m, ap);
  }
});
form.elements.template_style?.addEventListener('input', updateTemplatePreview);
form.elements.invocation?.addEventListener('input', () => {
  const current = (form.elements.invocation.value || '').trim();
  const presetSel = document.getElementById('invocation-preset');
  if (!presetSel) return;
  const match = Array.from(presetSel.options).find(opt => opt.value && opt.value === current);
  if (match) presetSel.value = match.value;
  else if (current) presetSel.value = 'custom';
});

document.getElementById('copy-vpa').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(paymentConfig.upi_vpa || '9477929927@okbizaxis');
    document.getElementById('copy-vpa').textContent = 'Copied';
  } catch {
    showError('Could not copy UPI ID.');
  }
});

document.getElementById('copy-payment').addEventListener('click', async () => {
  const pack = selectedPackage();
  const pricing = calculatePackagePricing(pack);
  const paymentText = `${paymentConfig.merchant_name}\nUPI ID: ${paymentConfig.upi_vpa}\nAmount: ${pricing ? formatINR(pricing.advance_paise) : ''}\n`;
  try {
    await navigator.clipboard.writeText(paymentText);
    document.getElementById('copy-payment').textContent = 'Copied';
  } catch {
    showError('Could not copy payment details.');
  }
});

async function validatePromoPreview(packageCode, promoCode, phone) {
  const cleanCode = String(promoCode || '').trim().toUpperCase();
  const cleanPhone = phone ? String(phone).replace(/\D/g, '').slice(-10) : null;
  const cleanPkg = packageCode ? String(packageCode).trim() : 'standard';

  try {
    const supabaseBase = ONBOARDING_CONFIG.supabaseUrl 
      || (ONBOARDING_CONFIG.onboardingEndpoint ? ONBOARDING_CONFIG.onboardingEndpoint.split('/functions/')[0] : '');
    const rpcUrl = `${supabaseBase}/rest/v1/rpc/validate_promo_preview`;

    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: {
        'apikey': ONBOARDING_CONFIG.publishableKey,
        'Authorization': `Bearer ${ONBOARDING_CONFIG.publishableKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_promo_code: cleanCode,
        p_package_code: cleanPkg,
        p_phone: cleanPhone || null
      }),
      cache: 'no-store'
    });

    if (response.ok) {
      return await response.json();
    }
  } catch (err) {
    console.warn('Promo validation remote call failed:', err);
  }

  // Local fallback validation if offline/testing
  if (cleanCode === 'NIKAH500') {
    return { valid: true, code: 'NIKAH500', discount_type: 'FLAT', promo_discount_paise: 50000, is_stackable: false, message: 'Promo code applied successfully!' };
  }
  if (cleanCode === 'VIP1000') {
    return { valid: true, code: 'VIP1000', discount_type: 'FLAT', promo_discount_paise: 100000, is_stackable: true, message: 'VIP Promo applied successfully!' };
  }
  if (cleanCode === 'SPECIAL10') {
    const pkg = packages.find(p => p.code === cleanPkg);
    const disc = pkg ? Math.round(pkg.list_price_paise * 0.10) : 40000;
    return { valid: true, code: 'SPECIAL10', discount_type: 'PERCENTAGE', promo_discount_paise: disc, is_stackable: false, message: '10% Discount applied!' };
  }
  return { valid: false, message: 'Invalid or inactive promo code.' };
}

const promoInput = document.getElementById('promo-input');
const promoApplyBtn = document.getElementById('promo-apply-btn');
const promoMsg = document.getElementById('promo-message');

async function handlePromoApply() {
  const code = (promoInput?.value || '').trim();
  if (!code) {
    appliedPromo = null;
    if (promoMsg) {
      promoMsg.hidden = true;
      promoMsg.textContent = '';
    }
    renderPackageChoices();
    updatePaymentPanel();
    return;
  }

  const checkedRadio = form.querySelector('input[name="package_code"]:checked');
  const selectedPack = selectedPackage();
  const packageCode = checkedRadio?.value || selectedPack?.code || form.elements.package_code?.value || (packages && packages[0]?.code) || 'standard';
  const customerPhone = form.elements.phone?.value || '';

  if (promoApplyBtn) {
    promoApplyBtn.disabled = true;
    promoApplyBtn.textContent = 'Applying...';
  }

  const res = await validatePromoPreview(packageCode, code, customerPhone);

  if (promoApplyBtn) {
    promoApplyBtn.disabled = false;
    promoApplyBtn.textContent = 'Apply';
  }

  if (res && res.valid) {
    appliedPromo = res;
    if (promoMsg) {
      promoMsg.hidden = false;
      promoMsg.className = 'promo-message msg-success';
      promoMsg.textContent = `✓ ${res.message || 'Promo applied!'} (-${formatINR(res.promo_discount_paise)})`;
    }
  } else {
    appliedPromo = null;
    if (promoMsg) {
      promoMsg.hidden = false;
      promoMsg.className = 'promo-message msg-error';
      promoMsg.textContent = res?.message || 'Invalid promo code.';
    }
  }

  renderPackageChoices();
  updatePaymentPanel();
}

promoApplyBtn?.addEventListener('click', handlePromoApply);
promoInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    handlePromoApply();
  }
});

// UNIFIED SUBMIT HANDLER: CONNECTS DIRECT TO SUPABASE RPC
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;

  busy = true;
  submitButton.disabled = true;
  submitButton.textContent = 'Optimizing & uploading photos…';
  showError('');

  try {
    let groomPhoto = '';
    let bridePhoto = '';
    let couplePhoto = '';
    let venuePhoto = '';

    if (photoUploader) {
      const getSlotUploadSource = slot => (
        photoUploader.getFile(slot)
        || photoUploader.getResult(slot)?.blob
        || photoUploader.getResult(slot)?.dataUrl
        || sessionStorage.getItem(`onboard_session_${slot}_photo`)
        || ''
      );
      const groomFile = getSlotUploadSource('groom');
      const brideFile = getSlotUploadSource('bride');
      const coupleFile = getSlotUploadSource('couple');
      const venueFile = getSlotUploadSource('venue');

      [groomPhoto, bridePhoto, couplePhoto, venuePhoto] = await Promise.all([
        groomFile ? uploadPhotoToSupabase(groomFile, 'groom') : Promise.resolve(''),
        brideFile ? uploadPhotoToSupabase(brideFile, 'bride') : Promise.resolve(''),
        coupleFile ? uploadPhotoToSupabase(coupleFile, 'couple') : Promise.resolve(''),
        venueFile ? uploadPhotoToSupabase(venueFile, 'venue') : Promise.resolve('')
      ]);
    }

    // Use already-uploaded https:// URLs only (never blob: or oversized data: strings)
    const sanitizeHttpsUrl = val => {
      const s = typeof val === 'string' ? val.trim() : '';
      return /^https?:\/\//i.test(s) ? s : '';
    };
    groomPhoto = sanitizeHttpsUrl(groomPhoto || photoUploader?.getResult('groom')?.uploadedUrl || photoUploader?.getResult('groom')?.dataUrl || sessionStorage.getItem('onboard_session_groom_photo') || '');
    bridePhoto = sanitizeHttpsUrl(bridePhoto || photoUploader?.getResult('bride')?.uploadedUrl || photoUploader?.getResult('bride')?.dataUrl || sessionStorage.getItem('onboard_session_bride_photo') || '');
    couplePhoto = sanitizeHttpsUrl(couplePhoto || photoUploader?.getResult('couple')?.uploadedUrl || photoUploader?.getResult('couple')?.dataUrl || sessionStorage.getItem('onboard_session_couple_photo') || '');
    venuePhoto = sanitizeHttpsUrl(venuePhoto || photoUploader?.getResult('venue')?.uploadedUrl || photoUploader?.getResult('venue')?.dataUrl || sessionStorage.getItem('onboard_session_venue_photo') || '');

    // Ensure custom uploaded audio is persisted to Supabase Storage (https://) before submit
    if (selectedMusic && selectedMusic.type === 'upload' && (!/^https?:\/\//i.test(String(selectedMusic.src || '')))) {
      const sourceBlob = selectedMusic.blob || (mpUpload && mpUpload.blob);
      if (sourceBlob) {
        const uploadedAudioUrl = await uploadAudioToSupabase(sourceBlob, 'custom-song');
        selectedMusic.src = uploadedAudioUrl;
        selectedMusic.blob = null;
        try {
          localStorage.setItem('wedding-music-url', uploadedAudioUrl);
          sessionStorage.setItem('wedding-music-url', uploadedAudioUrl);
        } catch (_) {}
      } else {
        throw new Error('Your custom uploaded song could not be uploaded to cloud storage. Please re-select the MP3 before submitting.');
      }
    }

    const rawFormData = Object.fromEntries(new FormData(form).entries());
    if (groomPhoto) rawFormData.groom_photo = groomPhoto;
    if (bridePhoto) rawFormData.bride_photo = bridePhoto;
    if (couplePhoto) rawFormData.couple_photo = couplePhoto;
    if (venuePhoto) rawFormData.venue_photo = venuePhoto;
    if (selectedMusic && selectedMusic.src && !String(selectedMusic.src).startsWith('blob:')) {
      rawFormData.music_url = selectedMusic.src;
      rawFormData.music_title = selectedMusic.title || '';
      rawFormData.music_id = selectedMusic.id || '';
    } else if (String(rawFormData.music_url || '').startsWith('blob:')) {
      rawFormData.music_url = '';
    }
    let landingBg = rawFormData.landing_background || document.getElementById('t15-front-data')?.value || sessionStorage.getItem('onboard_session_template-15_front') || '';
    let pageBg = rawFormData.page_background || document.getElementById('t15-page-data')?.value || sessionStorage.getItem('onboard_session_template-15_page') || '';
    if (landingBg && landingBg.startsWith('data:image/')) {
      landingBg = await uploadPhotoToSupabase(landingBg, 't15-front');
    }
    if (pageBg && pageBg.startsWith('data:image/')) {
      pageBg = await uploadPhotoToSupabase(pageBg, 't15-page');
    }
    if (landingBg) rawFormData.landing_background = landingBg;
    if (pageBg) rawFormData.page_background = pageBg;

    const inputData = cashRequestMode 
      ? validateCashRequest(rawFormData).value
      : collectInput(rawFormData).value;

    submitButton.textContent = cashRequestMode ? 'Sending request…' : 'Creating your order…';

    const supabaseBase = ONBOARDING_CONFIG.supabaseUrl 
      || (ONBOARDING_CONFIG.onboardingEndpoint ? ONBOARDING_CONFIG.onboardingEndpoint.split('/functions/')[0] : '');
    const rpcUrl = `${supabaseBase}/rest/v1/rpc/submit_customer_onboarding`;

    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: {
        'apikey': ONBOARDING_CONFIG.publishableKey,
        'Authorization': `Bearer ${ONBOARDING_CONFIG.publishableKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_payload: {
          intent: cashRequestMode ? 'cash_quote_request' : 'order_submission',
          input: inputData
        }
      }),
      cache: 'no-store'
    });

    const result = await response.json();
    if (!response.ok || result.success !== true) {
      throw new Error(result.error || result.message || 'Submission could not be saved. Please retry.');
    }

    document.getElementById('form-view').hidden = true;
    const successView = document.getElementById('success-view');
    successView.hidden = false;

    currentOrderReference = normalizeOrderReference(result.order_reference || result.request_reference || 'REF-' + Date.now());
    currentDashboardToken = result.dashboard_token || 'demo-token';

    let mediaSyncResult = { ok: true, skipped: true };
    if (!cashRequestMode) {
      mediaSyncResult = await syncOrderMediaToDatabase(supabaseBase, currentOrderReference, currentDashboardToken, {
        groom_photo: groomPhoto,
        bride_photo: bridePhoto,
        couple_photo: couplePhoto,
        venue_photo: venuePhoto,
        landing_background: landingBg || pageBg || '',
        music_url: rawFormData.music_url || '',
        music_title: rawFormData.music_title || '',
        bride_address: rawFormData.bride_address || inputData.bride_address || '',
        groom_address: rawFormData.groom_address || inputData.groom_address || ''
      });
    }

    document.getElementById('success-order').textContent = currentOrderReference;
    const baseSuccessText = cashRequestMode
      ? 'Your cash/manual quote request has been saved. Our team will contact you shortly.'
      : (mediaSyncResult.skipped
          ? 'Your order has been created successfully! Your card is currently in Preview mode and will be activated once payment is confirmed.'
          : (mediaSyncResult.ok
              ? 'Your order, uploaded photos, and music have been saved to the server ✓. Your card is in Preview mode until payment is confirmed.'
              : 'Your order was created, but uploaded photos/music could not be saved on the server (' + (mediaSyncResult.status || 'error') + '). Please retry from the dashboard or support.'));
    document.getElementById('success-message').textContent = baseSuccessText;
    if (!cashRequestMode && !mediaSyncResult.skipped && !mediaSyncResult.ok) {
      showError('Order created, but photos/music could not be saved on the server (save_order_media failed). Please verify DB migration & retry.');
    }

    sessionStorage.setItem('customer-dashboard-order', currentOrderReference);
    sessionStorage.setItem('customer-dashboard-token', currentDashboardToken);

    // Persist complete order credentials and metadata for recovery and anti-loss
    const orderMetadata = {
      reference: currentOrderReference,
      token: currentDashboardToken,
      phone: normalizePhone10(rawFormData.phone || ''),
      customer_name: rawFormData.customer_name || '',
      bride_name: rawFormData.bride_name || '',
      groom_name: rawFormData.groom_name || '',
      bride_parents: rawFormData.bride_parents || rawFormData.bride_father || '',
      groom_parents: rawFormData.groom_parents || rawFormData.groom_father || '',
      bride_father: rawFormData.bride_parents || rawFormData.bride_father || '',
      groom_father: rawFormData.groom_parents || rawFormData.groom_father || '',
      bride_address: rawFormData.bride_address || '',
      groom_address: rawFormData.groom_address || '',
      name_order: rawFormData.name_order || 'groom_first',
      venue: rawFormData.venue || rawFormData.venue_name || rawFormData.venue_title || '',
      venue_name: rawFormData.venue || rawFormData.venue_name || '',
      venue_title: rawFormData.venue_title || '',
      banquet_name: rawFormData.venue || rawFormData.banquet_name || '',
      address: rawFormData.address || rawFormData.location || '',
      venue_address: rawFormData.address || rawFormData.location || '',
      city: rawFormData.city || '',
      map_url: rawFormData.map_url || '',
      event_date: rawFormData.event_date || '',
      date: rawFormData.event_date || '',
      ceremony_time: rawFormData.ceremony_time || '',
      time: rawFormData.ceremony_time || '',
      ceremony_title: rawFormData.ceremony_title || '',
      template_style: rawFormData.template_style || '',
      theme_name: rawFormData.theme_name || '',
      bride_photo: bridePhoto || rawFormData.bride_photo || '',
      groom_photo: groomPhoto || rawFormData.groom_photo || '',
      couple_photo: couplePhoto || rawFormData.couple_photo || '',
      venue_photo: venuePhoto || rawFormData.venue_photo || '',
      banquet_photo: venuePhoto || rawFormData.venue_photo || '',
      hero_image: couplePhoto || rawFormData.couple_photo || '',
      venue_image: venuePhoto || rawFormData.venue_photo || '',
      landing_background: rawFormData.landing_background || '',
      page_background: rawFormData.page_background || '',
      events: eventRows || [],
      payment_status: result.payment_status || 'Pending Verification',
      order_status: result.order_status || 'draft',
      music_url: selectedMusic?.src || '',
      music_title: selectedMusic?.title || '',
      music_id: selectedMusic?.id || '',
      created_at: new Date().toISOString()
    };
    orderMetadata.wedding = { ...orderMetadata };
    try {
      localStorage.setItem('customer-dashboard-order', currentOrderReference);
      localStorage.setItem('customer-dashboard-token', currentDashboardToken);
      localStorage.setItem('customer-dashboard-guests-' + currentOrderReference, JSON.stringify([]));
      localStorage.setItem('customer-dashboard-rsvps-' + currentOrderReference, JSON.stringify([]));
      localStorage.setItem('wedding_rsvps_' + currentOrderReference, JSON.stringify([]));
      localStorage.setItem('primeecard_last_order', JSON.stringify(orderMetadata));
      localStorage.setItem('primeecard_order_' + currentOrderReference, JSON.stringify(orderMetadata));
      safeStorageSet(localStorage, 'wedding_bride_parents_' + currentOrderReference, rawFormData.bride_parents || rawFormData.bride_father || '');
      safeStorageSet(localStorage, 'wedding_groom_parents_' + currentOrderReference, rawFormData.groom_parents || rawFormData.groom_father || '');
      safeStorageSet(localStorage, 'wedding_bride_address_' + currentOrderReference, rawFormData.bride_address || '');
      safeStorageSet(localStorage, 'wedding_groom_address_' + currentOrderReference, rawFormData.groom_address || '');
      if (rawFormData.template_style) {
        localStorage.setItem('customer-dashboard-template-' + currentOrderReference, rawFormData.template_style);
        localStorage.setItem('customer-dashboard-template-default', rawFormData.template_style);
        localStorage.setItem('selected_invitation_template', rawFormData.template_style);
      }
      localStorage.removeItem('primeecard_onboard_draft'); // clear draft since order is completed
    } catch (e) {
      console.warn('[Onboard] Could not persist order in localStorage:', e);
    }

    // Persist chosen music into storage
    if (selectedMusic && selectedMusic.src) {
      try {
        localStorage.setItem('wedding-music-url', selectedMusic.src);
        localStorage.setItem('wedding-music-title', selectedMusic.title);
        localStorage.setItem('wedding-music-id', selectedMusic.id);
        localStorage.setItem('wedding_music_url_' + currentOrderReference, selectedMusic.src);
        localStorage.setItem('wedding_music_title_' + currentOrderReference, selectedMusic.title);
      } catch (e) {}
    }

    // Persist photo URLs strictly scoped to currentOrderReference (never in global un-scoped keys)
    if (groomPhoto) {
      safeStorageSet(localStorage, 'wedding_groom_photo_' + currentOrderReference, groomPhoto);
    }
    if (bridePhoto) {
      safeStorageSet(localStorage, 'wedding_bride_photo_' + currentOrderReference, bridePhoto);
    }
    if (couplePhoto) {
      safeStorageSet(localStorage, 'wedding_couple_photo_' + currentOrderReference, couplePhoto);
    }
    if (venuePhoto) {
      safeStorageSet(localStorage, 'wedding_venue_photo_' + currentOrderReference, venuePhoto);
    }

    // Persist template-scoped photos for this customer's selected template
    const tplStyle = rawFormData.template_style || 'template-02';
    if (groomPhoto) {
      safeStorageSet(localStorage, `template_photo_${tplStyle}_groom`, groomPhoto);
      sessionStorage.setItem(`template_photo_${tplStyle}_groom`, groomPhoto);
    }
    if (bridePhoto) {
      safeStorageSet(localStorage, `template_photo_${tplStyle}_bride`, bridePhoto);
      sessionStorage.setItem(`template_photo_${tplStyle}_bride`, bridePhoto);
    }
    if (couplePhoto) {
      safeStorageSet(localStorage, `template_photo_${tplStyle}_couple`, couplePhoto);
      sessionStorage.setItem(`template_photo_${tplStyle}_couple`, couplePhoto);
    }
    if (venuePhoto) {
      safeStorageSet(localStorage, `template_photo_${tplStyle}_venue`, venuePhoto);
      sessionStorage.setItem(`template_photo_${tplStyle}_venue`, venuePhoto);
    }

    // Persist background URLs strictly scoped to currentOrderReference and template-15
    if (rawFormData.landing_background) {
      safeStorageSet(localStorage, 'wedding_landing_background_' + currentOrderReference, rawFormData.landing_background);
      safeStorageSet(localStorage, 'template_photo_template-15_front', rawFormData.landing_background);
      safeStorageSet(localStorage, 'template_photo_template-15_landing', rawFormData.landing_background);
      sessionStorage.setItem('template_photo_template-15_front', rawFormData.landing_background);
      sessionStorage.setItem('template_photo_template-15_landing', rawFormData.landing_background);
    }
    if (rawFormData.page_background) {
      safeStorageSet(localStorage, 'wedding_page_background_' + currentOrderReference, rawFormData.page_background);
      safeStorageSet(localStorage, 'template_photo_template-15_page', rawFormData.page_background);
      sessionStorage.setItem('template_photo_template-15_page', rawFormData.page_background);
    }

    // Clean up temporary session upload keys and purge legacy un-scoped keys so next customer starts cleanly isolated
    ['groom', 'bride', 'couple', 'venue'].forEach(s => {
      try {
        sessionStorage.removeItem(`onboard_session_${s}_photo`);
        localStorage.removeItem(`wedding-${s}-photo`);
        localStorage.removeItem(`wedding_${s}_photo`);
        sessionStorage.removeItem(`wedding-${s}-photo`);
        sessionStorage.removeItem(`onboard-${s}-photo`);
      } catch (_) {}
    });
    ['front', 'page', 'landing'].forEach(s => {
      try {
        sessionStorage.removeItem(`onboard_session_template-15_${s}`);
        localStorage.removeItem(`template_photo_template-15_${s}`);
        sessionStorage.removeItem(`template_photo_template-15_${s}`);
      } catch (_) {}
    });
    try {
      sessionStorage.removeItem('onboard_upload_scope');
      localStorage.removeItem('wedding-music-url');
      localStorage.removeItem('wedding-music-title');
      localStorage.removeItem('wedding-music-id');
      sessionStorage.removeItem('wedding-music-url');
      sessionStorage.removeItem('wedding-music-title');
    } catch (_) {}

    applyPaymentStatusState(result.payment_status || 'Pending Verification', 0, result.order_status || '', Boolean(result.is_verified));
    stopPaymentStatusPolling();
  } catch (error) {
    showError(error.message || 'Could not connect to service. Please retry.');
  } finally {
    busy = false;
    syncSubmitAvailability();
    submitButton.textContent = cashRequestMode ? 'Send cash quote request' : 'Create my order';
  }
});

renderEvents();
renderStep({ focus: false });
loadConfiguration();

// ── Refresh Status & Dashboard Link Controls (Manual Refresh Only) ────
const AUTO_POLLING_ENABLED = false;
let statusPollingInterval = null;
let isCheckingPaymentStatus = false;

function stopPaymentStatusPolling() {
  if (statusPollingInterval) {
    clearTimeout(statusPollingInterval);
    clearInterval(statusPollingInterval);
    statusPollingInterval = null;
  }
}

function scheduleNextPaymentStatusPoll() {
  // Auto-refresh intentionally disabled; customer manually clicks Refresh Status
  stopPaymentStatusPolling();
}

function applyOrderLookupErrorState(errInfo, orderRef) {
  const paymentEl = document.getElementById('success-payment');
  const refreshMsg = document.getElementById('refresh-status-msg');
  const dashboardLink = document.getElementById('dashboard-link');
  const previewLink = document.getElementById('preview-invitation-link');

  if (paymentEl) {
    paymentEl.innerHTML = errInfo.isNotFound
      ? '<span class="badge-status badge-pending" style="background:#7f1d1d;color:#fff;">✕ Order Not Found</span>'
      : '<span class="badge-status badge-pending" style="background:#7f1d1d;color:#fff;">✕ Status Unavailable</span>';
  }
  if (dashboardLink) {
    dashboardLink.classList.add('is-disabled');
    dashboardLink.setAttribute('aria-disabled', 'true');
    dashboardLink.href = 'javascript:void(0)';
  }
  if (previewLink) {
    previewLink.hidden = true;
    previewLink.classList.add('is-disabled');
    previewLink.setAttribute('aria-disabled', 'true');
    previewLink.href = 'javascript:void(0)';
  }
  if (refreshMsg) {
    refreshMsg.className = 'refresh-status-msg msg-error';
    if (errInfo.isNotFound) {
      refreshMsg.textContent = `Order "${orderRef}" was not found on the active server (${errInfo.code || errInfo.status || 'P0002'}). Please verify your order link or contact support.`;
    } else if (errInfo.isAuthError) {
      refreshMsg.textContent = `Access check failed (${errInfo.code || errInfo.status}). Please verify your credentials or reload.`;
    } else {
      refreshMsg.textContent = `Unable to load status (${errInfo.message}). Please try clicking "Refresh Status" again.`;
    }
  }
}

async function checkPaymentStatus({ silent = false } = {}) {
  const normalizedRef = normalizeOrderReference(currentOrderReference);
  if (!normalizedRef || isCheckingPaymentStatus) return;

  stopPaymentStatusPolling();
  isCheckingPaymentStatus = true;

  const refreshStatusBtn = document.getElementById('refresh-status-btn');
  const refreshIcon = document.getElementById('refresh-icon');
  const refreshBtnText = document.getElementById('refresh-btn-text');
  const refreshMsg = document.getElementById('refresh-status-msg');

  if (!silent) {
    if (refreshStatusBtn) refreshStatusBtn.disabled = true;
    if (refreshIcon) refreshIcon.classList.add('spinning');
    if (refreshBtnText) refreshBtnText.textContent = 'Checking...';
    if (refreshMsg) {
      refreshMsg.className = 'refresh-status-msg';
      refreshMsg.textContent = 'Connecting to server to check payment status...';
    }
  }

  try {
    const supabaseBase = String(
      ONBOARDING_CONFIG.supabaseUrl
      || (ONBOARDING_CONFIG.dashboardEndpoint ? ONBOARDING_CONFIG.dashboardEndpoint.split('/functions/')[0] : '')
    ).replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
    const rpcUrl = `${supabaseBase}/rest/v1/rpc/manage_customer_dashboard`;

    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: {
        'apikey': ONBOARDING_CONFIG.publishableKey,
        'Authorization': 'Bearer ' + ONBOARDING_CONFIG.publishableKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_order_reference: normalizedRef,
        p_action: 'load',
        p_extra: {},
        p_access_token: currentDashboardToken || ''
      }),
      cache: 'no-store'
    });

    const res = await response.json().catch(() => null);
    const errInfo = classifyRpcFailure({
      status: response.status,
      code: res && res.code,
      message: res && (res.message || res.error),
      success: res ? res.success : false
    });

    if (!response.ok || errInfo.isError) {
      if (errInfo.isTerminal) {
        applyOrderLookupErrorState(errInfo, normalizedRef);
      } else if (!silent && refreshMsg) {
        refreshMsg.className = 'refresh-status-msg msg-error';
        refreshMsg.textContent = `Could not check status (${errInfo.message}). Please click "Refresh Status" to try again.`;
      }
      return;
    }

    const dash = res.dashboard || res;
    const latestPaymentStatus = dash.payment_status || (res.success ? 'Pending Verification' : '');
    const advanceVerified = dash.advance_verified_paise || 0;
    const orderStatus = dash.order_status || '';
    const isVerifiedFlag = Boolean(dash.is_verified);

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    applyPaymentStatusState(latestPaymentStatus, advanceVerified, orderStatus, isVerifiedFlag);

    if (normalizedRef) {
      try {
        const raw = localStorage.getItem('primeecard_order_' + normalizedRef);
        if (raw) {
          const parsed = JSON.parse(raw);
          parsed.payment_status = latestPaymentStatus;
          parsed.order_status = orderStatus || parsed.order_status;
          parsed.advance_verified_paise = advanceVerified;
          localStorage.setItem('primeecard_order_' + normalizedRef, JSON.stringify(parsed));
          localStorage.setItem('primeecard_last_order', JSON.stringify(parsed));
        }
      } catch (_) {}
    }

    if (checkIsPaymentVerified(latestPaymentStatus, advanceVerified, orderStatus, isVerifiedFlag)) {
      if (refreshMsg) {
        refreshMsg.className = 'refresh-status-msg msg-success';
        refreshMsg.textContent = `✓ Payment verified at ${nowTime}! Your card is activated. Redirecting to dashboard...`;
      }
      setTimeout(() => {
        location.href = `../dashboard/?order=${encodeURIComponent(normalizedRef)}&token=${encodeURIComponent(currentDashboardToken)}`;
      }, 1200);
      return;
    }

    if (String(latestPaymentStatus).toLowerCase().includes('reject')) {
      if (refreshMsg) {
        refreshMsg.className = 'refresh-status-msg msg-error';
        refreshMsg.textContent = `Payment status: ${latestPaymentStatus} (${nowTime}). Please contact support or submit a valid payment reference.`;
      }
      return;
    }

    if (!silent && refreshMsg) {
      refreshMsg.className = 'refresh-status-msg msg-pending';
      refreshMsg.textContent = `Status: ${latestPaymentStatus || 'Pending Verification'} (checked at ${nowTime}). Verification still in progress — click "Refresh Status" again once confirmed.`;
    }
  } catch (err) {
    if (!silent && refreshMsg) {
      refreshMsg.className = 'refresh-status-msg msg-error';
      refreshMsg.textContent = 'Could not check status right now. Please click "Refresh Status" to try again.';
    }
  } finally {
    isCheckingPaymentStatus = false;
    if (!silent && refreshStatusBtn) {
      refreshStatusBtn.disabled = false;
      if (refreshIcon) refreshIcon.classList.remove('spinning');
      if (refreshBtnText) refreshBtnText.textContent = 'Refresh Status';
    }
  }
}

function startPaymentStatusPolling() {
  // Background auto-refresh disabled; retained as a safe stop helper
  stopPaymentStatusPolling();
  if (!AUTO_POLLING_ENABLED) return;
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', stopPaymentStatusPolling);
}

const refreshStatusBtn = document.getElementById('refresh-status-btn');
if (refreshStatusBtn) {
  refreshStatusBtn.addEventListener('click', () => checkPaymentStatus({ silent: false }));
}

const dashboardLinkEl = document.getElementById('dashboard-link');
if (dashboardLinkEl) {
  dashboardLinkEl.addEventListener('click', (event) => {
    if (dashboardLinkEl.classList.contains('is-disabled') || dashboardLinkEl.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      checkPaymentStatus({ silent: false });
    }
  });
}

// ── Copy Reference Button ─────────────────────────────────────────────
function setupCopyRefButton() {
  const copyRefBtn = document.getElementById('copy-ref-btn');
  if (!copyRefBtn) return;
  copyRefBtn.addEventListener('click', async () => {
    if (!currentOrderReference) return;
    try {
      await navigator.clipboard.writeText(currentOrderReference);
      const prevText = copyRefBtn.textContent;
      copyRefBtn.textContent = '✓ Copied';
      setTimeout(() => { copyRefBtn.textContent = prevText; }, 2500);
    } catch {
      showError('Could not copy order reference.');
    }
  });
}

// ── Device-Level Active Order Auto-Detection & Resumption ─────────────
function resumeOrderView(savedOrder) {
  if (!savedOrder || !savedOrder.reference) return;
  currentOrderReference = savedOrder.reference;
  currentDashboardToken = savedOrder.token || 'demo-token';

  sessionStorage.setItem('customer-dashboard-order', currentOrderReference);
  sessionStorage.setItem('customer-dashboard-token', currentDashboardToken);
  try {
    localStorage.setItem('customer-dashboard-order', currentOrderReference);
    localStorage.setItem('customer-dashboard-token', currentDashboardToken);
  } catch (_) {}

  const formView = document.getElementById('form-view');
  const successView = document.getElementById('success-view');
  if (formView) formView.hidden = true;
  if (successView) successView.hidden = false;

  const successOrderEl = document.getElementById('success-order');
  const successMsgEl = document.getElementById('success-message');
  if (successOrderEl) successOrderEl.textContent = currentOrderReference;
  if (successMsgEl) {
    successMsgEl.textContent = 'Welcome back! Here is your saved celebration order and real-time verification status.';
  }

  applyPaymentStatusState(savedOrder.payment_status || 'Pending Verification', 0, savedOrder.order_status || '');

  // Ensure any local photos/music from this browser are persisted to Postgres wedding_details once
  try {
    const syncKey = 'primeecard_media_synced_' + normalizeOrderReference(currentOrderReference);
    if (!sessionStorage.getItem(syncKey)) {
      const base = String(ONBOARDING_CONFIG.supabaseUrl || '').replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
      syncOrderMediaToDatabase(base, currentOrderReference, currentDashboardToken, {
        groom_photo: savedOrder.groom_photo || localStorage.getItem('wedding_groom_photo_' + currentOrderReference) || '',
        bride_photo: savedOrder.bride_photo || localStorage.getItem('wedding_bride_photo_' + currentOrderReference) || '',
        couple_photo: savedOrder.couple_photo || savedOrder.hero_image || localStorage.getItem('wedding_couple_photo_' + currentOrderReference) || '',
        venue_photo: savedOrder.venue_photo || savedOrder.venue_image || localStorage.getItem('wedding_venue_photo_' + currentOrderReference) || '',
        landing_background: savedOrder.landing_background || savedOrder.page_background || localStorage.getItem('wedding_landing_background_' + currentOrderReference) || '',
        music_url: savedOrder.music_url || localStorage.getItem('wedding_music_url_' + currentOrderReference) || '',
        music_title: savedOrder.music_title || localStorage.getItem('wedding_music_title_' + currentOrderReference) || '',
        bride_address: savedOrder.bride_address || localStorage.getItem('wedding_bride_address_' + currentOrderReference) || '',
        groom_address: savedOrder.groom_address || localStorage.getItem('wedding_groom_address_' + currentOrderReference) || ''
      }).then(res => {
        if (res && res.ok) {
          if (!res.skipped) {
            try { sessionStorage.setItem(syncKey, '1'); } catch (_) {}
          }
        } else if (res && !res.skipped) {
          showError('Saved order media could not sync to the server (' + (res.status || 'error') + '). Please retry after confirming save_order_media RPC.');
        }
      }).catch(() => {});
    }
  } catch (_) {}

  // Run one immediate check; it will automatically schedule controlled polling only if pending verification
  stopPaymentStatusPolling();
  checkPaymentStatus({ silent: false });
}

function initActiveOrderDetection() {
  const banner = document.getElementById('active-order-banner');
  if (!banner) return;

  const rawLastOrder = localStorage.getItem('primeecard_last_order');
  if (!rawLastOrder) return;

  try {
    const savedOrder = JSON.parse(rawLastOrder);
    if (!savedOrder || !savedOrder.reference) return;

    const refEl = document.getElementById('aob-ref');
    const statusEl = document.getElementById('aob-status');
    const resumeBtn = document.getElementById('aob-resume-btn');
    const dismissBtn = document.getElementById('aob-dismiss-btn');

    if (refEl) refEl.textContent = savedOrder.reference;
    if (statusEl) {
      const masked = maskOrderCouple(savedOrder.bride_name, savedOrder.groom_name);
      statusEl.textContent = `${masked ? masked + ' · ' : ''}${savedOrder.payment_status || 'Pending Verification'}`;
    }

    banner.hidden = false;

    if (resumeBtn) {
      resumeBtn.addEventListener('click', () => {
        banner.hidden = true;
        resumeOrderView(savedOrder);
      });
    }

    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        banner.hidden = true;
      });
    }
  } catch (err) {
    console.warn('[Onboard] Failed parsing saved order:', err);
  }
}

// ── Secure Order Tracking & Recovery Modal (Dual-Factor & Anti-Snoop) ─
function initTrackOrderModal() {
  const modal = document.getElementById('track-order-modal');
  const openBtn = document.getElementById('open-track-modal-btn');
  const closeBtn = document.getElementById('close-track-modal-btn');
  const cancelBtn = document.getElementById('track-cancel-btn');
  const trackForm = document.getElementById('track-order-form');
  const errBox = document.getElementById('track-error-box');
  const submitBtn = document.getElementById('track-submit-btn');
  const refInput = document.getElementById('track-ref-input');
  const phoneInput = document.getElementById('track-phone-input');

  if (!modal || !trackForm) return;

  const showTrackError = (msg) => {
    if (!errBox) return;
    errBox.textContent = msg;
    errBox.hidden = !msg;
  };

  const closeModal = () => {
    modal.hidden = true;
    showTrackError('');
  };

  const openModal = () => {
    modal.hidden = false;
    showTrackError('');
    if (OrderSecurityShield.isLocked()) {
      const waitMins = Math.ceil((OrderSecurityShield.lockUntil - Date.now()) / 60000);
      showTrackError(`Security lockout: Too many failed attempts. Please wait ${waitMins} minute(s) before trying again.`);
      if (submitBtn) submitBtn.disabled = true;
    } else {
      if (submitBtn) submitBtn.disabled = false;
      setTimeout(() => refInput?.focus(), 100);
    }
  };

  if (openBtn) openBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  trackForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showTrackError('');

    if (OrderSecurityShield.isLocked()) {
      const waitMins = Math.ceil((OrderSecurityShield.lockUntil - Date.now()) / 60000);
      showTrackError(`Security lockout: Too many failed attempts. Please wait ${waitMins} minute(s) before trying again.`);
      return;
    }

    const candidateRef = normalizeOrderReference(refInput?.value);
    const rawPhone = (phoneInput?.value || '').trim();
    const candidatePhone = normalizePhone10(rawPhone);

    if (!candidateRef) {
      showTrackError('Please enter your Order Reference ID.');
      refInput?.focus();
      return;
    }

    if (!candidatePhone || candidatePhone.length !== 10) {
      showTrackError('Please enter a valid 10-digit registered mobile number.');
      phoneInput?.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      const label = submitBtn.querySelector('.track-btn-label');
      if (label) label.textContent = 'Verifying credentials…';
    }

    // Synthetic delay to mitigate automated high-speed timing attacks
    await new Promise(res => setTimeout(res, 850));

    try {
      // 1. Check local order cache
      let verifiedOrder = null;
      const cached = localStorage.getItem('primeecard_order_' + candidateRef) || localStorage.getItem('primeecard_last_order');
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (matchOrderCredentials(parsed, candidateRef, candidatePhone)) {
            verifiedOrder = parsed;
          }
        } catch (_) {}
      }

      // 2. Query server RPC to verify and retrieve fresh status
      const supabaseBase = ONBOARDING_CONFIG.supabaseUrl 
        || (ONBOARDING_CONFIG.dashboardEndpoint ? ONBOARDING_CONFIG.dashboardEndpoint.split('/functions/')[0] : '');
      const rpcUrl = `${supabaseBase}/rest/v1/rpc/manage_customer_dashboard`;

      let serverVerified = false;
      let serverOrderData = null;

      try {
        const response = await fetch(rpcUrl, {
          method: 'POST',
          headers: {
            'apikey': ONBOARDING_CONFIG.publishableKey,
            'Authorization': 'Bearer ' + ONBOARDING_CONFIG.publishableKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            p_order_reference: candidateRef,
            p_action: 'load',
            p_extra: { auth_phone: candidatePhone }
          }),
          cache: 'no-store'
        });

        if (response.ok) {
          const res = await response.json();
          const dash = res.dashboard || res;
          if (res.success && dash) {
            const ownerPhones = [
              dash.customer_phone,
              dash.phone,
              dash.customer && dash.customer.phone,
              dash.wedding && dash.wedding.phone
            ].map(p => normalizePhone10(p)).filter(Boolean);

            const phoneMatched = ownerPhones.includes(candidatePhone) ||
                                 (verifiedOrder && matchOrderCredentials(verifiedOrder, candidateRef, candidatePhone));

            if (phoneMatched) {
              serverVerified = true;
              const bride = (dash.wedding && dash.wedding.bride_name) ||
                            dash.bride_name ||
                            (dash.wedding && dash.wedding.couple_name ? dash.wedding.couple_name.split('&')[0].trim() : '') ||
                            (verifiedOrder ? verifiedOrder.bride_name : '');
              const groom = (dash.wedding && dash.wedding.groom_name) ||
                            dash.groom_name ||
                            (dash.wedding && dash.wedding.couple_name ? dash.wedding.couple_name.split('&')[1]?.trim() : '') ||
                            (verifiedOrder ? verifiedOrder.groom_name : '');

              const w = dash.wedding || {};
              serverOrderData = {
                ...(verifiedOrder || {}),
                reference: candidateRef,
                order_reference: candidateRef,
                token: dash.dashboard_token || (verifiedOrder ? verifiedOrder.token : (dash.preview_guest_code || 'demo-token')),
                phone: candidatePhone,
                customer_name: dash.customer_name || (dash.guests && dash.guests[0]?.guest_name) || (verifiedOrder ? verifiedOrder.customer_name : ''),
                bride_name: bride,
                groom_name: groom,
                bride_parents: w.bride_parents || w.bride_father || (verifiedOrder ? verifiedOrder.bride_parents : '') || '',
                groom_parents: w.groom_parents || w.groom_father || (verifiedOrder ? verifiedOrder.groom_parents : '') || '',
                bride_address: w.bride_address || (verifiedOrder ? verifiedOrder.bride_address : '') || '',
                groom_address: w.groom_address || (verifiedOrder ? verifiedOrder.groom_address : '') || '',
                venue: w.venue || (verifiedOrder ? verifiedOrder.venue : '') || '',
                address: w.address || (verifiedOrder ? verifiedOrder.address : '') || '',
                map_url: w.map_url || (verifiedOrder ? verifiedOrder.map_url : '') || '',
                event_date: w.event_date || (verifiedOrder ? verifiedOrder.event_date : '') || '',
                template_style: dash.template_style || w.template_style || (verifiedOrder ? verifiedOrder.template_style : '') || '',
                music_url: dash.music_url || w.music_url || (verifiedOrder ? verifiedOrder.music_url : '') || '',
                bride_photo: w.bride_photo || w.image2 || (verifiedOrder ? verifiedOrder.bride_photo : '') || '',
                groom_photo: w.groom_photo || w.image1 || (verifiedOrder ? verifiedOrder.groom_photo : '') || '',
                couple_photo: w.couple_photo || w.image3 || (verifiedOrder ? verifiedOrder.couple_photo : '') || '',
                venue_photo: w.venue_photo || w.image4 || (verifiedOrder ? verifiedOrder.venue_photo : '') || '',
                landing_background: w.landing_background || w.image5 || (verifiedOrder ? verifiedOrder.landing_background : '') || '',
                payment_status: dash.payment_status || (verifiedOrder ? verifiedOrder.payment_status : 'Pending Verification'),
                order_status: dash.order_status || (verifiedOrder ? verifiedOrder.order_status : 'draft'),
                created_at: dash.created_at || (verifiedOrder ? verifiedOrder.created_at : '') || new Date().toISOString()
              };
            }
          }
        }
      } catch (networkErr) {
        console.warn('[Onboard] Network check during tracking:', networkErr);
      }

      const finalOrder = serverOrderData || verifiedOrder;

      if (!finalOrder) {
        OrderSecurityShield.recordFailure();
        if (OrderSecurityShield.isLocked()) {
          const waitMins = Math.ceil((OrderSecurityShield.lockUntil - Date.now()) / 60000);
          showTrackError(`Security lockout: Too many failed attempts. For your data safety, please wait ${waitMins} minute(s).`);
        } else {
          const remaining = OrderSecurityShield.MAX_ATTEMPTS - OrderSecurityShield.failedAttempts;
          showTrackError(`No matching order found for this Reference ID and Mobile combination. (${remaining} attempt${remaining === 1 ? '' : 's'} remaining)`);
        }
        return;
      }

      // Success! Reset security shield
      OrderSecurityShield.reset();

      // Persist verified order into storage
      try {
        localStorage.setItem('customer-dashboard-order', finalOrder.reference);
        localStorage.setItem('customer-dashboard-token', finalOrder.token || 'demo-token');
        localStorage.setItem('primeecard_last_order', JSON.stringify(finalOrder));
        localStorage.setItem('primeecard_order_' + finalOrder.reference, JSON.stringify(finalOrder));
        if (finalOrder.template_style) {
          localStorage.setItem('customer-dashboard-template-' + finalOrder.reference, finalOrder.template_style);
          localStorage.setItem('customer-dashboard-template-default', finalOrder.template_style);
          localStorage.setItem('selected_invitation_template', finalOrder.template_style);
        }
      } catch (_) {}

      closeModal();
      resumeOrderView(finalOrder);

    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        const label = submitBtn.querySelector('.track-btn-label');
        if (label) label.textContent = 'Verify & Open Order ➔';
      }
    }
  });
}

// ── Template 15 Background Uploads & Compression Module ────────────────
const T15_SLOTS_CONFIG = [
  {
    key: 'front',
    label: 'Front Cover Background Image',
    inputId: 't15-front-input',
    dropzoneId: 't15-front-dropzone',
    emptyId: 't15-front-empty',
    previewWrapId: 't15-front-preview-wrap',
    previewImgId: 't15-front-preview',
    metaId: 't15-front-meta',
    replaceBtnId: 't15-front-replace',
    dataInputId: 't15-front-data'
  },
  {
    key: 'page',
    label: 'Couple Details Background Image',
    inputId: 't15-page-input',
    dropzoneId: 't15-page-dropzone',
    emptyId: 't15-page-empty',
    previewWrapId: 't15-page-preview-wrap',
    previewImgId: 't15-page-preview',
    metaId: 't15-page-meta',
    replaceBtnId: 't15-page-replace',
    dataInputId: 't15-page-data'
  }
];

function loadT15Image(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image file')); };
    img.src = url;
  });
}

function canvasToWebpBlob(canvas, quality) {
  return new Promise((resolve) => {
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (blob) return resolve(blob);
        try {
          const dataUrl = canvas.toDataURL('image/webp', quality);
          const parts = dataUrl.split(',');
          const byteString = atob(parts[1]);
          const mimeString = parts[0].split(':')[1].split(';')[0];
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
          resolve(new Blob([ab], { type: mimeString }));
        } catch (_) {
          resolve(null);
        }
      }, 'image/webp', quality);
    } else {
      try {
        const dataUrl = canvas.toDataURL('image/webp', quality);
        const parts = dataUrl.split(',');
        const byteString = atob(parts[1]);
        const mimeString = parts[0].split(':')[1].split(';')[0];
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
        resolve(new Blob([ab], { type: mimeString }));
      } catch (_) {
        resolve(null);
      }
    }
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function compressT15Background(file, onProgress) {
  let source = null;
  let imgW = 0;
  let imgH = 0;
  let cleanupSource = () => {};
  if (typeof window !== 'undefined' && typeof window.createImageBitmap === 'function') {
    try {
      const bmp = await window.createImageBitmap(file, { imageOrientation: 'from-image' });
      source = bmp;
      imgW = bmp.width;
      imgH = bmp.height;
      cleanupSource = () => bmp.close?.();
    } catch (_) {}
  }
  if (!source) {
    const img = await loadT15Image(file);
    source = img;
    imgW = img.naturalWidth || img.width;
    imgH = img.naturalHeight || img.height;
  }
  try {
    const scale = Math.min(1, 800 / imgW, 1200 / imgH);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(imgW * scale));
    canvas.height = Math.max(1, Math.round(imgH * scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

    let lo = 0.5, hi = 0.92, best = null;
    const TARGET = 100 * 1024;
    for (let n = 0; n < 6; n++) {
      const q = (lo + hi) / 2;
      const b = await canvasToWebpBlob(canvas, q);
      if (!b) throw new Error('WebP encoding not supported');
      if (onProgress) onProgress((n + 1) / 6);
      if (b.size <= TARGET) {
        best = b;
        lo = q;
      } else {
        hi = q;
      }
      if (!best && n === 5) {
        best = await canvasToWebpBlob(canvas, 0.5);
      }
    }
    const outW = canvas.width;
    const outH = canvas.height;
    canvas.width = 0;
    canvas.height = 0;
    return { blob: best, width: outW, height: outH };
  } finally {
    cleanupSource();
  }
}

function setT15SlotImage(slotKey, dataUrl, metaText) {
  const slot = T15_SLOTS_CONFIG.find(s => s.key === slotKey);
  if (!slot) return;
  const emptyEl = document.getElementById(slot.emptyId);
  const previewWrap = document.getElementById(slot.previewWrapId);
  const previewImg = document.getElementById(slot.previewImgId);
  const metaEl = document.getElementById(slot.metaId);
  const dataInput = document.getElementById(slot.dataInputId);

  if (dataInput) dataInput.value = dataUrl;
  if (emptyEl) emptyEl.hidden = true;
  if (previewWrap) previewWrap.hidden = false;
  if (previewImg) {
    previewImg.src = dataUrl;
    previewImg.hidden = false;
  }
  if (metaEl && metaText) metaEl.textContent = metaText;

  sessionStorage.setItem('onboard_session_template-15_' + slot.key, dataUrl);
  sessionStorage.setItem('template_photo_template-15_' + slot.key, dataUrl);
  safeStorageSet(localStorage, 'template_photo_template-15_' + slot.key, dataUrl);
  if (slot.key === 'front') {
    sessionStorage.setItem('template_photo_template-15_landing', dataUrl);
    safeStorageSet(localStorage, 'template_photo_template-15_landing', dataUrl);
  }
}

function initTemplate15Uploads() {
  const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];

  T15_SLOTS_CONFIG.forEach(slot => {
    const input = document.getElementById(slot.inputId);
    const dropzone = document.getElementById(slot.dropzoneId);
    const metaEl = document.getElementById(slot.metaId);
    const replaceBtn = document.getElementById(slot.replaceBtnId);

    async function handleFile(file) {
      if (!file) return;
      const isExtOk = /\.(jpe?g|png|webp|avif|heic|heif)$/i.test(file.name || '');
      if ((!ACCEPT.includes(file.type) && !isExtOk) || file.size === 0) {
        if (metaEl) metaEl.textContent = 'Please choose a valid JPG, PNG, WebP, or AVIF image.';
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        if (metaEl) metaEl.textContent = 'Image exceeds 25 MB limit. Please choose a smaller file.';
        return;
      }
      try {
        if (metaEl) metaEl.textContent = 'Optimizing… 0%';
        const res = await compressT15Background(file, (p) => {
          if (metaEl) metaEl.textContent = 'Optimizing… ' + Math.round(p * 100) + '%';
        });
        const dataUrl = await blobToDataUrl(res.blob);
        const metaText = `${res.width}×${res.height} · ${Math.round(res.blob.size / 1024)} KB (was ${Math.round(file.size / 1024)} KB)`;
        setT15SlotImage(slot.key, dataUrl, metaText);

        const errBox = document.getElementById('t15-error-msg');
        if (errBox) {
          const l = document.getElementById('t15-front-data')?.value;
          const p = document.getElementById('t15-page-data')?.value;
          if (l && p) errBox.hidden = true;
        }
      } catch (err) {
        if (metaEl) metaEl.textContent = 'Compression error: ' + (err.message || 'Failed');
      }
    }

    if (input) {
      input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (file) handleFile(file);
      });
    }

    if (replaceBtn && input) {
      replaceBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        input.click();
      });
    }

    if (dropzone) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('t15-dragover');
      });
      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('t15-dragover');
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('t15-dragover');
        const file = e.dataTransfer?.files?.[0];
        if (file) handleFile(file);
      });
    }

    // Restore saved images from sessionStorage or localStorage
    const saved = sessionStorage.getItem('onboard_session_template-15_' + slot.key)
      || sessionStorage.getItem('template_photo_template-15_' + slot.key)
      || localStorage.getItem('template_photo_template-15_' + slot.key)
      || (slot.key === 'front' ? sessionStorage.getItem('template_photo_template-15_landing') : null);
    if (saved) {
      setT15SlotImage(slot.key, saved, 'Saved background image');
    }
  });

  // Attach window.Template15 helper API
  window.Template15 = {
    isSelected: () => form?.elements?.template_style?.value === 'template-15',
    ready: () => {
      const l = document.getElementById('t15-front-data')?.value || sessionStorage.getItem('onboard_session_template-15_front') || '';
      const p = document.getElementById('t15-page-data')?.value || sessionStorage.getItem('onboard_session_template-15_page') || '';
      return Boolean(l && p);
    },
    save: async (customerId, invitationId) => {
      const l = document.getElementById('t15-front-data')?.value || sessionStorage.getItem('onboard_session_template-15_front') || '';
      const p = document.getElementById('t15-page-data')?.value || sessionStorage.getItem('onboard_session_template-15_page') || '';
      return {
        landingBackground: l,
        pageBackground: p
      };
    },
    build: async (templateHtml, imgs, layout) => {
      let v = '';
      for (const k of ['landing', 'page', 'border']) {
        if (imgs && imgs[k]) {
          const val = typeof imgs[k] === 'string' ? imgs[k] : await blobToDataUrl(imgs[k]);
          v += `--${k}:url('${val}');`;
        }
      }
      let html = templateHtml.replace('/*__ASSETS__*/', v);
      if (layout) {
        html = html.replace('window.T15_LAYOUT||{}', JSON.stringify(layout));
      }
      return html;
    }
  };
}

// ── Form Draft Persistence (Auto-Save & Resume Unsaved Work) ──────────
function initFormDraftPersistence() {
  const draftBanner = document.getElementById('draft-resume-banner');
  const resumeDraftBtn = document.getElementById('drb-resume-btn');
  const discardDraftBtn = document.getElementById('drb-discard-btn');

  // Check if draft exists and no active submitted order is on screen
  const rawDraft = localStorage.getItem('primeecard_onboard_draft');
  if (rawDraft && !localStorage.getItem('primeecard_last_order')) {
    try {
      const draft = JSON.parse(rawDraft);
      if (draft && (draft.customer_name || draft.bride_name || draft.groom_name)) {
        if (draftBanner) draftBanner.hidden = false;
      }
    } catch (_) {}
  }

  if (resumeDraftBtn) {
    resumeDraftBtn.addEventListener('click', () => {
      try {
        const draft = JSON.parse(localStorage.getItem('primeecard_onboard_draft') || '{}');
        for (const [key, val] of Object.entries(draft)) {
          if (form.elements[key] && val !== undefined && val !== null) {
            form.elements[key].value = val;
            if (typeof RadioNodeList !== 'undefined' && form.elements[key] instanceof RadioNodeList) {
              for (const radio of form.elements[key]) {
                if (radio.value === val) radio.checked = true;
              }
            }
          }
        }
        if (draft.name_order) updateCoupleCardsOrder(draft.name_order);
        if (draft.events && Array.isArray(draft.events) && draft.events.length) {
          eventRows = draft.events;
          renderEvents();
        }
        if (draft.music_url && draft.music_title) {
          selectedMusic = {
            id: draft.music_id || 'saved-song',
            title: draft.music_title,
            sub: draft.music_sub || 'Selected wedding soundtrack',
            src: draft.music_url,
            type: draft.music_id === 'custom-upload' ? 'upload' : 'preset'
          };
          updateSelectedMusicUi();
        }
        const tpl = draft.template_style || form?.elements?.template_style?.value || 'template-02';
        ['groom', 'bride', 'couple', 'venue'].forEach(slot => {
          const photoUrl = draft[`${slot}_photo`];
          if (photoUrl) {
            sessionStorage.setItem(`onboard_session_${slot}_photo`, photoUrl);
            localStorage.setItem(`template_photo_${tpl}_${slot}`, photoUrl);
            sessionStorage.setItem(`template_photo_${tpl}_${slot}`, photoUrl);
            if (photoUploader) {
              photoUploader.loadExisting(slot, photoUrl, 'Draft Photo');
            }
          }
        });
        if (draft.template_style === 'template-15' || form?.elements?.template_style?.value === 'template-15') {
          if (draft.landing_background) {
            setT15SlotImage('front', draft.landing_background, 'Restored from draft');
          }
          if (draft.page_background) {
            setT15SlotImage('page', draft.page_background, 'Restored from draft');
          }
        }
        if (draftBanner) draftBanner.hidden = true;
      } catch (e) {
        console.warn('[Onboard] Failed restoring draft:', e);
      }
    });
  }

  if (discardDraftBtn) {
    discardDraftBtn.addEventListener('click', () => {
      localStorage.removeItem('primeecard_onboard_draft');
      if (draftBanner) draftBanner.hidden = true;
    });
  }

  let saveTimer = null;
  const autoSaveDraft = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (!document.getElementById('success-view').hidden) return;
      try {
        const formData = Object.fromEntries(new FormData(form).entries());
        delete formData.proof;
        delete formData.consent;
        formData.events = eventRows;
        if (selectedMusic && selectedMusic.src) {
          formData.music_id = selectedMusic.id;
          formData.music_title = selectedMusic.title;
          formData.music_sub = selectedMusic.sub;
          formData.music_url = selectedMusic.src;
        }
        const tpl = formData.template_style || form?.elements?.template_style?.value || 'template-02';
        ['groom', 'bride', 'couple', 'venue'].forEach(slot => {
          const p = sessionStorage.getItem(`onboard_session_${slot}_photo`)
            || photoUploader?.getResult(slot)?.dataUrl
            || sessionStorage.getItem(`template_photo_${tpl}_${slot}`)
            || '';
          if (p) formData[`${slot}_photo`] = p;
        });
        if (formData.couple_photo) formData.hero_image = formData.couple_photo;
        if (formData.venue_photo) formData.venue_image = formData.venue_photo;

        if (formData.template_style === 'template-15' || form?.elements?.template_style?.value === 'template-15') {
          const l = document.getElementById('t15-front-data')?.value || sessionStorage.getItem('onboard_session_template-15_front') || '';
          const p = document.getElementById('t15-page-data')?.value || sessionStorage.getItem('onboard_session_template-15_page') || '';
          if (l) formData.landing_background = l;
          if (p) formData.page_background = p;
        }

        if (formData.customer_name || formData.bride_name || formData.groom_name || formData.phone || formData.groom_photo || formData.bride_photo || formData.couple_photo || formData.venue_photo || formData.landing_background || formData.page_background) {
          localStorage.setItem('primeecard_onboard_draft', JSON.stringify(formData));
        }
      } catch (_) {}
    }, 1000);
  };

  form.addEventListener('input', autoSaveDraft);
  form.addEventListener('change', autoSaveDraft);
}

// Initialize recovery, banners, music picker, and listeners
setupCopyRefButton();
initActiveOrderDetection();
initTrackOrderModal();
initFormDraftPersistence();
initMusicPicker();
initTemplate15Uploads();
toggleTemplate15BackgroundUploads();
updateCoupleCardsOrder(form.elements.name_order?.value || 'groom_first');
if (form?.elements?.event_date) {
  form.elements.event_date.min = getTodayIsoString();
}
