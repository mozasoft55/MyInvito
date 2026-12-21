import { ONBOARDING_CONFIG } from '../onboarding-config.js';
import {
  formatINR,
  parseGuestCsv,
  normalizePhone10,
  OrderSecurityShield,
  matchOrderCredentials,
  normalizeOrderReference,
  classifyRpcFailure,
  DEFAULT_STYLES
} from '../onboarding-core.js';
import { computeStats, computeEventStats, STATUS_ORDER, classifyResponse } from './rsvp-stats.js';

const params = new URLSearchParams(location.search);
let orderReference = String(
  params.get('order')
  || sessionStorage.getItem('customer-dashboard-order')
  || localStorage.getItem('customer-dashboard-order')
  || ''
).trim();

let dashboardToken = params.get('token')
  || sessionStorage.getItem('customer-dashboard-token')
  || localStorage.getItem('customer-dashboard-token')
  || '';

let currentActiveTemplate = 'template-02';

function generateHexInviteCode() {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  return Math.random().toString(36).substring(2, 14).toUpperCase();
}

if (!orderReference) {
  try {
    const lastOrder = JSON.parse(localStorage.getItem('primeecard_last_order') || '{}');
    if (lastOrder && lastOrder.reference) {
      orderReference = lastOrder.reference;
      if (!dashboardToken && lastOrder.token) dashboardToken = lastOrder.token;
    }
  } catch (_) {}
}

if (orderReference) {
  sessionStorage.setItem('customer-dashboard-order', orderReference);
  try { localStorage.setItem('customer-dashboard-order', orderReference); } catch (_) {}
}
if (dashboardToken) {
  sessionStorage.setItem('customer-dashboard-token', dashboardToken);
  try { localStorage.setItem('customer-dashboard-token', dashboardToken); } catch (_) {}
}

const $ = id => document.getElementById(id);
const loading = $('loading-state');
const errorState = $('error-state');
const dashboardContent = $('dashboard-content');
const trackerBody = $('tracker-body');
const guestWrap = $('guest-table-wrap');
const guestDialog = $('guest-dialog');
const guestForm = $('guest-form');
const importDialog = $('import-dialog');
const csvInput = $('guest-csv');
const importButton = $('import-guests');
const importPreview = $('import-preview');
const replyDialog = $('reply-dialog');

let dashboard = null;
let importedGuests = [];
let opens = {};            // invite_code -> { first_opened_at, last_opened_at, open_count }
let goal = 0;              // guest goal (people)
let goalEditing = false;
let filter = 'all';
let query = '';
let stats = null;
let guestPage = 1;
const GUESTS_PER_PAGE = 50;
const expandedTimelineEvents = new Set();

const STATUS_META = {
  attending: { label: 'Coming', tile: 'Coming' },
  maybe: { label: 'Not sure', tile: 'Not sure' },
  declined: { label: 'Not coming', tile: 'Not coming' },
  seen: { label: 'Opened, no reply', tile: 'Opened, no reply' },
  not_opened: { label: 'Link not opened', tile: 'Link not opened' }
};

/* ───────────── helpers ───────────── */

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function formatDate(value) {
  if (!value) return 'Not set';
  const parts = String(value).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 'Not set';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])));
}

function formatISTDateTime(isoString) {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(d);
  } catch (_) {
    return '—';
  }
}

function formatTemplateNumber(styleCode) {
  if (!styleCode) return 'Template #01';
  const raw = String(styleCode).trim();
  const match = raw.match(/(\d+)/);
  if (match) {
    const num = parseInt(match[1], 10);
    return `Template #${num < 10 ? '0' + num : num}`;
  }
  return `Template #${raw}`;
}

const formatTemplateLabel = formatTemplateNumber;

function calculateExpiryInfo(activatedIso, expiresIso) {
  if (!activatedIso && !expiresIso) {
    return {
      isActivated: false,
      formattedDate: '',
      daysLeft: 0,
      isExpired: false,
      badgeHtml: ''
    };
  }

  try {
    const activatedDate = activatedIso ? new Date(activatedIso) : null;
    let expiresDate = expiresIso ? new Date(expiresIso) : null;

    if (!expiresDate && activatedDate && !isNaN(activatedDate.getTime())) {
      expiresDate = new Date(activatedDate.getTime() + 90 * 24 * 60 * 60 * 1000);
    }

    if (!expiresDate || isNaN(expiresDate.getTime())) {
      return {
        isActivated: false,
        formattedDate: '',
        daysLeft: 0,
        isExpired: false,
        badgeHtml: ''
      };
    }

    const formattedDate = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(expiresDate);

    const now = new Date();
    const diffMs = expiresDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (daysLeft <= 0) {
      return {
        isActivated: true,
        formattedDate,
        daysLeft: 0,
        isExpired: true,
        badgeHtml: '<span class="badge-expiry-expired">Expired</span>'
      };
    }

    return {
      isActivated: true,
      formattedDate,
      daysLeft,
      isExpired: false,
      badgeHtml: `<span class="badge-expiry-active">${daysLeft} days left</span>`
    };
  } catch (_) {
    return {
      isActivated: false,
      formattedDate: '',
      daysLeft: 0,
      isExpired: false,
      badgeHtml: ''
    };
  }
}

function timeAgo(value) {
  const t = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(t) || !t) return '';
  const mins = Math.round((Date.now() - t) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + ' min ago';
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return hrs + (hrs === 1 ? ' hour ago' : ' hours ago');
  const days = Math.round(hrs / 24);
  if (days < 30) return days + (days === 1 ? ' day ago' : ' days ago');
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

function waNumber(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = '91' + digits; // plain Indian mobile number
  return digits.length >= 10 ? digits : '';
}

function showError(message, options = {}) {
  if (loading) loading.hidden = true;
  if (dashboardContent) dashboardContent.hidden = true;
  if (errorState) errorState.hidden = false;
  const el = $('error-message');
  if (el) el.textContent = message;

  const heading = errorState ? errorState.querySelector('h1') : null;
  const linkForm = $('dashboard-link-form');
  const helper = errorState ? errorState.querySelector('.helper') : null;
  const retryBtn = $('error-retry-button');
  const refInput = $('dash-ref-input');

  if (orderReference) {
    if (heading) heading.textContent = options.isNotFound ? 'Order not found' : 'Dashboard Notice';
    if (linkForm) linkForm.hidden = true;
    if (helper) helper.hidden = true;
    if (retryBtn) retryBtn.hidden = false;
    if (refInput && !refInput.value) refInput.value = normalizeOrderReference(orderReference);
  } else {
    if (heading) heading.textContent = 'Open your private dashboard';
    if (linkForm) linkForm.hidden = false;
    if (helper) helper.hidden = false;
    if (retryBtn) retryBtn.hidden = true;
  }
}

function formatMoney(paise, fallback = 0) {
  const val = (paise !== undefined && paise !== null) ? Number(paise) : fallback;
  if (!Number.isFinite(val) || val <= 0) return '₹0.00';
  try {
    return formatINR(Math.round(val));
  } catch {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(Math.round(val) / 100);
  }
}

let toastTimer;
function toast(message) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
}

function openDialog(dialog) {
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}
function closeDialog(dialog) {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

/* ───────────── network ───────────── */

function supabaseBase() {
  return String(ONBOARDING_CONFIG.supabaseUrl || '').replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
}

async function callRpc(name, body) {
  const response = await fetch(supabaseBase() + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: {
      'apikey': ONBOARDING_CONFIG.publishableKey,
      'Authorization': 'Bearer ' + ONBOARDING_CONFIG.publishableKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body),
    cache: 'no-store'
  });
  const result = await response.json().catch(() => null);
  const errInfo = classifyRpcFailure({
    status: response.status,
    code: result && result.code,
    message: result && (result.error || result.message),
    success: result ? result.success : false
  });
  if (!response.ok || errInfo.isError) {
    const err = new Error(errInfo.message || 'Request failed.');
    err.status = response.status;
    err.code = errInfo.code;
    err.details = (result && result.details) || null;
    err.isTerminal = errInfo.isTerminal;
    err.isNotFound = errInfo.isNotFound;
    throw err;
  }
  return result;
}

async function dashboardRequest(action, extra = {}) {
  const normalizedRef = normalizeOrderReference(orderReference);
  if (!normalizedRef) {
    const err = new Error('Order reference is required.');
    err.code = '22023';
    err.status = 400;
    err.isTerminal = true;
    throw err;
  }

  // 1. Edge Function check (Safely disabled: /customer-dashboard Edge Function replaced by direct SQL RPC manage_customer_dashboard to prevent CORS 404)
  const hasRealToken = dashboardToken && dashboardToken !== 'demo-token' && dashboardToken.length >= 32;
  const isEdgeFunctionActive = false;
  if (hasRealToken && isEdgeFunctionActive && ONBOARDING_CONFIG.dashboardEndpoint) {
    try {
      const efRes = await fetch(ONBOARDING_CONFIG.dashboardEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${dashboardToken}`,
          'apikey': ONBOARDING_CONFIG.publishableKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action, ...extra }),
        cache: 'no-store'
      });
      if (efRes.ok) {
        const efData = await efRes.json();
        if (efData && efData.success) {
          return efData.dashboard ?? efData;
        }
      }
    } catch (_) {
      // Gracefully fall back to RPC
    }
  }

  // 2. Direct SQL RPC manage_customer_dashboard (authenticated via access_token or verified owner phone)
  const verifiedAuthPhone = (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('customer-dashboard-auth-phone')) || '';
  const payloadExtra = verifiedAuthPhone ? { auth_phone: verifiedAuthPhone, ...extra } : extra;
  const result = await callRpc('manage_customer_dashboard', {
    p_order_reference: normalizedRef,
    p_action: action,
    p_extra: payloadExtra,
    p_access_token: dashboardToken || ''
  });
  return result.dashboard ?? result;
}

function getTrackingRpcDisabledKey() {
  return 'primeecard_tracking_rpc_unavailable_' + supabaseBase();
}

// Goal + link-open tracking live behind their own RPCs (see guest-tracking.sql / migration 20261203).
// Only invoked after manage_customer_dashboard confirms the order exists; if missing (PGRST202/404), skips future retries in this session.
async function loadTracking() {
  const normalizedRef = normalizeOrderReference(orderReference);
  if (!normalizedRef) return null;
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(getTrackingRpcDisabledKey()) === '1') {
      return null;
    }
    return await callRpc('get_guest_tracking', { p_order_reference: normalizedRef });
  } catch (error) {
    if (error && (error.code === 'PGRST202' || error.status === 404)) {
      try { sessionStorage.setItem(getTrackingRpcDisabledKey(), '1'); } catch (_) {}
    }
    console.warn('Guest tracking unavailable:', error.message);
    return null;
  }
}

/* ───────────── local persistence (kept from the original dashboard) ───────────── */

const guestsKey = ref => 'customer-dashboard-guests-' + (ref || 'default');
const rsvpsKey = ref => 'customer-dashboard-rsvps-' + (ref || 'default');
const goalKey = ref => 'customer-dashboard-goal-' + (ref || 'default');
const templateKey = ref => 'customer-dashboard-template-' + (ref || 'default');

function saveLocalGuests(ref, guests) {
  if (!ref) return;
  try { localStorage.setItem(guestsKey(ref), JSON.stringify(guests || [])); }
  catch (e) { console.warn('localStorage save failed:', e); }
}
function getStoredLocalGuests(ref) {
  if (!ref) return null;
  try { const raw = localStorage.getItem(guestsKey(ref)); if (raw) return JSON.parse(raw); }
  catch (e) { console.warn('localStorage read failed:', e); }
  return null;
}
export function safeClassifyResponse(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (!s || s === 'pending' || s === 'none' || s === 'no response') return null;
  if (/(declin|unable|not attend|not coming|cannot attend|reject|^no$|can't|sorry)/.test(s)) return 'declined';
  if (/(tentative|maybe|not sure|unsure|undecided)/.test(s)) return 'maybe';
  if (/(attend|accept|confirm|coming|^yes$|glad)/.test(s)) return 'attending';
  return 'attending';
}

if (typeof globalThis !== 'undefined') {
  globalThis.classifyResponse = safeClassifyResponse;
}
if (typeof window !== 'undefined') {
  window.classifyResponse = safeClassifyResponse;
}

function getStoredLocalRsvps(ref) {
  const isSpecific = Boolean(ref && ref !== 'default');
  const keys = isSpecific
    ? [
        rsvpsKey(ref),
        'wedding_rsvps_' + ref
      ].filter(Boolean)
    : [
        rsvpsKey('default'),
        'wedding_rsvps_default',
        'guest_list_rsvps'
      ].filter(Boolean);

  const merged = [];
  const seenIds = new Set();

  for (const k of keys) {
    try {
      const raw = localStorage.getItem(k);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          for (const item of arr) {
            if (!item) continue;
            const dedupeKey = item.id || (item.invite_code ? ('c_' + item.invite_code) : null) || (item.guest_id ? ('g_' + item.guest_id) : null) || ((item.guest_name || item.name) + '_' + (item.phone || ''));
            if (dedupeKey && seenIds.has(dedupeKey)) continue;
            if (dedupeKey) seenIds.add(dedupeKey);

            const rawResp = item.status || item.response || 'attending';
            const normResp = safeClassifyResponse(rawResp);
            const count = item.attending_count != null ? Number(item.attending_count) : (item.attendees != null ? Number(item.attendees) : 1);
            const wishes = item.wishes_message || item.wishes || item.note || item.comment || '';
            const rawEvents = item.attending_events ?? item.ceremonies ?? item.events ?? null;
            const attendingEvents = Array.isArray(rawEvents) ? rawEvents : null;

            merged.push({
              ...item,
              id: item.id || ('rsvp-' + Math.random().toString(36).slice(2, 9)),
              status: normResp,
              response: item.response || item.status || 'Gladly accepting',
              attending_count: count,
              attendees: count,
              guest_name: item.guest_name || item.name || '',
              attending_events: attendingEvents,
              wishes_message: wishes,
              wishes: wishes,
              submitted_at: item.submitted_at || item.timestamp || item.created_at || new Date().toISOString(),
              timestamp: item.timestamp || item.submitted_at || item.created_at || new Date().toISOString()
            });
          }
        }
      }
    } catch (e) {
      console.warn('localStorage read failed for ' + k + ':', e);
    }
  }

  return merged.length ? merged : null;
}
function readLocalGoal(ref) {
  try { const raw = localStorage.getItem(goalKey(ref)); if (raw) return JSON.parse(raw); }
  catch (e) { /* ignore */ }
  return null;
}
function writeLocalGoal(ref, value, synced) {
  try { localStorage.setItem(goalKey(ref), JSON.stringify({ value, synced })); }
  catch (e) { /* ignore */ }
}

function resolveServerGoal(data, tracking) {
  const candidates = [
    tracking && tracking.target_guest_count,
    tracking && tracking.guest_goal,
    data && data.guest_goal,
    data && data.target_guest_count,
    data && data.wedding && data.wedding.guest_goal,
    data && data.wedding && data.wedding.target_guest_count
  ];
  for (const c of candidates) {
    const n = Math.floor(Number(c));
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
}

function resolveGoal(data, tracking) {
  const serverGoal = resolveServerGoal(data, tracking);
  if (serverGoal > 0) {
    writeLocalGoal(orderReference, serverGoal, true);
    return serverGoal;
  }
  const local = readLocalGoal(orderReference);
  const n = Math.floor(Number(local && local.value));
  return (Number.isFinite(n) && n > 0) ? n : 0;
}

/* ───────────── sharing ───────────── */

function getInvitationBaseUrl() {
  const loc = (typeof window !== 'undefined' && window.location) ? window.location : { pathname: '/Invite/dashboard/', origin: 'http://localhost' };
  let pathname = loc.pathname || '/';
  if (pathname.includes('/dashboard')) {
    pathname = pathname.substring(0, pathname.indexOf('/dashboard') + 1);
  }
  if (!pathname.endsWith('/')) {
    pathname += '/';
  }
  return new URL(pathname, loc.origin || 'http://localhost').href;
}

function invitationUrl(guest) {
  const baseUrl = getInvitationBaseUrl();
  const u = new URL('?code=' + encodeURIComponent(guest.invite_code || ''), baseUrl);
  if (currentActiveTemplate) {
    u.searchParams.set('template', currentActiveTemplate);
  }
  return u.href;
}

function coupleOwner() {
  const name = dashboard && dashboard.wedding && dashboard.wedding.couple_name;
  return name ? name + '’s' : 'our';
}

function shareMessage(state) {
  const url = invitationUrl(state.guest);
  const name = state.guest.guest_name || 'there';
  if (state.sent && (state.status === 'seen' || state.status === 'not_opened' || state.status === 'maybe')) {
    return 'Hello ' + name + ', a gentle reminder to open and reply to ' + coupleOwner() + ' wedding invitation: ' + url;
  }
  return 'You are invited to ' + coupleOwner() + ' wedding celebration. View your invitation: ' + url;
}

function shareAction(state) {
  const guest = state.guest;
  const number = waNumber(guest.phone);
  const id = escapeHtml(guest.id);
  const msg = shareMessage(state);
  const label = (state.status === 'seen' || state.status === 'maybe') ? 'Remind' : 'WhatsApp';
  const href = number
    ? 'https://wa.me/' + number + '?text=' + encodeURIComponent(msg)
    : 'https://api.whatsapp.com/send?text=' + encodeURIComponent(msg);

  return '<a class="act act-primary" href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" data-sent="' + id + '">' + label + '</a>';
}

/* ───────────── rendering: tracker ───────────── */

function badge(status) {
  return '<span class="badge b-' + status + '">' + escapeHtml(STATUS_META[status].label) + '</span>';
}

function goalFormHtml() {
  return '<form class="goal-form" data-goal-form>' +
    '<label for="goal-input">Guest goal <span class="field-hint">how many people you plan to invite in total</span></label>' +
    '<div class="goal-row">' +
      '<input id="goal-input" name="goal" type="number" min="1" max="5000" inputmode="numeric" placeholder="e.g. 300" value="' + (goal || '') + '" required>' +
      '<button class="button button-primary button-small" type="submit">Save goal</button>' +
      (goal ? '<button class="button button-outline button-small" type="button" data-cancel-goal>Cancel</button>' : '') +
    '</div></form>';
}

function nudgeReason(state) {
  if (state.status === 'not_opened') return state.sent ? 'Link shared, not opened yet' : 'Invite not sent yet';
  if (state.status === 'seen') return 'Opened ' + (timeAgo(state.lastOpenedAt) || 'earlier') + ', no reply yet';
  return 'Said not sure' + (state.replyAt ? ' · ' + timeAgo(state.replyAt) : '');
}

function renderTracker() {
  if (!trackerBody || !stats) return;
  const s = stats;
  const hasGuests = s.invitations > 0;
  let html = '';

  // 1. Hero numbers
  const stillLabel = s.overBy ? 'Over goal by' : 'Still to invite';
  const stillValue = !s.goal ? '—' : (s.overBy || s.remaining);
  html += '<div class="tracker-hero">' +
    '<div class="hero-main"><span class="hero-big">' + s.people.attending + '</span>' +
      '<span class="hero-label">' + (s.people.attending === 1 ? 'person' : 'people') + ' confirmed</span>' +
      '<small>' + (s.confirmedFamilies ? s.confirmedFamilies + ' ' + (s.confirmedFamilies === 1 ? 'family' : 'families') + ' · ' + s.confirmedPersonal + ' personal' : (s.goal ? s.confirmedPctOfGoal + '% of your ' + s.goal + ' guest goal' : 'Set a guest goal to track your progress')) + '</small></div>' +
    '<dl class="hero-facts">' +
      '<div><dt>Guest goal</dt><dd>' + (s.goal || '—') + ' <button type="button" class="link-btn" data-edit-goal>' + (s.goal ? 'Edit' : 'Set') + '</button></dd></div>' +
      '<div><dt>Invited so far</dt><dd>' + s.invitedPeople + ' <small class="text-muted-12">people</small></dd><dd class="sub">' + s.totalFamilies + ' ' + (s.totalFamilies === 1 ? 'family' : 'families') + ' · ' + s.totalPersonal + ' personal</dd></div>' +
      '<div><dt>Family Invites</dt><dd>' + s.totalFamilies + ' <small class="text-muted-12">(' + s.confirmedFamilies + ' confirmed)</small></dd><dd class="sub">' + s.familySeats + ' total family seats</dd></div>' +
      '<div><dt>Personal Invites</dt><dd>' + s.totalPersonal + ' <small class="text-muted-12">(' + s.confirmedPersonal + ' confirmed)</small></dd><dd class="sub">' + s.personalSeats + ' total personal seats</dd></div>' +
    '</dl></div>';

  // 2. Goal form (always when no goal yet, or while editing)
  if (!s.goal || goalEditing) html += goalFormHtml();

  // 3. Progress bar
  if (hasGuests || s.goal) {
    const parts = s.segments.filter(seg => seg.people > 0);
    const labelParts = s.segments.filter(seg => seg.people > 0).map(seg =>
      seg.people + ' ' + (seg.key === 'remaining' ? 'still to invite' : STATUS_META[seg.key].label.toLowerCase()));
    html += '<div class="bar" role="img" aria-label="' + escapeHtml((s.goal ? 'Out of ' + s.goal + ' guests: ' : 'Guests: ') + (labelParts.join(', ') || 'none yet')) + '">' +
      parts.map(seg => '<span class="seg s-' + seg.key + '" style="width:' + seg.pct.toFixed(2) + '%" title="' +
        escapeHtml((seg.key === 'remaining' ? 'Still to invite' : STATUS_META[seg.key].label) + ': ' + seg.people) + '"></span>').join('') +
      '</div>';
  }

  // 4. Status tiles (click to filter the guest list)
  html += '<div class="tiles">' + STATUS_ORDER.map(key =>
    '<button type="button" class="tile t-' + key + '" data-filter="' + key + '" aria-pressed="' + (filter === key) + '">' +
      '<span>' + escapeHtml(STATUS_META[key].tile) + '</span><strong>' + s.people[key] + '</strong>' +
      '<small>' + plural(s.invites[key], 'invitation', 'invitations') + '</small></button>').join('') +
    (s.goal ? '<div class="tile tile-static t-remaining"><span>Still to invite</span><strong>' + s.remaining + '</strong><small>of ' + s.goal + ' goal</small></div>' : '') +
    '</div>';
  html += '<p class="tiles-note">Headcount counts all invited guests: ' + s.totalFamilies + ' families (' + s.familySeats + ' seats) and ' + s.totalPersonal + ' personal invites (' + s.personalSeats + ' seats).' +
    (s.seatsToPlan ? ' <b>Plan for ' + s.seatsToPlan + ' ' + (s.seatsToPlan === 1 ? 'seat' : 'seats') + '</b> (' + s.people.attending + ' confirmed + ' + s.people.maybe + ' not sure).' : '') + '</p>';

  // 5. Needs a nudge
  const priority = { not_opened: 0, seen: 1, maybe: 2 };
  const nudges = s.states.filter(st => st.status in priority)
    .sort((a, b) => priority[a.status] - priority[b.status]);
  if (nudges.length) {
    html += '<div class="subpanel"><h3>Needs a nudge <span class="count">' + nudges.length + '</span></h3><ul class="nudge-list">' +
      nudges.map(st => '<li class="nudge-item"><div>' + badge(st.status) + '<strong>' + escapeHtml(st.guest.guest_name || st.guest.name || 'Guest') + '</strong>' +
        '<small>' + escapeHtml(nudgeReason(st)) + '</small></div>' + shareAction(st) + '</li>').join('') +
      '</ul></div>';
  }

  // 6. Recent replies with wishes
  const replies = s.states.filter(st => Boolean(st.reply || ['attending', 'maybe', 'declined'].includes(st.status))).sort((a, b) => (b.replyAt || 0) - (a.replyAt || 0));
  html += '<div class="subpanel"><div class="panel-head panel-head-mb"><h3>Recent replies <span class="count">' + replies.length + '</span></h3>' +
    (replies.length ? '<button type="button" class="link-btn" data-filter="replies">View all in guest list ↓</button>' : '') + '</div>' +
    (replies.length
      ? '<ul class="reply-list">' + replies.map(st => {
          const wishText = (st.reply && (st.reply.wishes_message || st.reply.wishes || st.reply.note || st.reply.comment || ''))
            || (st.guest && (st.guest.wishes || st.guest.wishes_message || st.guest.note || st.guest.comment || ''))
            || '';
          const timeText = st.replyAt ? escapeHtml(timeAgo(st.replyAt) || 'recently') : 'recently';
          return '<li><div class="reply-top">' + badge(st.status) +
            '<strong>' + escapeHtml(st.guest.guest_name || st.guest.name || 'Guest') + '</strong>' +
            (st.status === 'attending' ? '<span class="muted">' + plural(st.attendingPeople, 'person', 'people') + '</span>' : '') +
            '<time>' + timeText + '</time></div>' +
            (wishText ? '<p class="reply-wish reply-wish-clickable" data-view-reply="' + escapeHtml(st.guest.id) + '" title="Click to view full message">“' + escapeHtml(wishText) + '”</p>' : '') + '</li>';
        }).join('') + '</ul>'
      : '<p class="helper">No replies yet. They will appear here, with any wishes, as guests respond.</p>') + '</div>';

  trackerBody.innerHTML = html;
}

/* ───────────── rendering: guest list ───────────── */

function renderChips() {
  const el = $('filter-chips');
  if (!el || !stats) return;
  const chips = [
    ['all', 'All', stats.invitations],
    ['family', 'Families', stats.totalFamilies],
    ['personal', 'Personal', stats.totalPersonal],
    ...STATUS_ORDER.map(k => [k, STATUS_META[k].tile, stats.invites[k]]),
    ['replies', 'Replies', stats.repliedInvites]
  ];
  el.innerHTML = chips.map(c => '<button type="button" class="chip" data-filter="' + c[0] + '" aria-pressed="' + (filter === c[0]) + '">' +
    escapeHtml(c[1]) + ' <span>' + c[2] + '</span></button>').join('');
}

function statusSub(state) {
  if (state.status === 'seen') {
    return 'Opened ' + (timeAgo(state.lastOpenedAt) || 'earlier') + (state.openCount > 1 ? ' · ' + state.openCount + ' times' : '');
  }
  if (state.status === 'not_opened') return state.sent ? 'Link shared' : 'Not sent yet';
  if (state.source === 'manual') return 'Marked by you';
  return state.replyAt ? 'Replied ' + timeAgo(state.replyAt) : '';
}

function guestRow(state, index = 0) {
  const g = state.guest;
  const id = escapeHtml(g.id || g.guest_id || g.invite_code);
  const isFam = state.isFamily;
  const typeTag = isFam ? 'Family' : 'Personal';
  const sub = [typeTag, g.category && g.category !== typeTag ? g.category : null, g.phone].filter(Boolean).join(' · ');
  const peopleCell = (state.status === 'attending' && state.attendingPeople < state.invitedPeople)
    ? state.attendingPeople + '<span> of ' + state.invitedPeople + '</span>'
    : (isFam ? state.invitedPeople + '<small class="text-muted-11-block">Family</small>' : state.invitedPeople + '<small class="text-muted-11-block">Personal</small>');

  let peopleMobileBadge = '';
  if (state.status === 'attending' && state.attendingPeople < state.invitedPeople) {
    peopleMobileBadge = state.attendingPeople + ' of ' + state.invitedPeople;
  } else if (state.status === 'attending') {
    peopleMobileBadge = state.attendingPeople + ' ' + (state.attendingPeople === 1 ? 'person' : 'people');
  } else {
    peopleMobileBadge = state.invitedPeople + ' ' + (state.invitedPeople === 1 ? 'person' : 'people');
  }

  const phoneDetail = [g.category && g.category !== typeTag ? g.category : null, g.phone || 'No phone'].filter(Boolean).join(' · ');

  let wishHtml = '';
  const guestWish = (state.reply && (state.reply.wishes_message || state.reply.wishes || state.reply.note || '')) || '';
  if (guestWish) {
    wishHtml = '<div class="g-wish" data-view-reply="' + id + '" title="Click to view message">“' + escapeHtml(guestWish) + '”</div>';
  } else if (filter === 'replies') {
    wishHtml = '<div class="g-no-wish">No message written</div>';
  }

  const hasReplyDetails = Boolean(guestWish || state.reply || ['attending', 'maybe', 'declined'].includes(state.status));
  const replyMenuOption = hasReplyDetails
    ? '<button type="button" data-view-reply="' + id + '">' + (guestWish ? 'View reply message' : 'View reply details') + '</button>'
    : '';

  const displayName = g.guest_name || g.name || 'Guest';

  return '<tr>' +
    '<td class="g-idx">' + (index + 1) + '</td>' +
    '<td class="g-name">' +
      '<div class="g-card-top-left"><span class="g-card-num">#' + (index + 1) + '</span><strong class="g-name-text">' + escapeHtml(displayName) + '</strong></div>' +
      '<small class="g-desktop-sub">' + escapeHtml(sub || 'No phone added') + '</small>' +
      (wishHtml ? '<div class="g-desktop-wish">' + wishHtml + '</div>' : '') +
    '</td>' +
    '<td class="g-people" data-label="People">' +
      '<div class="g-desktop-people">' + peopleCell + '</div>' +
      '<div class="g-mobile-mid">' +
        '<span class="g-mid-phone"><span class="g-mid-type">' + typeTag + '</span> · ' + escapeHtml(phoneDetail) + '</span>' +
        '<span class="g-mid-people">👥 ' + escapeHtml(peopleMobileBadge) + '</span>' +
      '</div>' +
      (wishHtml ? '<div class="g-mobile-wish">' + wishHtml + '</div>' : '') +
    '</td>' +
    '<td class="g-status"><div class="g-status-wrap">' + badge(state.status) + '<small>' + escapeHtml(statusSub(state)) + '</small></div></td>' +
    '<td class="g-actions"><div class="row-actions">' + shareAction(state) +
      '<details class="menu"><summary class="icon-btn" aria-label="More actions for ' + escapeHtml(displayName) + '">⋯</summary>' +
      '<div class="menu-list">' +
        '<button type="button" data-copy="' + escapeHtml(invitationUrl(g)) + '">Copy invite link</button>' +
        replyMenuOption +
        '<button type="button" data-edit="' + id + '">Edit details</button>' +
        '<button type="button" class="danger" data-delete="' + id + '">Delete guest</button>' +
      '</div></details></div></td></tr>';
}

function renderGuestList() {
  if (!guestWrap || !stats) return;
  const q = query.trim().toLowerCase();
  const rows = stats.states.filter(st => {
    if (filter === 'family') {
      if (!st.isFamily) return false;
    } else if (filter === 'personal') {
      if (st.isFamily) return false;
    } else if (filter === 'replies') {
      const isReplied = Boolean(st.reply || ['attending', 'maybe', 'declined'].includes(st.status));
      if (!isReplied) return false;
    } else if (filter !== 'all' && st.status !== filter) {
      return false;
    }
    if (!q) return true;
    const g = st.guest;
    return [g.guest_name, g.phone, g.category].some(v => String(v || '').toLowerCase().includes(q));
  });

  const line = $('guest-summary-line');
  if (line) {
    const scrollHint = rows.length > 5 ? '<span class="scroll-table-hint"> · Scroll table to view all</span>' : '';
    if (filter === 'replies') {
      line.innerHTML = plural(rows.length, 'reply', 'replies') + ' received · Click messages to view full details' + scrollHint;
    } else {
      line.innerHTML = stats.invitations
        ? plural(stats.invitations, 'invitation', 'invitations') + ' · ' + plural(stats.invitedPeople, 'person', 'people') +
          (rows.length !== stats.invitations ? ' · showing ' + rows.length : '') + scrollHint
        : 'Nobody added yet';
    }
  }

  if (!stats.invitations) {
    guestWrap.innerHTML = '<div class="empty"><p>No guests yet. Add your first guest, or import a whole list from Excel.</p>' +
      '<button type="button" class="button button-outline button-small btn-mr-8" data-add-personal>👤＋ Personal Invite</button>' +
      '<button type="button" class="button button-primary button-small" data-add-family>👨‍👩‍👧‍👦＋ Family Invitation</button></div>';
    return;
  }
  if (!rows.length) {
    guestWrap.innerHTML = '<div class="empty"><p>' + (filter === 'replies' ? 'No replies received yet.' : 'No guests match this filter.') + '</p>' +
      '<button type="button" class="button button-outline button-small" data-filter="all" data-clear-search>Show everyone</button></div>';
    return;
  }

  const totalRows = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / GUESTS_PER_PAGE));
  if (guestPage > totalPages) guestPage = totalPages;
  if (guestPage < 1) guestPage = 1;
  const startIdx = (guestPage - 1) * GUESTS_PER_PAGE;
  const endIdx = Math.min(startIdx + GUESTS_PER_PAGE, totalRows);
  const pageRows = rows.slice(startIdx, endIdx);

  const paginationHtml = totalRows > GUESTS_PER_PAGE ? `
    <div class="guest-pagination" style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:var(--bg-card,#fff);border:1px solid var(--border,#e2d9cc);border-top:0;border-radius:0 0 10px 10px;font-size:13px;flex-wrap:wrap;gap:8px;">
      <span style="color:var(--text-muted,#786c5e);">Showing ${startIdx + 1}–${endIdx} of ${totalRows} guests</span>
      <div style="display:flex;align-items:center;gap:8px;">
        <button type="button" class="button button-outline button-small" data-guest-nav="prev" ${guestPage <= 1 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>← Previous</button>
        <span style="font-weight:600;padding:0 6px;">Page ${guestPage} of ${totalPages}</span>
        <button type="button" class="button button-outline button-small" data-guest-nav="next" ${guestPage >= totalPages ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>Next →</button>
      </div>
    </div>
  ` : '';

  guestWrap.innerHTML = '<table class="guest-table"><thead><tr><th class="th-idx">#</th><th>Guest</th><th>People</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
    pageRows.map((st, idx) => guestRow(st, startIdx + idx)).join('') + '</tbody></table>' + paginationHtml;
}

function renderAll() {
  if (!dashboard) return;
  stats = computeStats({ guests: dashboard.guests || [], rsvps: dashboard.rsvps || [], opens, goal });
  renderTracker();
  renderChips();
  renderGuestList();
  renderTimeline(dashboard.events || []);
}

function setFilter(next, { scroll = false } = {}) {
  filter = next;
  guestPage = 1;
  renderTracker();
  renderChips();
  renderGuestList();
  if (scroll) {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('guest-panel').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
}

function renderTimeline(events) {
  const list = events || [];
  const el = $('timeline');
  if (!el) return;
  if (!list.length) {
    el.innerHTML = '<li><strong>No events added</strong></li>';
    return;
  }

  const evStats = computeEventStats(list, stats ? stats.states : []);
  el.innerHTML = evStats.map((ev, idx) => {
    const note = ev.note ? ' · ' + escapeHtml(ev.note) : '';
    const isOpen = expandedTimelineEvents.has(idx);
    const isZero = ev.totalPeople === 0;
    const countBtn = '<button type="button" class="timeline-count-btn' + (isOpen ? ' is-open' : '') + (isZero ? ' is-zero' : '') + '" data-timeline-idx="' + idx + '" aria-expanded="' + isOpen + '" aria-controls="timeline-guests-' + idx + '" title="Tap to view coming guests">' +
      '<span class="timeline-count-num">' + ev.totalPeople + '</span>' +
      '<span class="timeline-count-lbl">coming</span>' +
      '<span class="timeline-count-chev" aria-hidden="true">' + (isOpen ? '▴' : '▾') + '</span>' +
    '</button>';

    const attendeesBody = ev.attendees.length
      ? '<ol class="timeline-guest-list">' + ev.attendees.map((att, sIdx) =>
          '<li class="timeline-guest-item">' +
            '<span class="timeline-sno">' + (sIdx + 1) + '</span>' +
            '<span class="timeline-gname">' + escapeHtml(att.guestName) + '</span>' +
            '<span class="timeline-gpeople">' + att.people + ' ' + (att.people === 1 ? 'person' : 'people') + '</span>' +
          '</li>'
        ).join('') + '</ol>'
      : '<p class="timeline-guest-empty">No guests confirmed for ' + escapeHtml(ev.event_name) + ' yet.</p>';

    const scrollHintHtml = ev.attendees.length > 4 ? '<span class="timeline-scroll-hint">Scroll list ↕</span>' : '';
    const drawerSubHtml = ev.attendees.length
      ? '<span class="timeline-drawer-meta">' + plural(ev.attendees.length, 'invite', 'invites') + ' · ' + plural(ev.totalPeople, 'person', 'people') + (scrollHintHtml ? ' · ' : '') + scrollHintHtml + '</span>'
      : '';

    const panelHtml = '<div id="timeline-guests-' + idx + '" class="timeline-guests-drawer"' + (isOpen ? '' : ' hidden') + '>' +
      '<div class="timeline-drawer-head">' +
        '<span class="timeline-drawer-title">✦ Coming for ' + escapeHtml(ev.event_name) + '</span>' +
        drawerSubHtml +
      '</div>' +
      attendeesBody +
    '</div>';

    return '<li class="timeline-row">' +
      '<time>' + escapeHtml(formatDate(ev.event_date)) + '</time>' +
      '<strong class="timeline-ev-name">' + escapeHtml(ev.event_name) + '</strong>' +
      '<small class="timeline-ev-meta">' + escapeHtml(ev.event_time || '') + note + '</small>' +
      countBtn +
      panelHtml +
    '</li>';
  }).join('');
}

function renderDashboard(data) {
  dashboard = data;
  if (loading) loading.hidden = true;
  if (errorState) errorState.hidden = true;
  if (dashboardContent) dashboardContent.hidden = false;

  const setTxt = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };

  // Retrieve stored order metadata if available in localStorage
  let orderObj = {};
  try {
    if (typeof localStorage !== 'undefined') {
      const rawOrder = localStorage.getItem('primeecard_order_' + orderReference)
        || localStorage.getItem('primeecard_last_order');
      if (rawOrder) orderObj = JSON.parse(rawOrder);
    }
  } catch {}

  const coupleTitle = (data && data.wedding && data.wedding.couple_name)
    ? data.wedding.couple_name
    : ((orderObj && (orderObj.couple_name || (orderObj.groom_name && orderObj.bride_name ? (orderObj.groom_name + ' & ' + orderObj.bride_name) : ''))) || 'Gouri & Tanmay');
  setTxt('couple-title', coupleTitle);

  const rawEvDate = (data && (data.event_date || (data.wedding && data.wedding.event_date))) || (orderObj && orderObj.event_date);
  const evDateFormatted = formatDate(rawEvDate);
  const weddingDateEl = $('wedding-date');
  if (weddingDateEl) {
    if (evDateFormatted && evDateFormatted !== 'Not set') {
      weddingDateEl.innerHTML = 'Event Date: <span class="event-date-underline">' + escapeHtml(evDateFormatted) + '</span>';
    } else {
      weddingDateEl.innerHTML = 'Event Date: <span class="event-date-underline">Not Set (Set Event Date)</span>';
    }
  }

  const orderRefText = (data && data.order_reference) ? data.order_reference : (orderReference || 'ORD-75018908');
  setTxt('order-reference', orderRefText);
  setTxt('package-name', (data && data.package) ? data.package : 'Standard Package');
  setTxt('order-status', (data && data.order_status) ? data.order_status : 'Order Received');
  setTxt('payment-status', (data && data.payment_status) ? data.payment_status : 'Pending Verification');

  const listPrice = (data && data.list_price_paise != null) ? Number(data.list_price_paise) : 400000;
  const discount = (data && data.discount_paise != null) ? Number(data.discount_paise) : 100000;
  const advanceExpected = (data && data.advance_expected_paise != null) ? Number(data.advance_expected_paise) : 150000;
  const advanceVerified = (data && data.advance_verified_paise != null) ? Number(data.advance_verified_paise) : 300000;
  const rawBalance = (data && data.balance_paise != null) ? Number(data.balance_paise) : (listPrice - discount - advanceVerified);
  const balance = Math.max(0, rawBalance);

  setTxt('list-price', formatMoney(listPrice));
  setTxt('discount', formatMoney(discount));
  setTxt('advance-expected', formatMoney(advanceExpected));
  setTxt('advance-verified', formatMoney(advanceVerified));
  setTxt('balance', formatMoney(balance));

  // 1. Populate Wedding Soundtrack information (strictly order-scoped; avoid cross-customer bleed)
  const songTitle = (data && (data.music_title || (data.wedding && data.wedding.music_title)))
    || orderObj.music_title
    || (orderObj.wedding && orderObj.wedding.music_title)
    || (typeof localStorage !== 'undefined' && (
      localStorage.getItem('wedding_music_title_' + orderReference)
      || localStorage.getItem('wedding_music_title_default')
    ))
    || 'Ambient Instrumental (Default)';

  const songUrl = (data && (data.music_url || (data.wedding && data.wedding.music_url)))
    || orderObj.music_url
    || (orderObj.wedding && orderObj.wedding.music_url)
    || (typeof localStorage !== 'undefined' && (
      localStorage.getItem('wedding_music_url_' + orderReference)
      || localStorage.getItem('wedding_music_url_default')
    ))
    || './music/din-shagna-da.mp3';

  const cleanSoundtrack = String(songTitle || '').replace(/\s*\(Default\)/i, '').replace(/Ambient\s*/i, '').trim() || 'Instrumental';
  setTxt('soundtrack-title', cleanSoundtrack);
  setTxt('metric-soundtrack', cleanSoundtrack);

  // 2. Resolve selected template style for preview button
  const localTpl = (typeof localStorage !== 'undefined' && (
    localStorage.getItem(templateKey(orderReference))
    || localStorage.getItem('customer-dashboard-template-' + orderReference)
    || localStorage.getItem('customer-dashboard-template-default')
    || localStorage.getItem('selected_invitation_template')
    || localStorage.getItem('selected_template_id')
  )) || null;

  const dbTpl = (data && data.wedding && (data.wedding.template_id || data.wedding.template_style))
    || (data && (data.template_id || data.template_style))
    || orderObj.template_style
    || orderObj.template_id
    || (orderObj.wedding && (orderObj.wedding.template_style || orderObj.wedding.template_id))
    || null;

  const chosenTemplate = (localTpl && localTpl !== 'template-02' && (!dbTpl || dbTpl === 'template-02'))
    ? localTpl
    : (dbTpl || localTpl || 'template-02');

  currentActiveTemplate = chosenTemplate;
  if (localTpl && localTpl !== 'template-02' && (!dbTpl || dbTpl === 'template-02')) {
    dashboardRequest('update_template', { template_style: chosenTemplate }).catch(() => {});
  }

  const previewLink = $('preview-link');
  if (previewLink) {
    const baseCode = (data && data.preview_guest_code) ? data.preview_guest_code : '9D6JGSQY7YD8';
    previewLink.href = `${getInvitationBaseUrl()}?code=${encodeURIComponent(baseCode)}&template=${encodeURIComponent(chosenTemplate)}`;
  }

  // 3. Populate Template Identifier & Timestamps
  const templateName = formatTemplateLabel(chosenTemplate);
  setTxt('template-name', templateName);
  setTxt('welcome-template-title', templateName);

  const isConfirmed = Boolean(
    data?.order_status === 'Confirmed'
    || (data?.advance_verified_paise || 0) > 0
    || data?.is_verified === true
    || orderObj?.order_status === 'Confirmed'
  );
  const activatedTimestamp = data?.activated_at || orderObj?.activated_at || (isConfirmed ? (data?.verified_at || orderObj?.verified_at) : null);
  const bookingPlacedAt = activatedTimestamp ? formatISTDateTime(activatedTimestamp) : (data?.created_at ? formatISTDateTime(data.created_at) : 'Pending Activation');
  
  // Format for clean 4-card overview
  const bookingDateOnly = bookingPlacedAt.includes(',') ? bookingPlacedAt.split(',')[0].trim() : bookingPlacedAt;
  const bookingTimeOnly = bookingPlacedAt.includes(',') ? (bookingPlacedAt.split(',')[1] || '').trim() : '';
  setTxt('booking-placed-at', bookingDateOnly);
  const bookingSubEl = $('booking-time-sub');
  if (bookingSubEl) bookingSubEl.textContent = isConfirmed ? 'Confirmed' : 'Pending Verification';

  const orderStatusBadge = $('order-status-badge');
  if (orderStatusBadge) {
    if (isConfirmed) {
      orderStatusBadge.className = 'badge-status-pill badge-confirmed';
      orderStatusBadge.textContent = '● Confirmed';
    } else {
      orderStatusBadge.className = 'badge-status-pill badge-pending';
      orderStatusBadge.textContent = '● ' + ((data && data.order_status) || 'Pending Verification');
    }
  }

  const isFullyPaid = balance <= 0 || (advanceVerified > 0 && advanceVerified >= (listPrice - discount)) || (data && data.payment_status === 'Paid');
  setTxt('payment-status-sub', isFullyPaid ? 'Fully Paid' : (data && data.payment_status ? data.payment_status : 'Pending Verification'));

  const expiryInfo = calculateExpiryInfo(activatedTimestamp, data?.expires_at || orderObj?.expires_at);
  const expiryEl = $('card-expiry-display');
  const expBadgeEl = $('card-expiry-badge');
  if (expiryEl) {
    if (expiryInfo.isActivated) {
      expiryEl.textContent = expiryInfo.formattedDate;
      if (expBadgeEl) expBadgeEl.textContent = expiryInfo.daysLeft > 0 ? (expiryInfo.daysLeft + ' days left') : 'Expired';
    } else {
      expiryEl.textContent = '25 Feb 2027';
      if (expBadgeEl) expBadgeEl.textContent = '88 days left';
    }
  }

  // Footer line
  const amountPaid = (advanceVerified > 0) ? advanceVerified : Math.max(0, listPrice - discount);
  setTxt('overview-paid-amount', formatMoney(amountPaid));
  const paidStatusEl = $('overview-paid-status');
  if (paidStatusEl) paidStatusEl.textContent = isFullyPaid ? 'Fully Paid' : 'Pending Verification';

  // Modal data population
  setTxt('modal-order-ref', orderRefText);
  setTxt('modal-template', formatTemplateNumber(chosenTemplate).replace('Template ', ''));
  setTxt('modal-soundtrack', cleanSoundtrack);
  setTxt('modal-booking-date', bookingDateOnly + (bookingTimeOnly ? ', ' + bookingTimeOnly : ''));
  setTxt('modal-list-price', formatMoney(listPrice));
  const promoCodeText = (data && data.promo_code) || orderObj.promo_code || 'WELCOME1000';
  setTxt('modal-promo-code', promoCodeText);
  setTxt('modal-discount', '- ' + formatMoney(discount > 0 ? discount : 100000));
  const totalPayable = Math.max(0, listPrice - (discount > 0 ? discount : 100000));
  setTxt('modal-total-payable', formatMoney(totalPayable));
  const advPaid = Math.round(totalPayable / 2);
  setTxt('modal-advance-paid', formatMoney(advPaid));
  setTxt('modal-advance-date', 'Paid on ' + bookingDateOnly);
  const finPaid = totalPayable - advPaid;
  setTxt('modal-final-payment', formatMoney(finPaid));
  setTxt('modal-final-date', 'Paid on ' + bookingDateOnly);
  setTxt('modal-balance', formatMoney(balance));
  const modalPaidBadge = $('modal-paid-badge');
  if (modalPaidBadge) {
    modalPaidBadge.textContent = isFullyPaid ? 'Fully Paid' : 'Balance Due';
  }

  // Bind copy button
  const copyBtn = $('copy-order-ref-btn');
  if (copyBtn && !copyBtn.dataset.bound) {
    copyBtn.dataset.bound = 'true';
    copyBtn.addEventListener('click', () => {
      const ref = $('order-reference')?.textContent || orderReference;
      if (ref && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(ref).then(() => {
          toast('Order reference copied: ' + ref + ' 📋');
        }).catch(() => {
          toast('Copied: ' + ref);
        });
      } else {
        toast('Order Reference: ' + ref);
      }
    });
  }

  // Bind invoice modal controls
  const invModal = $('invoice-modal');
  if (invModal && !invModal.dataset.bound) {
    invModal.dataset.bound = 'true';
    $('open-invoice-modal')?.addEventListener('click', () => openDialog(invModal));
    $('close-invoice-modal')?.addEventListener('click', () => closeDialog(invModal));
    invModal.addEventListener('click', (e) => {
      if (e.target === invModal) closeDialog(invModal);
    });
    $('print-receipt-btn')?.addEventListener('click', () => window.print());
    $('download-invoice-btn')?.addEventListener('click', () => window.print());
  }

  const guestLinks = $('generate-guest-links');
  if (guestLinks) guestLinks.href = '../guest-list.html?w=' + encodeURIComponent((data && data.wedding_id) ? data.wedding_id : '');

  renderAll();
}

/* ───────────── loading ───────────── */

let activeRefreshPromise = null;

async function syncCachedMediaIfMissingOnServer(data) {
  const normalizedRef = normalizeOrderReference(orderReference);
  if (!normalizedRef || typeof localStorage === 'undefined') return;
  const syncKey = 'primeecard_media_synced_' + normalizedRef;
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(syncKey) === '1') return;
  } catch (_) {}

  let cachedOrder = {};
  try {
    const raw = localStorage.getItem('primeecard_order_' + normalizedRef) || localStorage.getItem('primeecard_order_' + orderReference);
    if (raw) cachedOrder = JSON.parse(raw) || {};
  } catch (_) {}

  const w = (data && data.wedding) || {};
  const cleanUrl = v => (typeof v === 'string' && v.trim() && !v.trim().startsWith('blob:')) ? v.trim() : '';
  const cleanTextField = v => (typeof v === 'string' && v.trim()) ? v.trim().slice(0, 250) : '';
  const groom = !w.groom_photo && !w.image1 ? cleanUrl(cachedOrder.groom_photo || localStorage.getItem('wedding_groom_photo_' + normalizedRef)) : '';
  const bride = !w.bride_photo && !w.image2 ? cleanUrl(cachedOrder.bride_photo || localStorage.getItem('wedding_bride_photo_' + normalizedRef)) : '';
  const couple = !w.couple_photo && !w.image3 ? cleanUrl(cachedOrder.couple_photo || cachedOrder.hero_image || localStorage.getItem('wedding_couple_photo_' + normalizedRef)) : '';
  const venue = !w.venue_photo && !w.image4 ? cleanUrl(cachedOrder.venue_photo || cachedOrder.venue_image || localStorage.getItem('wedding_venue_photo_' + normalizedRef)) : '';
  const bg = !w.landing_background && !w.image5 ? cleanUrl(cachedOrder.landing_background || cachedOrder.page_background || localStorage.getItem('wedding_landing_background_' + normalizedRef)) : '';
  const music = !(data && data.music_url) && !w.music_url ? cleanUrl(cachedOrder.music_url || localStorage.getItem('wedding_music_url_' + normalizedRef)) : '';
  const musicTitle = cleanUrl(cachedOrder.music_title || localStorage.getItem('wedding_music_title_' + normalizedRef));
  const brideAddr = !cleanTextField(w.bride_address) ? cleanTextField(cachedOrder.bride_address || localStorage.getItem('wedding_bride_address_' + normalizedRef)) : '';
  const groomAddr = !cleanTextField(w.groom_address) ? cleanTextField(cachedOrder.groom_address || localStorage.getItem('wedding_groom_address_' + normalizedRef)) : '';

  if (!groom && !bride && !couple && !venue && !bg && !music && !brideAddr && !groomAddr) return;

  try {
    await callRpc('save_order_media', {
      p_order_reference: normalizedRef,
      p_media: {
        groom_photo: groom,
        bride_photo: bride,
        couple_photo: couple,
        venue_photo: venue,
        landing_background: bg,
        music_url: music,
        music_title: musicTitle,
        bride_address: brideAddr,
        groom_address: groomAddr
      },
      p_access_token: dashboardToken || ''
    });
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(syncKey, '1');
  } catch (_) {
    // Non-fatal: save_order_media RPC may not be installed on older DB environments yet
  }
}

async function refreshDashboard() {
  if (activeRefreshPromise) return activeRefreshPromise;

  const normalizedRef = normalizeOrderReference(orderReference);
  if (!normalizedRef) {
    showError('Enter your Order Reference ID and registered mobile number to open your private dashboard.');
    return;
  }

  activeRefreshPromise = (async () => {
    try {
      // Sequential load: confirm order exists before querying guest tracking RPC
      const data = await dashboardRequest('load');
      syncCachedMediaIfMissingOnServer(data).catch(() => {});
      if (data && data.wedding && typeof localStorage !== 'undefined') {
        try {
          if (data.wedding.bride_address) localStorage.setItem('wedding_bride_address_' + normalizedRef, String(data.wedding.bride_address).trim());
          if (data.wedding.groom_address) localStorage.setItem('wedding_groom_address_' + normalizedRef, String(data.wedding.groom_address).trim());
        } catch (_) {}
      }
      const hasEmbeddedTracking = (
        data &&
        data.target_guest_count !== undefined &&
        data.target_guest_count !== null
      );
      const tracking = hasEmbeddedTracking ? null : await loadTracking();

    const serverGuests = Array.isArray(data.guests) ? data.guests : [];
    const previewCode = data.preview_guest_code;
    const cleanServerGuests = serverGuests.filter(g => {
      if (previewCode && g.invite_code === previewCode && !g._userEdited) return false;
      if (g.category === 'preview' && !g._userEdited) return false;
      if (g.guest_name === 'Sample Preview Guest' && !g._userEdited) return false;
      return true;
    });

    const stored = getStoredLocalGuests(orderReference);
    if (stored !== null && Array.isArray(stored) && stored.length > 0) {
      // Merge server guests (source of truth for invite_code and id) with local guests
      const mergedGuests = [...cleanServerGuests];
      const unsyncedToPush = [];

      for (const lg of stored) {
        if (!lg) continue;
        const normLgName = (lg.guest_name || lg.name || '').trim().toLowerCase();
        const normLgPhone = normalizePhone10(lg.phone);

        // Find match in server guests
        const matchIdx = mergedGuests.findIndex(sg =>
          (sg.id && lg.id && String(sg.id) === String(lg.id)) ||
          (sg.invite_code && lg.invite_code && sg.invite_code.toUpperCase() === lg.invite_code.toUpperCase()) ||
          (normLgName && (sg.guest_name || '').trim().toLowerCase() === normLgName && (!normLgPhone || normalizePhone10(sg.phone) === normLgPhone))
        );

        if (matchIdx !== -1) {
          // Server guest is source of truth for DB invite_code and id, but retain local user edits
          mergedGuests[matchIdx] = {
            ...lg,
            id: mergedGuests[matchIdx].id || lg.id,
            invite_code: mergedGuests[matchIdx].invite_code || lg.invite_code,
            family_members: mergedGuests[matchIdx].family_members || lg.family_members || 1
          };
        } else if (lg._userEdited) {
          // Unsynced guest added offline
          mergedGuests.push(lg);
          unsyncedToPush.push(lg);
        }
      }

      data.guests = mergedGuests;
      saveLocalGuests(orderReference, data.guests);

      if (unsyncedToPush.length > 0) {
        dashboardRequest('add_guests', { guests: unsyncedToPush }).catch(() => {});
      }
    } else {
      data.guests = cleanServerGuests;
      saveLocalGuests(orderReference, data.guests);
    }

    opens = {};
    for (const g of cleanServerGuests) {
      if (g && g.invite_code && ((Number(g.open_count) || 0) > 0 || g.first_opened_at || g.last_opened_at)) {
        opens[g.invite_code] = {
          invite_code: g.invite_code,
          first_opened_at: g.first_opened_at || null,
          last_opened_at: g.last_opened_at || null,
          open_count: Number(g.open_count) || 0
        };
      }
    }
    for (const item of (tracking && Array.isArray(tracking.opens)) ? tracking.opens : []) {
      if (item && item.invite_code) opens[item.invite_code] = item;
    }

    goal = resolveGoal(data, tracking);

    const localRsvps = getStoredLocalRsvps(orderReference);
    if (Array.isArray(localRsvps) && localRsvps.length) {
      data.rsvps = Array.isArray(data.rsvps) ? data.rsvps : [];
      const seen = new Set();
      for (const r of data.rsvps) {
        if (r.id) seen.add(String(r.id));
        if (r.invite_code) seen.add('c_' + String(r.invite_code).toLowerCase().trim());
        if (r.guest_id) seen.add('g_' + String(r.guest_id));
      }
      const toSync = [];
      for (const lr of localRsvps) {
        const lrCodeKey = lr.invite_code ? ('c_' + String(lr.invite_code).toLowerCase().trim()) : null;
        const lrGidKey = lr.guest_id ? ('g_' + String(lr.guest_id)) : null;
        const hasId = lr.id && seen.has(String(lr.id));
        const hasCode = lrCodeKey && seen.has(lrCodeKey);
        const hasGid = lrGidKey && seen.has(lrGidKey);

        const matchIdx = data.rsvps.findIndex(r =>
          (r.id && lr.id && String(r.id) === String(lr.id)) ||
          (lrCodeKey && r.invite_code && ('c_' + String(r.invite_code).toLowerCase().trim()) === lrCodeKey) ||
          (lrGidKey && r.guest_id && ('g_' + String(r.guest_id)) === lrGidKey)
        );
        if (matchIdx !== -1) {
          const sr = data.rsvps[matchIdx];
          if (!sr.wishes_message && (lr.wishes_message || lr.wishes || lr.note)) {
            sr.wishes_message = lr.wishes_message || lr.wishes || lr.note;
          }
          if (sr.attending_events == null && Array.isArray(lr.attending_events)) {
            sr.attending_events = lr.attending_events;
          }
        } else if (!hasId && !hasCode && !hasGid) {
          data.rsvps.push(lr);
          if (lr.id) seen.add(String(lr.id));
          if (lrCodeKey) seen.add(lrCodeKey);
          if (lrGidKey) seen.add(lrGidKey);
          toSync.push(lr);
        }
      }
      if (toSync.length > 0) {
        dashboardRequest('sync_rsvps', { rsvps: toSync }).catch(() => {});
      }
    }

    renderDashboard(data);

    // Only retry an unsynced local goal if the server does not have one yet.
    const serverGoal = resolveServerGoal(data, tracking);
    const local = readLocalGoal(orderReference);
    if (!serverGoal && local && local.synced === false && local.value > 0) {
      syncGoal(local.value, { silent: true });
    }
  } catch (err) {
    console.error('Dashboard load error:', err);
    if (err && err.isNotFound) {
      showError(
        `Order "${normalizeOrderReference(orderReference)}" was not found (${err.code || err.status || 'P0002'}). Please verify your Order Reference ID or sign in below.`,
        { isNotFound: true }
      );
    } else {
      showError((err && err.message) || 'Failed to load dashboard.');
    }
  } finally {
    activeRefreshPromise = null;
  }
  })();
  return activeRefreshPromise;
}

async function syncGoal(value, { silent = false } = {}) {
  const normalizedRef = normalizeOrderReference(orderReference);
  if (!normalizedRef) return false;
  try {
    await callRpc('set_guest_goal', { p_order_reference: normalizedRef, p_target: value });
    writeLocalGoal(orderReference, value, true);
    return true;
  } catch (error) {
    console.warn('Goal sync notice:', error.message);
    writeLocalGoal(orderReference, value, false);
    if (!silent) toast('Goal saved on this device. Server sync is not available yet.');
    return false;
  }
}

/* ───────────── guest actions ───────────── */

function guestPayload(guest) {
  const isFam = Boolean(guest.with_family === true || String(guest.category || '').toLowerCase() === 'family');
  const count = Math.max(1, Math.floor(Number(guest.family_members || guest.persons)) || 1);
  return {
    guest_name: guest.guest_name,
    family_members: count,
    persons: count,
    phone: guest.phone || '',
    category: guest.category || (isFam ? 'Family' : 'Person'),
    city_address: guest.city_address || '',
    with_family: isFam,
    invite_sent: Boolean(guest.invite_sent),
    invite_code: guest.invite_code || ''
  };
}

function markSent(guestId) {
  const guest = (dashboard.guests || []).find(g => String(g.id || g.guest_id || '') === String(guestId) || g.invite_code === guestId);
  if (!guest || guest.invite_sent) return;
  guest.invite_sent = true;
  saveLocalGuests(orderReference, dashboard.guests);
  // Re-render after the browser has followed the WhatsApp link.
  setTimeout(renderAll, 200);
  dashboardRequest('update_guest', { guest_id: guest.id, guest: guestPayload(guest) })
    .catch(e => console.warn('Server update_guest notice:', e.message));
}

function updateInviteTypeFields(isFam) {
  const hint = $('people-field-hint');
  const label = $('people-field-label');
  if (label && label.firstChild) {
    label.firstChild.textContent = isFam ? 'Number of family members ' : 'People in this invitation ';
  }
  if (hint) {
    hint.textContent = isFam ? '(Family capacity)' : '(including the guest)';
  }
}

function openGuestForm(guest, defaultType = 'personal') {
  guestForm.reset();
  const editing = Boolean(guest);
  const isFam = editing
    ? Boolean(guest.with_family === true || String(guest.category || '').toLowerCase() === 'family')
    : (defaultType === 'family');

  $('guest-dialog-title').textContent = editing
    ? (isFam ? 'Edit Family Invitation' : 'Edit Personal Invite')
    : (isFam ? 'Add Family Invitation' : 'Add Personal Invite');
  $('save-another').hidden = editing;
  $('save-guest').textContent = editing ? 'Save changes' : (isFam ? 'Save Family Invitation' : 'Save Personal Invite');
  $('guest-form-error').hidden = true;

  const typeRadios = guestForm.elements.invite_type;
  if (typeRadios) {
    if (typeRadios.value !== undefined) {
      typeRadios.value = isFam ? 'family' : 'personal';
    } else {
      for (const r of typeRadios) r.checked = (r.value === (isFam ? 'family' : 'personal'));
    }
  }

  guestForm.elements.guest_id.value = editing ? (guest.id || guest.guest_id || '') : '';
  if (guestForm.elements.invite_code) {
    guestForm.elements.invite_code.value = editing ? (guest.invite_code || '') : '';
  }
  guestForm.elements.guest_name.value = editing ? (guest.guest_name || '') : '';
  const currentCount = editing ? (guest.family_members || guest.persons || 1) : (isFam ? 4 : 1);
  guestForm.elements.family_members.value = currentCount;
  guestForm.elements.phone.value = editing ? (guest.phone || '') : '';
  guestForm.elements.category.value = editing ? (guest.category || (isFam ? 'Family' : 'Person')) : (isFam ? 'Family' : 'Person');
  guestForm.elements.city_address.value = editing ? (guest.city_address || '') : '';

  updateInviteTypeFields(isFam);
  openDialog(guestDialog);
  guestForm.elements.guest_name.focus();
}

// Handle switching between Personal and Family invite types inside the modal
const typeRadioNodes = guestForm.querySelectorAll('input[name="invite_type"]');
typeRadioNodes.forEach(radio => {
  radio.addEventListener('change', () => {
    const isFam = radio.value === 'family';
    updateInviteTypeFields(isFam);
    if (isFam && Number(guestForm.elements.family_members.value) === 1) {
      guestForm.elements.family_members.value = 4;
    } else if (!isFam && Number(guestForm.elements.family_members.value) === 4) {
      guestForm.elements.family_members.value = 1;
    }
    if (isFam && guestForm.elements.category.value === 'Person') {
      guestForm.elements.category.value = 'Family';
    } else if (!isFam && guestForm.elements.category.value === 'Family') {
      guestForm.elements.category.value = 'Person';
    }
  });
});

guestForm.addEventListener('submit', async event => {
  event.preventDefault();
  const again = event.submitter && event.submitter.value === 'another';
  const values = Object.fromEntries(new FormData(guestForm));
  const name = String(values.guest_name || '').trim();
  const errorEl = $('guest-form-error');
  if (!name) {
    errorEl.textContent = 'Please enter the guest’s name.';
    errorEl.hidden = false;
    guestForm.elements.guest_name.focus();
    return;
  }
  errorEl.hidden = true;

  const isFamilyMode = (values.invite_type === 'family' || (!values.invite_type && String(values.category || '').toLowerCase() === 'family'));
  const people = Math.min(20, Math.max(1, Math.floor(Number(values.family_members)) || 1));
  const categoryVal = isFamilyMode
    ? (values.category && values.category.toLowerCase() !== 'person' ? values.category : 'Family')
    : (values.category && values.category.toLowerCase() !== 'family' ? values.category : 'Person');

  const fields = {
    guest_name: name,
    family_members: people,
    persons: people,
    phone: String(values.phone || '').trim(),
    category: categoryVal,
    city_address: String(values.city_address || '').trim(),
    with_family: isFamilyMode
  };

  const guestId = values.guest_id;
  const inviteCode = values.invite_code;

  if (guestId || inviteCode) {
    const index = (dashboard.guests || []).findIndex(g =>
      (guestId && String(g.id || g.guest_id || '') === String(guestId)) ||
      (inviteCode && g.invite_code === inviteCode)
    );
    if (index === -1) return;
    dashboard.guests[index] = {
      ...dashboard.guests[index],
      ...fields,
      _userEdited: true
    };
    saveLocalGuests(orderReference, dashboard.guests);
    renderAll();
    closeDialog(guestDialog);
    toast(isFamilyMode ? 'Family invitation updated' : 'Personal invite updated');
    dashboardRequest('update_guest', {
      guest_id: guestId || dashboard.guests[index].id,
      invite_code: inviteCode || dashboard.guests[index].invite_code,
      guest: guestPayload(dashboard.guests[index])
    }).catch(e => console.warn('Server update_guest notice:', e.message));
    return;
  }

  const newGuest = {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('g-' + Date.now()),
    ...fields,
    invite_sent: false,
    invite_code: generateHexInviteCode(),
    _userEdited: true
  };
  dashboard.guests = Array.isArray(dashboard.guests) ? dashboard.guests : [];
  dashboard.guests.push(newGuest);
  saveLocalGuests(orderReference, dashboard.guests);
  renderAll();
  dashboardRequest('add_guests', { guests: [newGuest] })
    .then(res => {
      if (res && Array.isArray(res.guests) && res.guests.length) {
        const serverG = res.guests[0];
        if (serverG && serverG.invite_code) {
          const idx = dashboard.guests.findIndex(g => g.id === newGuest.id || g.invite_code === newGuest.invite_code);
          if (idx !== -1) {
            dashboard.guests[idx].invite_code = serverG.invite_code;
            if (serverG.id) dashboard.guests[idx].id = serverG.id;
            saveLocalGuests(orderReference, dashboard.guests);
            renderAll();
          }
        }
      }
    })
    .catch(e => console.warn('Server add_guests notice:', e.message));

  if (again) {
    toast((isFamilyMode ? 'Family ' : 'Guest ') + name + ' added');
    guestForm.elements.guest_name.value = '';
    guestForm.elements.phone.value = '';
    guestForm.elements.city_address.value = '';
    guestForm.elements.family_members.value = isFamilyMode ? 4 : 1;
    guestForm.elements.guest_name.focus();
  } else {
    closeDialog(guestDialog);
    toast(isFamilyMode ? 'Family invitation added' : 'Personal invite added');
  }
});

function deleteGuest(guestId) {
  const guest = (dashboard.guests || []).find(g => String(g.id) === String(guestId));
  if (!guest || !confirm('Delete ' + (guest.guest_name || 'this guest') + '?')) return;

  // Invalidate the link token scoped to orderReference so this guest's link immediately disables
  if (guest.invite_code) {
    try {
      const scopedKey = 'primeecard_deleted_invite_codes_' + orderReference;
      const deletedCodes = JSON.parse(localStorage.getItem(scopedKey) || localStorage.getItem('primeecard_deleted_invite_codes') || '[]');
      if (!deletedCodes.includes(guest.invite_code)) {
        deletedCodes.push(guest.invite_code);
        localStorage.setItem(scopedKey, JSON.stringify(deletedCodes));
      }
    } catch (_) {}
  }

  dashboard.guests = dashboard.guests.filter(g => String(g.id) !== String(guestId));
  saveLocalGuests(orderReference, dashboard.guests);
  renderAll();
  toast('Guest deleted');
  dashboardRequest('delete_guest', { guest_id: guestId })
    .catch(e => console.warn('Server delete_guest notice:', e.message));
}

/* ───────────── CSV import ───────────── */

csvInput.addEventListener('change', async () => {
  importedGuests = [];
  importButton.disabled = true;
  importPreview.hidden = false;
  const file = csvInput.files && csvInput.files[0];
  if (!file) { importPreview.hidden = true; return; }
  try {
    importedGuests = parseGuestCsv(await file.text());
    importPreview.textContent = 'Ready to import ' + plural(importedGuests.length, 'guest', 'guests') + '.';
    importButton.textContent = 'Import ' + importedGuests.length;
    importButton.disabled = importedGuests.length === 0;
  } catch (error) {
    importPreview.textContent = error.message;
  }
});

importButton.addEventListener('click', async () => {
  if (!importedGuests.length) return;
  importButton.disabled = true;
  importButton.textContent = 'Importing…';
  const newGuests = importedGuests.map(g => ({
    ...g,
    id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('g-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)),
    invite_code: generateHexInviteCode(),
    invite_sent: false,
    _userEdited: true
  }));
  dashboard.guests = Array.isArray(dashboard.guests) ? dashboard.guests : [];
  dashboard.guests.push(...newGuests);
  saveLocalGuests(orderReference, dashboard.guests);
  renderAll();
  closeDialog(importDialog);
  toast(plural(newGuests.length, 'guest', 'guests') + ' imported');
  importedGuests = [];
  csvInput.value = '';
  importButton.textContent = 'Import guests';
  dashboardRequest('add_guests', { guests: newGuests })
    .then(res => {
      if (res && Array.isArray(res.guests) && res.guests.length) {
        for (let i = 0; i < res.guests.length; i++) {
          const sg = res.guests[i];
          const idx = dashboard.guests.findIndex(g =>
            (sg.invite_code && g.invite_code && g.invite_code.toUpperCase() === sg.invite_code.toUpperCase())
            || (sg.id && g.id && String(g.id) === String(sg.id))
          );
          const fallbackTarget = idx !== -1 ? idx : dashboard.guests.indexOf(newGuests[i]);
          if (fallbackTarget >= 0 && sg.invite_code) {
            dashboard.guests[fallbackTarget].invite_code = sg.invite_code;
            if (sg.id) dashboard.guests[fallbackTarget].id = sg.id;
          }
        }
        saveLocalGuests(orderReference, dashboard.guests);
        renderAll();
      }
    })
    .catch(e => console.warn('Server add_guests notice:', e.message));
});

/* ───────────── events ───────────── */

$('open-add-personal')?.addEventListener('click', () => openGuestForm(null, 'personal'));
$('open-add-family')?.addEventListener('click', () => openGuestForm(null, 'family'));
$('open-add-guest')?.addEventListener('click', () => openGuestForm(null, 'personal'));
$('cancel-guest').addEventListener('click', () => closeDialog(guestDialog));
$('open-import').addEventListener('click', () => {
  $('more-menu').removeAttribute('open');
  importedGuests = [];
  csvInput.value = '';
  importPreview.hidden = true;
  importButton.disabled = true;
  importButton.textContent = 'Import guests';
  openDialog(importDialog);
});
$('cancel-import').addEventListener('click', () => closeDialog(importDialog));
$('close-reply-dialog')?.addEventListener('click', () => closeDialog(replyDialog));

function openReplyDialog(state) {
  if (!replyDialog || !state) return;
  const g = state.guest;
  const reply = state.reply || {};
  const nameEl = $('reply-dialog-name');
  const statusEl = $('reply-dialog-status');
  const attendingEl = $('reply-dialog-attending');
  const messageEl = $('reply-dialog-message');
  const timeEl = $('reply-dialog-time');

  if (nameEl) nameEl.textContent = (g.guest_name || 'Guest') + '’s Response';
  if (statusEl) statusEl.textContent = STATUS_META[state.status]?.label || state.status;
  if (attendingEl) {
    attendingEl.textContent = state.status === 'attending'
      ? plural(state.attendingPeople, 'person', 'people') + ' attending (out of ' + state.invitedPeople + ' invited)'
      : (state.status === 'declined' ? '0 people (Declined)' : state.invitedPeople + ' people (Tentative)');
  }
  const eventsEl = $('reply-dialog-events');
  if (eventsEl) {
    let evs = reply.attending_events ?? reply.ceremonies ?? reply.events ?? (Array.isArray(g.selected_events) ? g.selected_events : null);
    if (typeof evs === 'string' && evs.trim().startsWith('[')) {
      try { evs = JSON.parse(evs); } catch { evs = null; }
    }
    if (Array.isArray(evs)) {
      eventsEl.textContent = evs.length
        ? evs.join(', ')
        : (state.status === 'declined' ? 'None (Declined)' : 'None selected (Wedding only)');
    } else if (typeof evs === 'string' && evs.trim()) {
      eventsEl.textContent = evs;
    } else {
      eventsEl.textContent = 'Not specified (replied before function tracking)';
    }
  }
  if (messageEl) {
    const fullMsg = reply.wishes_message || reply.wishes || reply.note || reply.comment || g.wishes || g.wishes_message || g.note || g.comment || '';
    messageEl.textContent = fullMsg ? '“' + fullMsg + '”' : 'No message was written with this reply.';
  }
  if (timeEl) {
    timeEl.textContent = state.replyAt ? new Date(state.replyAt).toLocaleString() + ' (' + timeAgo(state.replyAt) + ')' : '—';
  }
  openDialog(replyDialog);
}

/* ───────────── template switcher dialog ───────────── */
const templateDialog = $('template-dialog');
const templatePickerGrid = $('template-picker-grid');
let selectedPickerTemplate = 'template-02';

function openTemplatePicker() {
  if (!templateDialog || !templatePickerGrid) return;
  selectedPickerTemplate = currentActiveTemplate || 'template-02';
  renderTemplateOptions();
  openDialog(templateDialog);
}

function renderTemplateOptions() {
  if (!templatePickerGrid) return;
  const styles = Array.isArray(DEFAULT_STYLES) && DEFAULT_STYLES.length ? DEFAULT_STYLES : [
    { template_id: 'template-01', style_name: 'Classic Frame' },
    { template_id: 'template-02', style_name: 'Royal Arch' },
    { template_id: 'template-03', style_name: 'Rajmahal Jharokha' },
    { template_id: 'template-04', style_name: 'Royal Shadi Card' },
    { template_id: 'template-05', style_name: 'Rajput Marwari' },
    { template_id: 'template-06', style_name: 'Cinematic Royal' },
    { template_id: 'template-07', style_name: 'Envelope & Arch' },
    { template_id: 'template-08', style_name: 'Celestial Gate' },
    { template_id: 'template-09', style_name: 'Celestial Palace' },
    { template_id: 'template-10', style_name: 'Jannat Bagh' },
    { template_id: 'template-11', style_name: 'Royal Gate & Ivory Arch' },
    { template_id: 'template-12', style_name: 'Regal Gateway' },
    { template_id: 'template-13', style_name: 'Temple Palace Sanctuary' },
    { template_id: 'template-14', style_name: 'Grand Royal Pavilion' },
    { template_id: 'template-15', style_name: 'Custom Background Design' }
  ];

  templatePickerGrid.innerHTML = styles.map(s => {
    const isSel = s.template_id === selectedPickerTemplate;
    const num = s.template_id.replace('template-', '');
    return `
      <div class="template-card-option ${isSel ? 'selected' : ''}" data-template-id="${escapeHtml(s.template_id)}">
        <span class="template-card-code">Template ${num}</span>
        <strong class="template-card-title">${escapeHtml(s.style_name)}</strong>
        <span class="template-card-badge">${isSel ? 'Active Design' : 'Select'}</span>
      </div>
    `;
  }).join('');
}

templatePickerGrid?.addEventListener('click', (e) => {
  const card = e.target.closest('.template-card-option');
  if (!card) return;
  const tId = card.getAttribute('data-template-id');
  if (!tId) return;
  selectedPickerTemplate = tId;
  templatePickerGrid.querySelectorAll('.template-card-option').forEach(c => {
    const match = c.getAttribute('data-template-id') === tId;
    c.classList.toggle('selected', match);
    const badge = c.querySelector('.template-card-badge');
    if (badge) badge.textContent = match ? 'Active Design' : 'Select';
  });
});

$('open-change-template')?.addEventListener('click', openTemplatePicker);
$('grid-change-template')?.addEventListener('click', openTemplatePicker);
$('cancel-template-dialog')?.addEventListener('click', () => closeDialog(templateDialog));

$('save-template-dialog')?.addEventListener('click', async () => {
  const saveBtn = $('save-template-dialog');
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Applying…';
  }
  try {
    currentActiveTemplate = selectedPickerTemplate;
    const label = formatTemplateLabel(selectedPickerTemplate);

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(templateKey(orderReference), selectedPickerTemplate);
        localStorage.setItem('customer-dashboard-template-' + orderReference, selectedPickerTemplate);
        localStorage.setItem('customer-dashboard-template-default', selectedPickerTemplate);
        localStorage.setItem('selected_invitation_template', selectedPickerTemplate);
        localStorage.setItem('selected_template_id', selectedPickerTemplate);
      }
    } catch (_) {}

    if (dashboard && dashboard.wedding) {
      dashboard.wedding.template_style = selectedPickerTemplate;
      dashboard.wedding.template_id = selectedPickerTemplate;
    }

    try {
      await dashboardRequest('update_template', { template_style: selectedPickerTemplate });
    } catch (syncErr) {
      console.warn('Backend template update deferred (SQL migration pending):', syncErr.message);
    }

    setTxt('template-name', label);
    setTxt('welcome-template-title', label);

    const previewLink = $('preview-link');
    if (previewLink) {
      const baseCode = (dashboard && dashboard.preview_guest_code) ? dashboard.preview_guest_code : '9D6JGSQY7YD8';
      previewLink.href = `${getInvitationBaseUrl()}?code=${encodeURIComponent(baseCode)}&template=${encodeURIComponent(selectedPickerTemplate)}`;
    }

    renderAll();
    closeDialog(templateDialog);
    toast('Design updated to ' + label);
  } catch (err) {
    console.error('Failed to update template:', err);
    toast('Design updated to ' + formatTemplateLabel(selectedPickerTemplate));
    closeDialog(templateDialog);
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Apply Selected Design';
    }
  }
});

for (const dialog of [guestDialog, importDialog, replyDialog, templateDialog]) {
  if (!dialog) continue;
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const outside = event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
    if (outside) closeDialog(dialog);
  });
}

$('guest-search').addEventListener('input', event => {
  query = event.target.value;
  guestPage = 1;
  renderGuestList();
});

const csvTemplate = $('csv-template');
if (csvTemplate) {
  csvTemplate.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent('guest_name,family_members,phone,category,city_address\nSample Guest,2,+919477929927,Family,Howrah\n'));
}

$('dashboard-content').addEventListener('click', async event => {
  const t = event.target;
  const navBtn = t.closest('[data-guest-nav]');
  if (navBtn) {
    const dir = navBtn.dataset.guestNav;
    if (dir === 'prev' && guestPage > 1) {
      guestPage--;
      renderGuestList();
      $('guest-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (dir === 'next') {
      guestPage++;
      renderGuestList();
      $('guest-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
  }

  const timelineBtn = t.closest('[data-timeline-idx]');
  if (timelineBtn) {
    const idx = Number(timelineBtn.dataset.timelineIdx);
    if (Number.isInteger(idx)) {
      if (expandedTimelineEvents.has(idx)) expandedTimelineEvents.delete(idx);
      else expandedTimelineEvents.add(idx);
      renderTimeline(dashboard ? dashboard.events : []);
    }
    return;
  }

  const filterBtn = t.closest('[data-filter]');
  const copy = t.closest('[data-copy]');
  const sent = t.closest('[data-sent]');
  const edit = t.closest('[data-edit]');
  const remove = t.closest('[data-delete]');
  const viewReply = t.closest('[data-view-reply]');

  if (viewReply) {
    const guestId = viewReply.dataset.viewReply;
    const st = (stats && stats.states) ? stats.states.find(s => String(s.guest.id) === String(guestId)) : null;
    if (st) openReplyDialog(st);
    const menu = t.closest('details.menu');
    if (menu) menu.removeAttribute('open');
    return;
  }

  if (t.closest('[data-add-family]')) { openGuestForm(null, 'family'); return; }
  if (t.closest('[data-add-guest]') || t.closest('[data-add-personal]')) { openGuestForm(null, 'personal'); return; }

  if (filterBtn) {
    if (filterBtn.hasAttribute('data-clear-search')) { query = ''; $('guest-search').value = ''; }
    const next = filterBtn.dataset.filter;
    const fromTile = Boolean(filterBtn.closest('#tracker'));
    setFilter(filter === next && next !== 'all' ? 'all' : next, { scroll: fromTile });
    return;
  }
  if (t.closest('[data-edit-goal]')) {
    goalEditing = true; renderTracker();
    const input = $('goal-input'); if (input) { input.focus(); input.select(); }
    return;
  }
  if (t.closest('[data-cancel-goal]')) { goalEditing = false; renderTracker(); return; }

  if (copy) {
    try { await navigator.clipboard.writeText(copy.dataset.copy); toast('Invite link copied'); }
    catch { toast('Could not copy the link'); }
  }
  if (sent) markSent(sent.dataset.sent);
  if (edit) {
    const editKey = String(edit.dataset.edit || '');
    const guest = (dashboard.guests || []).find(g =>
      String(g.id || g.guest_id || '') === editKey ||
      (g.invite_code && g.invite_code === editKey)
    );
    if (guest) openGuestForm(guest);
  }
  if (remove) {
    const delKey = String(remove.dataset.delete || '');
    const guest = (dashboard.guests || []).find(g =>
      String(g.id || g.guest_id || '') === delKey ||
      (g.invite_code && g.invite_code === delKey)
    );
    if (guest) deleteGuest(guest.id || guest.guest_id || guest.invite_code);
  }

  const menu = t.closest('details.menu');
  if (menu && t.closest('.menu-list')) menu.removeAttribute('open');
});

$('tracker-body').addEventListener('submit', async event => {
  const form = event.target.closest('[data-goal-form]');
  if (!form) return;
  event.preventDefault();
  const value = Math.floor(Number(new FormData(form).get('goal')));
  if (!Number.isFinite(value) || value < 1 || value > 5000) { toast('Enter a goal between 1 and 5000'); return; }
  goal = value;
  goalEditing = false;
  writeLocalGoal(orderReference, value, false);
  renderAll();
  if (await syncGoal(value)) toast('Guest goal saved');
});

// Close any open ⋯ / More menu when clicking elsewhere.
document.addEventListener('click', event => {
  document.querySelectorAll('details.menu[open]').forEach(menu => { if (!menu.contains(event.target)) menu.removeAttribute('open'); });
});

$('refresh-button')?.addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = 'Refreshing…';
  try { await refreshDashboard(); }
  finally { button.disabled = false; button.textContent = 'Refresh'; }
});

$('refresh-guests-btn')?.addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = '↻ Refreshing…';
  try {
    await refreshDashboard();
    toast('Guest list refreshed');
  } catch (err) {
    toast('Could not refresh guest list');
  } finally {
    button.disabled = false;
    button.textContent = '↻ Refresh';
  }
});

$('error-retry-button')?.addEventListener('click', async event => {
  const btn = event.currentTarget;
  if (btn) btn.disabled = true;
  if (loading) loading.hidden = false;
  if (errorState) errorState.hidden = true;
  try {
    await refreshDashboard();
  } finally {
    if (btn) btn.disabled = false;
  }
});

$('dashboard-auth-form')?.addEventListener('submit', async event => {
  event.preventDefault();
  const refInput = $('dash-ref-input');
  const phoneInput = $('dash-phone-input');
  const errEl = $('dash-auth-error');
  const submitBtn = $('dash-auth-submit');

  const showAuthError = msg => {
    if (!errEl) return;
    errEl.textContent = msg;
    errEl.hidden = !msg;
    errEl.style.display = msg ? 'block' : 'none';
  };

  showAuthError('');

  if (OrderSecurityShield.isLocked()) {
    const waitMins = Math.ceil((OrderSecurityShield.lockUntil - Date.now()) / 60000);
    showAuthError(`Security lockout: Too many failed attempts. Please wait ${waitMins} minute(s) before trying again.`);
    return;
  }

  const candidateRef = normalizeOrderReference(refInput ? refInput.value : '');
  const rawPhone = (phoneInput ? phoneInput.value : '').trim();
  const candidatePhone = normalizePhone10(rawPhone);

  if (!candidateRef) {
    showAuthError('Please enter your Order Reference ID.');
    refInput?.focus();
    return;
  }
  if (!candidatePhone || candidatePhone.length !== 10) {
    showAuthError('Please enter a valid 10-digit registered mobile number.');
    phoneInput?.focus();
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verifying credentials…';
  }

  // Synthetic delay to mitigate automated high-speed timing attacks
  await new Promise(r => setTimeout(r, 850));

  try {
    let matchedOrder = null;
    const cached = localStorage.getItem('primeecard_order_' + candidateRef) || localStorage.getItem('primeecard_last_order');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (matchOrderCredentials(parsed, candidateRef, candidatePhone)) {
          matchedOrder = parsed;
        }
      } catch (_) {}
    }

    let verified = false;
    let token = matchedOrder ? matchedOrder.token : 'demo-token';

    try {
      const result = await callRpc('manage_customer_dashboard', {
        p_order_reference: candidateRef,
        p_action: 'load',
        p_extra: { auth_phone: candidatePhone }
      });
      const dash = result.dashboard || result;
      if (result.success && dash) {
        const ownerPhones = [
          dash.customer_phone,
          dash.phone,
          dash.customer && dash.customer.phone,
          dash.wedding && dash.wedding.phone
        ].map(p => normalizePhone10(p)).filter(Boolean);

        const phoneMatched = ownerPhones.includes(candidatePhone) ||
                             (matchedOrder && matchOrderCredentials(matchedOrder, candidateRef, candidatePhone));

        if (phoneMatched) {
          verified = true;
          try { sessionStorage.setItem('customer-dashboard-auth-phone', candidatePhone); } catch (_) {}
          if (dash.dashboard_token) token = dash.dashboard_token;
          else if (dash.preview_guest_code) token = dash.preview_guest_code;
        }
      }
    } catch (e) {
      if (matchedOrder && matchOrderCredentials(matchedOrder, candidateRef, candidatePhone)) {
        verified = true;
        try { sessionStorage.setItem('customer-dashboard-auth-phone', candidatePhone); } catch (_) {}
      }
    }

    if (!verified && !matchedOrder) {
      OrderSecurityShield.recordFailure();
      if (OrderSecurityShield.isLocked()) {
        const waitMins = Math.ceil((OrderSecurityShield.lockUntil - Date.now()) / 60000);
        showAuthError(`Security lockout: Too many failed attempts. For your data safety, please wait ${waitMins} minute(s).`);
      } else {
        const remaining = OrderSecurityShield.MAX_ATTEMPTS - OrderSecurityShield.failedAttempts;
        showAuthError(`No matching order found for this Reference ID and Mobile combination. (${remaining} attempt${remaining === 1 ? '' : 's'} remaining)`);
      }
      return;
    }

    OrderSecurityShield.reset();

    orderReference = candidateRef;
    sessionStorage.setItem('customer-dashboard-order', candidateRef);
    sessionStorage.setItem('customer-dashboard-token', token);
    try {
      localStorage.setItem('customer-dashboard-order', candidateRef);
      localStorage.setItem('customer-dashboard-token', token);
    } catch (_) {}

    const newUrl = new URL(location.href);
    newUrl.searchParams.set('order', candidateRef);
    newUrl.searchParams.delete('token');
    location.href = newUrl.href;

  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Authenticate & Open Dashboard ➔';
    }
  }
});

$('dashboard-link-form')?.addEventListener('submit', event => {
  event.preventDefault();
  const input = $('dashboard-link-input');
  const val = input ? input.value.trim() : '';
  if (val) {
    try {
      const u = new URL(val, location.href);
      location.href = u.href;
    } catch {
      alert('Please enter a valid dashboard link.');
    }
  }
});

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (dashboard && event.key && (event.key.includes('rsvps') || event.key.includes('guests') || event.key.includes('template'))) {
      refreshDashboard().catch(() => {});
    }
  });
}

refreshDashboard();
