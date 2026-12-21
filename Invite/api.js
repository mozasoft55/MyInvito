import { SUPABASE_CONFIG } from './supabase-config.js';

const REQUEST_TIMEOUT_MS = 8000;
const THEME_COLOR_KEYS = ['primary', 'primary_dark', 'accent', 'paper_top', 'paper_bottom', 'text'];
const inflightInvitationRequests = new Map();
const invitationMemoryCache = new Map();
const CACHE_TTL_MS = 60000;

export function clearInvitationCache(code) {
  if (code) {
    invitationMemoryCache.delete(String(code).trim().toUpperCase());
  } else {
    invitationMemoryCache.clear();
  }
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

function cleanPhoto(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('blob:')) return '';
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('./') || trimmed.startsWith('/')) {
    return trimmed.slice(0, 2097152);
  }
  return trimmed.slice(0, 4000);
}

function cleanAudioUrl(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('blob:')) return '';
  return cleanText(trimmed, 500000);
}

function isValidIsoDate(value) {
  const parts = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!parts) return false;
  const date = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  return date.getFullYear() === Number(parts[1])
    && date.getMonth() === Number(parts[2]) - 1
    && date.getDate() === Number(parts[3]);
}

function normalizeDate(value) {
  const raw = cleanText(value, 40);
  if (isValidIsoDate(raw)) return raw;
  const namedMonth = raw.match(/^(\d{1,2})[\s/-]+([A-Za-z]{3,9})[\s/-]+(\d{4})$/);
  const numeric = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  let iso = '';
  if (namedMonth) {
    const month = new Date(`${namedMonth[2]} 1, 2000`).getMonth();
    if (!Number.isNaN(month)) {
      iso = `${namedMonth[3]}-${String(month + 1).padStart(2, '0')}-${namedMonth[1].padStart(2, '0')}`;
    }
  } else if (numeric) {
    iso = `${numeric[3]}-${numeric[2].padStart(2, '0')}-${numeric[1].padStart(2, '0')}`;
  } else {
    const isoDate = raw.match(/^(\d{4})-(\d{2})-(\d{2})[T\s]/);
    if (isoDate) iso = `${isoDate[1]}-${isoDate[2]}-${isoDate[3]}`;
  }
  return isValidIsoDate(iso) ? iso : '';
}

function normalizeTime(value) {
  const raw = cleanText(value, 40);
  const twelveHour = raw.match(/^(0?[1-9]|1[0-2])(?::([0-5]\d))?\s*([AP]M)$/i);
  if (twelveHour) return `${Number(twelveHour[1])}:${twelveHour[2] || '00'} ${twelveHour[3].toUpperCase()}`;
  const twentyFourHour = raw.match(/^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
  if (!twentyFourHour) return '';
  const hour = Number(twentyFourHour[1]);
  return `${hour % 12 || 12}:${twentyFourHour[2]} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function normalizeWeddingRecord(record) {
  const coupleName = cleanText(record.couple_name, 200);
  const names = coupleName.split(/\s*&\s*/, 2);
  const color = /^#[\da-f]{6}$/i.test(String(record.theme_color || '')) ? record.theme_color : '';
  const sourceColors = record.theme_colors && typeof record.theme_colors === 'object'
    ? record.theme_colors
    : {};
  const themeColors = Object.fromEntries(THEME_COLOR_KEYS
    .map(key => [key, sourceColors[key]])
    .filter(([, value]) => /^#[\da-f]{6}$/i.test(String(value || ''))));
  if (color) themeColors.primary = color;

  const groomPhoto = cleanPhoto(record.groom_photo || record.groom_photo_url || record.groom_image || record.image1 || record.photo_groom);
  const bridePhoto = cleanPhoto(record.bride_photo || record.bride_photo_url || record.bride_image || record.image2 || record.photo_bride);
  const couplePhoto = cleanPhoto(record.couple_photo || record.couple_photo_url || record.hero_image || record.image3 || record.couple_image);
  const venuePhoto = cleanPhoto(record.venue_photo || record.venue_photo_url || record.venue_image || record.banquet_photo || record.image4 || record.banquet_image);
  const landingBg = cleanPhoto(record.landing_background || record.landingBackground || record.front_background || record.cover_background || record.image5);
  const pageBg = cleanPhoto(record.page_background || record.pageBackground || record.couple_background);

  const resolvedVenue = cleanText(record.venue || record.venue_name || record.banquet_name || record.hall_name || '', 180);
  const resolvedAddress = cleanText(record.address || record.venue_address || record.location || '', 500);
  const resolvedMusicUrl = cleanAudioUrl(record.music_url || record.audio_url || record.music_link || record.soundtrack_url || '');
  const resolvedMusicTitle = cleanText(record.music_title || record.audio_title || '', 200);
  const resolvedMusicId = cleanText(record.music_id || '', 100);

  return {
    ...record,
    bride_name: cleanText(record.bride_name || names[0], 100),
    groom_name: cleanText(record.groom_name || names[1], 100),
    bride_full: cleanText(record.bride_full, 140),
    groom_full: cleanText(record.groom_full, 140),
    date: normalizeDate(record.event_date || record.date),
    time: normalizeTime(record.time),
    venue: resolvedVenue,
    venue_name: resolvedVenue,
    banquet_name: resolvedVenue,
    venue_title: cleanText(record.venue_title, 120),
    address: resolvedAddress,
    venue_address: resolvedAddress,
    map_url: cleanText(record.map_url, 2000),
    music_url: resolvedMusicUrl,
    audio_url: resolvedMusicUrl,
    music_title: resolvedMusicTitle,
    music_id: resolvedMusicId,
    rsvp_contacts: cleanText(record.rsvp_contacts, 1200),
    rsvp_number: cleanText(record.rsvp_number, 40).replace(/[^\d+]/g, ''),
    theme_colors: Object.keys(themeColors).length ? themeColors : undefined,
    theme_color: color,
    message: cleanText(record.message, 1200),
    share_message: cleanText(record.share_message, 1200),
    template_id: cleanText(record.template_style || record.template_id, 30) || 'template-02',
    theme: cleanText(record.theme_name || record.theme, 40),
    name_order: cleanText(record.name_order || record.couple_order, 30) || 'groom_first',
    bride_parents: cleanText(record.bride_parents || record.bride_father, 240),
    groom_parents: cleanText(record.groom_parents || record.groom_father, 240),
    bride_father: cleanText(record.bride_parents || record.bride_father, 240),
    groom_father: cleanText(record.groom_parents || record.groom_father, 240),
    bride_address: cleanText(record.bride_address || record.bride_city || record.bride_location, 250),
    groom_address: cleanText(record.groom_address || record.groom_city || record.groom_location, 250),
    groom_photo: groomPhoto,
    groom_photo_url: groomPhoto,
    bride_photo: bridePhoto,
    bride_photo_url: bridePhoto,
    couple_photo: couplePhoto,
    couple_photo_url: couplePhoto,
    venue_photo: venuePhoto,
    venue_photo_url: venuePhoto,
    landing_background: landingBg,
    landingBackground: landingBg,
    page_background: pageBg,
    pageBackground: pageBg,
    hero_image: couplePhoto,
    venue_image: venuePhoto,
    banquet_photo: venuePhoto,
    image1: groomPhoto,
    image2: bridePhoto,
    image3: couplePhoto,
    image4: venuePhoto,
    image5: landingBg
  };
}

export function buildMapEmbedUrl(customMapUrl, venueName = '', venueAddress = '') {
  const urlStr = String(customMapUrl || '').trim();
  if (urlStr && (urlStr.includes('/embed') || urlStr.includes('output=embed'))) {
    return urlStr;
  }
  if (urlStr) {
    try {
      const parsed = new URL(urlStr);
      const q = parsed.searchParams.get('q') || parsed.searchParams.get('query') || parsed.searchParams.get('ll');
      if (q) {
        return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
      }
      const atCoords = urlStr.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
      if (atCoords) {
        return `https://maps.google.com/maps?q=${encodeURIComponent(`${atCoords[1]},${atCoords[2]}`)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
      }
    } catch (_) {}
  }
  const cleanVenue = String(venueName || '').trim();
  const cleanAddr = String(venueAddress || '').trim();
  const queryParts = [cleanVenue && cleanVenue !== 'Wedding Celebration Venue' ? cleanVenue : '', cleanAddr].filter(Boolean);
  const query = queryParts.join(', ').trim() || cleanAddr || cleanVenue;
  if (query) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  }
  return '';
}

export function buildNavigateUrl(customMapUrl, venueName = '', venueAddress = '') {
  const urlStr = String(customMapUrl || '').trim();
  if (urlStr) {
    return urlStr;
  }
  const cleanVenue = String(venueName || '').trim();
  const cleanAddr = String(venueAddress || '').trim();
  const queryParts = [cleanVenue && cleanVenue !== 'Wedding Celebration Venue' ? cleanVenue : '', cleanAddr].filter(Boolean);
  const query = queryParts.join(', ').trim() || cleanAddr || cleanVenue;
  if (query) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }
  return 'https://maps.google.com';
}

function normalizeEvents(events) {
  if (!Array.isArray(events)) return [];
  return events
    .filter(event => event && typeof event === 'object' && !Array.isArray(event))
    .map(event => ({
      ...event,
      event_name: cleanText(event.event_name, 100),
      event_date: normalizeDate(event.event_date),
      event_time: normalizeTime(event.event_time),
      note: cleanText(event.note || event.comment || event.event_comment || event.description, 500)
    }));
}

function assertSupabaseConfig() {
  if (!SUPABASE_CONFIG.url || !SUPABASE_CONFIG.anonKey || SUPABASE_CONFIG.anonKey.includes('PASTE_')) {
    throw new Error('Supabase is not configured. Add your project publishable/anon key in supabase-config.js.');
  }
}

const MISSING_RPC_TTL_MS = 10 * 60 * 1000;
const missingRpcMemoryCache = new Map();

function isRpcKnownMissing(rpcName) {
  if (typeof window === 'undefined') return false;
  const key = `${SUPABASE_CONFIG.url || ''}::${rpcName}`;
  const memTs = missingRpcMemoryCache.get(key);
  if (memTs && (Date.now() - memTs < MISSING_RPC_TTL_MS)) return true;
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem('primeecard_missing_rpc_' + key);
      if (raw && (Date.now() - Number(raw) < MISSING_RPC_TTL_MS)) {
        missingRpcMemoryCache.set(key, Number(raw));
        return true;
      }
    }
  } catch (_) {}
  return false;
}

function markRpcMissing(rpcName) {
  if (typeof window === 'undefined') return;
  const key = `${SUPABASE_CONFIG.url || ''}::${rpcName}`;
  const now = Date.now();
  missingRpcMemoryCache.set(key, now);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem('primeecard_missing_rpc_' + key, String(now));
    }
  } catch (_) {}
}

function isMissingRpcError(error) {
  if (!error) return false;
  return error.isMissingRpc === true
    || error.code === 'PGRST202'
    || (error.status === 404 && /Could not find the function/i.test(error.message || ''));
}

async function parseSupabaseResponse(response) {
  if (!response.ok) {
    let message = `Supabase returned HTTP ${response.status}.`;
    let errorCode = '';
    try {
      const error = await response.json();
      if (error?.message) message = error.message;
      if (error?.code) errorCode = String(error.code);
    } catch {
      // Preserve the HTTP status when the service response is not JSON.
    }
    const httpErr = new Error(message);
    httpErr.status = response.status;
    if (errorCode) httpErr.code = errorCode;
    httpErr.isMissingRpc = response.status === 404 && (
      errorCode === 'PGRST202' ||
      /Could not find the function/i.test(message)
    );
    throw httpErr;
  }
  const responseText = await response.text();
  return responseText ? JSON.parse(responseText) : null;
}

async function consumeEarlyInvitePrefetch(inflightKey, signal) {
  if (typeof window === 'undefined' || !window.__EARLY_INVITE_PREFETCH) return { hit: false };
  const pref = window.__EARLY_INVITE_PREFETCH;
  const base = String(SUPABASE_CONFIG.url || '').replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  if (!pref || pref.code !== inflightKey || pref.url !== base || !pref.promise) {
    return { hit: false };
  }
  delete window.__EARLY_INVITE_PREFETCH;
  if (signal?.aborted) {
    const cancelErr = new Error('Request cancelled by caller.');
    cancelErr.name = 'AbortError';
    cancelErr.isCallerAbort = true;
    throw cancelErr;
  }
  let timeoutId = null;
  let onAbort = null;
  try {
    const racers = [pref.promise];
    racers.push(new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        const timeoutErr = new Error('Supabase took too long to respond. Please try again.');
        timeoutErr.name = 'TimeoutError';
        timeoutErr.isTimeout = true;
        timeoutErr.status = 408;
        reject(timeoutErr);
      }, REQUEST_TIMEOUT_MS);
    }));
    if (signal) {
      racers.push(new Promise((_, reject) => {
        onAbort = () => {
          const cancelErr = new Error('Request cancelled by caller.');
          cancelErr.name = 'AbortError';
          cancelErr.isCallerAbort = true;
          reject(cancelErr);
        };
        signal.addEventListener('abort', onAbort, { once: true });
      }));
    }
    const response = await Promise.race(racers);
    return { hit: true, data: await parseSupabaseResponse(response) };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (signal && onAbort) signal.removeEventListener('abort', onAbort);
  }
}

async function supabaseRequest(path, { method = 'GET', body, signal, headers: extraHeaders } = {}) {
  assertSupabaseConfig();
  if (signal?.aborted) {
    const cancelErr = new Error('Request cancelled by caller.');
    cancelErr.name = 'AbortError';
    cancelErr.isCallerAbort = true;
    throw cancelErr;
  }
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const onCallerAbort = () => {
    controller.abort();
  };
  if (signal) {
    signal.addEventListener('abort', onCallerAbort, { once: true });
  }

  try {
    const base = String(SUPABASE_CONFIG.url || '').replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
    const response = await fetch(`${base}/rest/v1/${path}`, {
      method,
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        apikey: SUPABASE_CONFIG.anonKey,
        Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(extraHeaders || {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    return await parseSupabaseResponse(response);
  } catch (error) {
    if (signal?.aborted || error.isCallerAbort) {
      const cancelErr = new Error('Request cancelled by caller.');
      cancelErr.name = 'AbortError';
      cancelErr.isCallerAbort = true;
      throw cancelErr;
    }
    if (timedOut || error.name === 'AbortError') {
      const timeoutErr = new Error('Supabase took too long to respond. Please try again.');
      timeoutErr.name = 'TimeoutError';
      timeoutErr.isTimeout = true;
      timeoutErr.status = 408;
      throw timeoutErr;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    if (signal) {
      signal.removeEventListener('abort', onCallerAbort);
    }
  }
}

function normalizeWeddingPayload(data) {
  if (!data || !data.wedding || typeof data.wedding !== 'object') {
    throw new Error('Wedding record not found.');
  }
  return {
    ...data,
    wedding: normalizeWeddingRecord(data.wedding),
    events: normalizeEvents(data.events)
  };
}

export function normalizeInvitation(data, code = '') {
  if (!data || !data.guest || !data.wedding) {
    throw new Error('This invitation code was not found. Please check the link and try again.');
  }
  const guest = data.guest;
  if (guest.is_deleted === true || guest.status === 'deleted' || guest.status === 'withdrawn' || guest.status === 'cancelled') {
    throw new Error('Sorry, your invitation card is cancelled or withdrawn. Please confirm.');
  }
  const capacity = Number(guest.family_members !== undefined ? guest.family_members : guest.persons);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20) {
    throw new Error('This invitation has an invalid guest limit.');
  }
  return {
    ...normalizeWeddingPayload(data),
    guest: {
      ...guest,
      name: cleanText(guest.guest_name || guest.name, 100),
      invite_code: cleanText(guest.invite_code, 120),
      persons: capacity,
      family_members: capacity,
      person_display: String(capacity),
      with_family: guest.with_family === true || String(guest.category || '').toLowerCase() === 'family',
      family_display: guest.with_family === true || String(guest.category || '').toLowerCase() === 'family' ? '✓' : '✕'
    }
  };
}

function findLocalInvitation(code) {
  if (typeof localStorage === 'undefined') return null;
  const upperCode = code.toUpperCase();
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('customer-dashboard-guests-')) {
      try {
        const guests = JSON.parse(localStorage.getItem(key) || '[]');
        const guest = guests.find(g => (g.invite_code && (g.invite_code === code || g.invite_code.toUpperCase() === upperCode)));
        if (guest) {
          const ref = key.replace('customer-dashboard-guests-', '');
          const scopedOrder = JSON.parse(localStorage.getItem('primeecard_order_' + ref) || 'null');
          const lastOrd = scopedOrder ? null : JSON.parse(localStorage.getItem('primeecard_last_order') || 'null');
          const order = scopedOrder
            || (lastOrd && (lastOrd.reference === ref || lastOrd.order_reference === ref) ? lastOrd : null)
            || {};
          const wedding = order.wedding || order || {
            bride_name: 'Bride',
            groom_name: 'Groom',
            event_date: '2026-12-05',
            ceremony_title: 'Shubho Bibaho',
            venue: 'Wedding Celebration Venue'
          };
          wedding.order_reference = ref;
          wedding.ref = ref;
          const capacity = Number(guest.family_members || guest.persons || (guest.with_family ? 4 : 1));
          const isExplicitPerson = guest.with_family === false || String(guest.category || '').toLowerCase() === 'person';
          const isFamily = !isExplicitPerson && (guest.with_family === true || String(guest.category || '').toLowerCase() === 'family' || (capacity > 1 && guest.with_family !== false));

          const bridePhoto = cleanPhoto(wedding.bride_photo
            || wedding.bride_photo_url
            || order.bride_photo
            || order.bride_photo_url
            || wedding.bride_image
            || wedding.image2
            || (ref ? localStorage.getItem('wedding_bride_photo_' + ref) : '')
            || '');
          const groomPhoto = cleanPhoto(wedding.groom_photo
            || wedding.groom_photo_url
            || order.groom_photo
            || order.groom_photo_url
            || wedding.groom_image
            || wedding.image1
            || (ref ? localStorage.getItem('wedding_groom_photo_' + ref) : '')
            || '');
          const couplePhoto = cleanPhoto(wedding.couple_photo
            || wedding.couple_photo_url
            || order.couple_photo
            || order.couple_photo_url
            || wedding.hero_image
            || wedding.image3
            || (ref ? localStorage.getItem('wedding_couple_photo_' + ref) : '')
            || '');
          const venuePhoto = cleanPhoto(wedding.venue_photo
            || wedding.venue_photo_url
            || order.venue_photo
            || order.venue_photo_url
            || wedding.venue_image
            || wedding.banquet_photo
            || wedding.image4
            || (ref ? localStorage.getItem('wedding_venue_photo_' + ref) : '')
            || '');

          wedding.bride_photo = bridePhoto || wedding.bride_photo;
          wedding.groom_photo = groomPhoto || wedding.groom_photo;
          wedding.couple_photo = couplePhoto || wedding.couple_photo;
          wedding.venue_photo = venuePhoto || wedding.venue_photo;
          wedding.banquet_photo = venuePhoto || wedding.banquet_photo;

          const landingBg = cleanPhoto(wedding.landing_background
            || wedding.landingBackground
            || order.landing_background
            || order.landingBackground
            || (ref ? localStorage.getItem('wedding_landing_background_' + ref) : '')
            || '');
          const pageBg = cleanPhoto(wedding.page_background
            || wedding.pageBackground
            || order.page_background
            || order.pageBackground
            || (ref ? localStorage.getItem('wedding_page_background_' + ref) : '')
            || '');

          if (landingBg) {
            wedding.landing_background = landingBg;
            wedding.landingBackground = landingBg;
          }
          if (pageBg) {
            wedding.page_background = pageBg;
            wedding.pageBackground = pageBg;
          }

          const musicUrl = wedding.music_url
            || order.music_url
            || (ref ? localStorage.getItem('wedding_music_url_' + ref) : '')
            || '';
          const musicTitle = wedding.music_title
            || order.music_title
            || (ref ? localStorage.getItem('wedding_music_title_' + ref) : '')
            || '';
          const musicId = wedding.music_id
            || order.music_id
            || '';

          if (musicUrl) wedding.music_url = musicUrl;
          if (musicTitle) wedding.music_title = musicTitle;
          if (musicId) wedding.music_id = musicId;

          if (!wedding.bride_parents && (order.bride_parents || order.bride_father)) wedding.bride_parents = order.bride_parents || order.bride_father;
          if (!wedding.groom_parents && (order.groom_parents || order.groom_father)) wedding.groom_parents = order.groom_parents || order.groom_father;
          if (!wedding.bride_parents && ref && typeof localStorage !== 'undefined') wedding.bride_parents = localStorage.getItem('wedding_bride_parents_' + ref) || '';
          if (!wedding.groom_parents && ref && typeof localStorage !== 'undefined') wedding.groom_parents = localStorage.getItem('wedding_groom_parents_' + ref) || '';
          if (!wedding.bride_father && (wedding.bride_parents || order.bride_parents || order.bride_father)) wedding.bride_father = wedding.bride_parents || order.bride_parents || order.bride_father;
          if (!wedding.groom_father && (wedding.groom_parents || order.groom_parents || order.groom_father)) wedding.groom_father = wedding.groom_parents || order.groom_parents || order.groom_father;
          if (!wedding.bride_address && order.bride_address) wedding.bride_address = order.bride_address;
          if (!wedding.groom_address && order.groom_address) wedding.groom_address = order.groom_address;
          if (!wedding.bride_address && ref && typeof localStorage !== 'undefined') wedding.bride_address = localStorage.getItem('wedding_bride_address_' + ref) || '';
          if (!wedding.groom_address && ref && typeof localStorage !== 'undefined') wedding.groom_address = localStorage.getItem('wedding_groom_address_' + ref) || '';
          if (!wedding.map_url && order.map_url) wedding.map_url = order.map_url;
          if (!wedding.venue && (order.venue || order.venue_name || order.banquet_name)) wedding.venue = order.venue || order.venue_name || order.banquet_name;
          if (!wedding.venue_name && (order.venue || order.venue_name || order.banquet_name)) wedding.venue_name = order.venue || order.venue_name || order.banquet_name;
          if (!wedding.venue_title && order.venue_title) wedding.venue_title = order.venue_title;
          if (!wedding.address && (order.address || order.venue_address || order.location)) wedding.address = order.address || order.venue_address || order.location;
          if (!wedding.venue_address && (order.address || order.venue_address || order.location)) wedding.venue_address = order.address || order.venue_address || order.location;

          return {
            guest: {
              id: guest.id,
              name: guest.guest_name || guest.name || 'Respected Guest',
              phone: guest.phone || '',
              city: guest.city_address || guest.city || '',
              address: guest.city_address || guest.address || '',
              category: guest.category || (isFamily ? 'Family' : 'Person'),
              invite_code: guest.invite_code || code,
              persons: capacity,
              person_display: String(capacity),
              with_family: isFamily,
              family_display: isFamily ? '✓' : '✕'
            },
            wedding,
            events: order.events || wedding.events || []
          };
        }
      } catch (_) {}
    }
  }
  return null;
}

async function findGuestByCodeFromRest(code, signal) {
  const trimmed = String(code || '').trim();
  if (!trimmed) return null;
  const filterOp = /[%_*]/.test(trimmed) ? 'eq' : 'ilike';
  const safeGuestColumns = 'id,wedding_id,invite_code,guest_name,family_members,persons,phone,category,city_address,with_family,status,rsvp_status_manual';
  const rows = await supabaseRequest(
    `guests?invite_code=${filterOp}.${encodeURIComponent(trimmed)}&select=${safeGuestColumns}&limit=1`,
    { method: 'GET', signal }
  );
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

function mapWeddingDetailsRow(d = {}, w = {}) {
  const brideParents = d.bride_parents || d.bride_father || w.bride_parents || w.bride_father || '';
  const groomParents = d.groom_parents || d.groom_father || w.groom_parents || w.groom_father || '';
  return {
    time: d.ceremony_time ? String(d.ceremony_time).slice(0, 5) : (w.time || ''),
    bride_full: d.bride_full || w.bride_full || '',
    groom_full: d.groom_full || w.groom_full || '',
    bride_parents: brideParents,
    groom_parents: groomParents,
    bride_father: brideParents,
    groom_father: groomParents,
    bride_address: cleanText(d.bride_address, 250) || cleanText(w.bride_address, 250) || cleanText(d.bride_city, 250) || cleanText(w.bride_city, 250) || '',
    groom_address: cleanText(d.groom_address, 250) || cleanText(w.groom_address, 250) || cleanText(d.groom_city, 250) || cleanText(w.groom_city, 250) || '',
    host_name: d.host_name || w.host_name || '',
    host_address: d.host_address || w.host_address || '',
    ceremony_title: d.ceremony_title || w.ceremony_title || '',
    invocation: d.invocation || w.invocation || '',
    message: d.message || w.message || '',
    venue_title: d.venue_title || w.venue_title || '',
    venue: d.venue || w.venue || '',
    venue_name: d.venue || w.venue_name || w.venue || '',
    banquet_name: d.venue || w.banquet_name || w.venue || '',
    address: d.address || w.address || '',
    venue_address: d.address || w.venue_address || w.address || '',
    map_url: d.map_url || w.map_url || '',
    compliments: d.compliments || w.compliments || '',
    footer_text: d.footer_text || w.footer_text || '',
    frame_image: d.frame_image || w.frame_image || '',
    groom_photo: d.image1 || w.groom_photo || '',
    groom_photo_url: d.image1 || w.groom_photo_url || '',
    bride_photo: d.image2 || w.bride_photo || '',
    bride_photo_url: d.image2 || w.bride_photo_url || '',
    couple_photo: d.image3 || w.couple_photo || '',
    couple_photo_url: d.image3 || w.couple_photo_url || '',
    venue_photo: d.image4 || w.venue_photo || '',
    venue_photo_url: d.image4 || w.venue_photo_url || '',
    banquet_photo: d.image4 || w.banquet_photo || '',
    image1: d.image1 || w.image1 || '',
    image2: d.image2 || w.image2 || '',
    image3: d.image3 || w.image3 || '',
    image4: d.image4 || w.image4 || '',
    image5: d.image5 || w.image5 || '',
    landing_background: d.image5 || w.landing_background || '',
    page_background: d.image5 || w.page_background || '',
    slug: d.slug || w.slug || '',
    share_message: d.share_message || w.share_message || '',
    music_url: d.music_url || w.music_url || '',
    music_title: d.share_message || w.music_title || 'Wedding Music'
  };
}

async function hydrateWeddingDetailsFromRest(rawWedding, signal) {
  if (!rawWedding || !rawWedding.id) return rawWedding;
  const looksLikeBareWeddingsTableRow = (
    Object.prototype.hasOwnProperty.call(rawWedding, 'template_style') &&
    (
      Object.prototype.hasOwnProperty.call(rawWedding, 'updated_at') ||
      Object.prototype.hasOwnProperty.call(rawWedding, 'source_id')
    ) &&
    rawWedding.venue === undefined &&
    rawWedding.venue_title === undefined &&
    rawWedding.image1 === undefined &&
    rawWedding.image2 === undefined &&
    rawWedding.groom_photo === undefined &&
    rawWedding.bride_photo === undefined &&
    rawWedding.venue_photo === undefined &&
    rawWedding.music_url === undefined
  );
  if (!looksLikeBareWeddingsTableRow) return rawWedding;

  try {
    const detailRows = await supabaseRequest(
      `wedding_details?wedding_id=eq.${encodeURIComponent(rawWedding.id)}&select=*&limit=1`,
      { method: 'GET', signal }
    );
    const d = Array.isArray(detailRows) && detailRows.length ? detailRows[0] : null;
    if (!d) return rawWedding;
    const mapped = mapWeddingDetailsRow(d, rawWedding);
    const merged = { ...mapped, ...rawWedding };
    for (const [key, val] of Object.entries(mapped)) {
      if ((merged[key] === undefined || merged[key] === null || merged[key] === '') && val) {
        merged[key] = val;
      }
    }
    return merged;
  } catch (err) {
    if (err && (err.isCallerAbort || (signal && signal.aborted))) throw err;
    return rawWedding;
  }
}

async function assembleWeddingPayloadFromRest(weddingId, signal) {
  const wid = String(weddingId || '').trim();
  if (!wid) return null;

  const [weddingRows, detailRows, eventRows, contactRows] = await Promise.all([
    supabaseRequest(`weddings?id=eq.${encodeURIComponent(wid)}&select=*&limit=1`, { method: 'GET', signal }),
    supabaseRequest(`wedding_details?wedding_id=eq.${encodeURIComponent(wid)}&select=*&limit=1`, { method: 'GET', signal }).catch(() => []),
    supabaseRequest(`events?wedding_id=eq.${encodeURIComponent(wid)}&select=*&order=sort_order.asc`, { method: 'GET', signal }).catch(() => []),
    supabaseRequest(`rsvp_contacts?wedding_id=eq.${encodeURIComponent(wid)}&select=*&order=sort_order.asc`, { method: 'GET', signal }).catch(() => [])
  ]);

  const w = Array.isArray(weddingRows) && weddingRows.length ? weddingRows[0] : null;
  if (!w) return null;

  const d = Array.isArray(detailRows) && detailRows.length ? detailRows[0] : {};
  let t = {};
  if (w.theme_name) {
    const themeRows = await supabaseRequest(
      `themes?theme_name=eq.${encodeURIComponent(w.theme_name)}&select=*&limit=1`,
      { method: 'GET', signal }
    ).catch(() => []);
    if (Array.isArray(themeRows) && themeRows.length) t = themeRows[0];
  }

  const contacts = Array.isArray(contactRows) ? contactRows : [];
  const contactLines = contacts
    .map(c => [cleanText(c.contact_name, 100), cleanText(c.phone, 40)].filter(Boolean).join(': '))
    .filter(Boolean)
    .join('\n');
  const primaryContact = contacts.find(c => c.is_primary) || contacts[0] || null;

  const formattedEvents = (Array.isArray(eventRows) ? eventRows : []).map(e => ({
    event_name: e.event_name || '',
    event_date: e.event_date || '',
    event_time: e.event_time ? String(e.event_time).slice(0, 5) : '',
    note: e.note || ''
  }));

  return {
    wedding: {
      id: w.id,
      couple_name: w.couple_name,
      bride_name: w.bride_name,
      groom_name: w.groom_name,
      event_date: w.event_date,
      date: w.event_date,
      template_style: w.template_style,
      template_id: w.template_style,
      theme_name: w.theme_name,
      theme: w.theme_name,
      theme_color: w.theme_color || t.primary_color || '',
      theme_colors: {
        primary: w.theme_color || t.primary_color || '#7a1426',
        primary_dark: t.primary_dark_color || '#3f0713',
        accent: t.accent_color || '#b98a2f',
        paper_top: t.paper_top_color || '#fffdf8',
        paper_bottom: t.paper_bottom_color || '#f2dfbf',
        text: t.text_color || '#3b1a1f'
      },
      ...mapWeddingDetailsRow(d, w),
      rsvp_contacts: contactLines,
      rsvp_number: primaryContact ? cleanText(primaryContact.phone, 40) : ''
    },
    events: formattedEvents
  };
}

async function lookupInvitationViaRestFallback(code, signal) {
  const g = await findGuestByCodeFromRest(code, signal);
  if (!g || !g.wedding_id) return null;
  const payload = await assembleWeddingPayloadFromRest(g.wedding_id, signal);
  if (!payload || !payload.wedding) return null;
  return {
    guest: {
      id: g.id,
      wedding_id: g.wedding_id,
      invite_code: g.invite_code,
      guest_name: g.guest_name,
      family_members: g.family_members,
      phone: g.phone,
      category: g.category,
      city_address: g.city_address,
      with_family: g.with_family,
      is_deleted: g.is_deleted,
      status: g.status
    },
    wedding: payload.wedding,
    events: payload.events
  };
}

async function submitRsvpViaRestFallback({ code, normalizedResponse, attendingCount, wishes, attendingEvents }) {
  const guestRow = await findGuestByCodeFromRest(code);
  if (!guestRow || !guestRow.wedding_id) {
    throw new Error('Invitation code was not found.');
  }

  const existing = await supabaseRequest(
    `rsvps?wedding_id=eq.${encodeURIComponent(guestRow.wedding_id)}&invite_code=eq.${encodeURIComponent(guestRow.invite_code)}&select=id&limit=1`,
    { method: 'GET' }
  ).catch(() => []);

  const nowIso = new Date().toISOString();
  const hasEvents = Array.isArray(attendingEvents);
  const saveRow = async includeEvents => {
    if (Array.isArray(existing) && existing.length && existing[0].id) {
      const patchBody = {
        status: normalizedResponse,
        attending_count: attendingCount,
        wishes_message: wishes,
        submitted_at: nowIso,
        updated_at: nowIso
      };
      if (includeEvents) patchBody.attending_events = attendingEvents;
      await supabaseRequest(`rsvps?id=eq.${encodeURIComponent(existing[0].id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: patchBody
      });
    } else {
      const insertBody = {
        wedding_id: guestRow.wedding_id,
        invite_code: guestRow.invite_code,
        status: normalizedResponse,
        attending_count: attendingCount,
        wishes_message: wishes
      };
      if (includeEvents) insertBody.attending_events = attendingEvents;
      await supabaseRequest('rsvps', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: insertBody
      });
    }
  };

  try {
    await saveRow(hasEvents);
  } catch (err) {
    if (hasEvents && /attending_events|PGRST204|column/i.test(`${err?.code || ''} ${err?.message || ''}`)) {
      await saveRow(false);
    } else {
      throw err;
    }
  }

  if (guestRow.id) {
    await supabaseRequest(`guests?id=eq.${encodeURIComponent(guestRow.id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: { rsvp_status_manual: normalizedResponse }
    }).catch(() => {});
  }

  return { success: true, message: 'Your RSVP has been saved.' };
}

export function fetchInvitationByCode(inviteCode, { signal, skipCache = false } = {}) {
  const code = String(inviteCode || '').trim();
  if (!code || code.length > 120) {
    return Promise.reject(new Error('Open your personalized invitation using its ?code= invite link.'));
  }

  const inflightKey = code.toUpperCase();

  if (!skipCache && invitationMemoryCache.has(inflightKey)) {
    const cached = invitationMemoryCache.get(inflightKey);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
      return Promise.resolve(cached.data);
    }
    invitationMemoryCache.delete(inflightKey);
  }

  if (inflightInvitationRequests.has(inflightKey)) {
    return inflightInvitationRequests.get(inflightKey);
  }

  const requestPromise = (async () => {
    try {
      // Check if guest link was explicitly deleted / withdrawn from dashboard
      try {
        if (typeof localStorage !== 'undefined') {
          const urlOrder = typeof window !== 'undefined' ? new URLSearchParams(window.location?.search || '').get('order') : '';
          const preKeys = urlOrder
            ? ['primeecard_deleted_invite_codes_' + urlOrder, 'primeecard_deleted_invite_codes']
            : ['primeecard_deleted_invite_codes'];
          for (const key of preKeys) {
            const deletedCodes = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(deletedCodes) && (deletedCodes.includes(code) || deletedCodes.includes(inflightKey))) {
              throw new Error('Sorry, your invitation card is cancelled or withdrawn. Please confirm.');
            }
          }
        }
      } catch (err) {
        if (err.message && err.message.includes('cancelled or withdrawn')) throw err;
      }

      // Fast-path preview codes (e.g. preview or local dashboard)
      if (inflightKey === 'PREVIEW' || inflightKey.startsWith('PREVIEW-')) {
        const localMatch = findLocalInvitation(code);
        if (localMatch) return localMatch;
      }

      let data;
      if (isRpcKnownMissing('lookup_invitation')) {
        data = await lookupInvitationViaRestFallback(code, signal);
      } else {
        try {
          const prefetched = !skipCache ? await consumeEarlyInvitePrefetch(inflightKey, signal) : { hit: false };
          data = prefetched.hit
            ? prefetched.data
            : await supabaseRequest('rpc/lookup_invitation', {
                method: 'POST',
                body: { p_invite_code: code },
                signal
              });
        } catch (err) {
          // Explicit caller cancellation MUST NEVER be retried
          if (err.isCallerAbort || (signal && signal.aborted)) {
            throw err;
          }

          // If the backend RPC is not yet in PostgREST schema cache (e.g. fresh Dev/Staging DB),
          // fall back cleanly to querying the REST tables directly.
          if (isMissingRpcError(err)) {
            markRpcMissing('lookup_invitation');
            try {
              data = await lookupInvitationViaRestFallback(code, signal);
            } catch (fallbackErr) {
              if (fallbackErr.isCallerAbort || (signal && signal.aborted)) {
                throw fallbackErr;
              }
              const localMatch = findLocalInvitation(code);
              if (localMatch) return localMatch;
              throw fallbackErr;
            }
          } else {
          // Automatic 1-time retry strictly for bounded transient failures (application timeout, HTTP 408, network drop, or 5xx server errors).
          // HTTP 4xx client errors (400, 401, 403, 404), invalid invitations, or caller aborts are NEVER retried.
          const isClientError = typeof err.status === 'number' && err.status >= 400 && err.status < 500 && err.status !== 408;
          const isTransient = !isClientError && (
            err.name === 'TimeoutError' ||
            err.isTimeout === true ||
            err.status === 408 ||
            (typeof err.status === 'number' && err.status >= 500 && err.status <= 599) ||
            /network|failed to fetch|fetch failed|connection/i.test(err.message || '')
          );

          if (isTransient) {
            try {
              if (signal?.aborted) {
                const cancelErr = new Error('Request cancelled by caller.');
                cancelErr.name = 'AbortError';
                cancelErr.isCallerAbort = true;
                throw cancelErr;
              }

              // Await 400ms backoff, cancellable immediately if caller aborts during backoff
              await new Promise((resolve, reject) => {
                const timer = setTimeout(resolve, 400);
                if (signal) {
                  const onAbort = () => {
                    clearTimeout(timer);
                    const cancelErr = new Error('Request cancelled by caller.');
                    cancelErr.name = 'AbortError';
                    cancelErr.isCallerAbort = true;
                    reject(cancelErr);
                  };
                  signal.addEventListener('abort', onAbort, { once: true });
                }
              });

              if (signal?.aborted) {
                const cancelErr = new Error('Request cancelled by caller.');
                cancelErr.name = 'AbortError';
                cancelErr.isCallerAbort = true;
                throw cancelErr;
              }

              data = await supabaseRequest('rpc/lookup_invitation', {
                method: 'POST',
                body: { p_invite_code: code },
                signal
              });
            } catch (retryErr) {
              if (retryErr.isCallerAbort || (signal && signal.aborted)) {
                throw retryErr;
              }
              const localMatch = findLocalInvitation(code);
              if (localMatch) return localMatch;
              throw retryErr;
            }
          } else {
            const localMatch = findLocalInvitation(code);
            if (localMatch) return localMatch;
            throw err;
          }
        }
        }
      }

      if (!data || !data.guest || !data.wedding) {
        const localMatch = findLocalInvitation(code);
        if (localMatch) return localMatch;
      }

      if (data && data.wedding) {
        data.wedding = await hydrateWeddingDetailsFromRest(data.wedding, signal);
      }

      const isPreviewCode = inflightKey === 'PREVIEW' || inflightKey.startsWith('PREVIEW-');
      if (isPreviewCode) {
        const localMatch = findLocalInvitation(code);
        if (data && data.guest && localMatch && localMatch.guest) {
          const localCount = Number(localMatch.guest.family_members !== undefined ? localMatch.guest.family_members : localMatch.guest.persons);
          if (Number.isInteger(localCount) && localCount >= 1 && localCount <= 20) {
            data.guest.family_members = localCount;
            data.guest.persons = localCount;
          }
          if (localMatch.guest.with_family !== undefined) {
            data.guest.with_family = localMatch.guest.with_family;
          }
          if (localMatch.guest.category) {
            data.guest.category = localMatch.guest.category;
          }
          if (localMatch.guest.name || localMatch.guest.guest_name) {
            data.guest.guest_name = localMatch.guest.name || localMatch.guest.guest_name;
          }
        }

        if (data && data.wedding && localMatch && localMatch.wedding) {
          const lw = localMatch.wedding;
          const dw = data.wedding;
          if (!dw.music_url && lw.music_url) dw.music_url = lw.music_url;
          if (!dw.music_title && lw.music_title) dw.music_title = lw.music_title;
          if (!dw.music_id && lw.music_id) dw.music_id = lw.music_id;
          if (!dw.venue && lw.venue) dw.venue = lw.venue;
          if (!dw.venue_name && lw.venue_name) dw.venue_name = lw.venue_name;
          if (!dw.address && lw.address) dw.address = lw.address;
          if (!dw.venue_address && lw.venue_address) dw.venue_address = lw.venue_address;
          if (!dw.map_url && lw.map_url) dw.map_url = lw.map_url;
          if (!dw.groom_photo && lw.groom_photo) dw.groom_photo = lw.groom_photo;
          if (!dw.bride_photo && lw.bride_photo) dw.bride_photo = lw.bride_photo;
          if (!dw.couple_photo && lw.couple_photo) dw.couple_photo = lw.couple_photo;
          if (!dw.bride_parents && (lw.bride_parents || lw.bride_father)) dw.bride_parents = lw.bride_parents || lw.bride_father;
          if (!dw.groom_parents && (lw.groom_parents || lw.groom_father)) dw.groom_parents = lw.groom_parents || lw.groom_father;
          if (!dw.bride_father && (lw.bride_parents || lw.bride_father)) dw.bride_father = lw.bride_parents || lw.bride_father;
          if (!dw.groom_father && (lw.groom_parents || lw.groom_father)) dw.groom_father = lw.groom_parents || lw.groom_father;
          if (!dw.bride_address && lw.bride_address) dw.bride_address = lw.bride_address;
          if (!dw.groom_address && lw.groom_address) dw.groom_address = lw.groom_address;
          if (!dw.venue_photo && lw.venue_photo) dw.venue_photo = lw.venue_photo;
          if (!dw.landing_background && lw.landing_background) dw.landing_background = lw.landing_background;
          if (!dw.page_background && lw.page_background) dw.page_background = lw.page_background;
        }
      }

      const resolvedOrderRef = String(data?.wedding?.order_reference || data?.wedding?.ref || '').trim();
      if (resolvedOrderRef && typeof localStorage !== 'undefined') {
        try {
          const scopedDeleted = JSON.parse(localStorage.getItem('primeecard_deleted_invite_codes_' + resolvedOrderRef) || '[]');
          if (Array.isArray(scopedDeleted) && (scopedDeleted.includes(code) || scopedDeleted.includes(inflightKey))) {
            throw new Error('Sorry, your invitation card is cancelled or withdrawn. Please confirm.');
          }
        } catch (err) {
          if (err.message && err.message.includes('cancelled or withdrawn')) throw err;
        }
      }

      const normalized = normalizeInvitation(data, code);
      invitationMemoryCache.set(inflightKey, { timestamp: Date.now(), data: normalized });
      return normalized;
    } finally {
      inflightInvitationRequests.delete(inflightKey);
    }
  })();

  inflightInvitationRequests.set(inflightKey, requestPromise);
  return requestPromise;
}

export async function fetchWeddingById(id) {
  const weddingId = String(id || '').trim();
  if (!weddingId || weddingId.length > 120) throw new Error('A wedding ID is required.');
  let data;
  if (isRpcKnownMissing('lookup_wedding')) {
    data = await assembleWeddingPayloadFromRest(weddingId);
  } else {
    try {
      data = await supabaseRequest('rpc/lookup_wedding', {
        method: 'POST',
        body: { p_wedding_id: weddingId }
      });
    } catch (err) {
      if (!isMissingRpcError(err)) throw err;
      markRpcMissing('lookup_wedding');
      data = await assembleWeddingPayloadFromRest(weddingId);
    }
  }
  return normalizeWeddingPayload(data);
}

export async function submitRsvp({ inviteCode, response, attendees, wishesMessage, capacity, attendingEvents }) {
  const code = String(inviteCode || '').trim();
  const normalizedResponse = String(response || '').trim().toLowerCase();
  const count = Number(attendees);
  const maxGuests = Number(capacity);

  if (!code) throw new Error('A valid invitation link is required to send your RSVP.');
  if (!['attending', 'declined', 'tentative'].includes(normalizedResponse)) {
    throw new Error('Choose attending, declined, or tentative.');
  }
  if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 20) {
    throw new Error('This invitation has an invalid guest limit.');
  }
  if (normalizedResponse === 'attending' && (!Number.isInteger(count) || count < 1 || count > maxGuests)) {
    throw new Error(`Guest count must be between 1 and ${maxGuests}.`);
  }

  const hasExplicitEvents = Array.isArray(attendingEvents);
  const sanitizedEvents = hasExplicitEvents
    ? (normalizedResponse === 'declined'
        ? []
        : [...new Set(attendingEvents.map(ev => cleanText(ev, 120)).filter(Boolean))].slice(0, 25))
    : undefined;

  if (code.toUpperCase() === 'PREVIEW' || code.toUpperCase().startsWith('PREVIEW-')) {
    invitationMemoryCache.delete(code.toUpperCase());
    return { success: true, offline: true, message: 'Preview RSVP recorded locally.' };
  }

  const attendingCount = normalizedResponse === 'attending' ? count : 0;
  const wishes = cleanText(wishesMessage, 1000);

  const baseRpcBody = {
    p_invite_code: code,
    p_status: normalizedResponse,
    p_attending_count: attendingCount,
    p_wishes_message: wishes
  };
  const rpcBody = hasExplicitEvents ? { ...baseRpcBody, p_attending_events: sanitizedEvents } : baseRpcBody;

  let result;
  if (isRpcKnownMissing('submit_invitation_rsvp')) {
    result = await submitRsvpViaRestFallback({
      code,
      normalizedResponse,
      attendingCount,
      wishes,
      attendingEvents: sanitizedEvents
    });
  } else {
    try {
      result = await supabaseRequest('rpc/submit_invitation_rsvp', {
        method: 'POST',
        body: rpcBody
      });
    } catch (err) {
      if (!isMissingRpcError(err)) throw err;
      if (hasExplicitEvents) {
        try {
          result = await supabaseRequest('rpc/submit_invitation_rsvp', {
            method: 'POST',
            body: baseRpcBody
          });
        } catch (fallbackRpcErr) {
          if (!isMissingRpcError(fallbackRpcErr)) throw fallbackRpcErr;
          markRpcMissing('submit_invitation_rsvp');
          result = await submitRsvpViaRestFallback({
            code,
            normalizedResponse,
            attendingCount,
            wishes,
            attendingEvents: sanitizedEvents
          });
        }
      } else {
        markRpcMissing('submit_invitation_rsvp');
        result = await submitRsvpViaRestFallback({
          code,
          normalizedResponse,
          attendingCount,
          wishes
        });
      }
    }
  }
  if (!result || result.success !== true) throw new Error('Your RSVP could not be saved.');
  invitationMemoryCache.delete(code.toUpperCase());
  return result;
}

export async function trackInviteOpen(inviteCode) {
  const code = String(inviteCode || '').trim();
  if (!code) return { success: false, skipped: true };
  if (code.toUpperCase() === 'PREVIEW' || code.toUpperCase().startsWith('PREVIEW-')) {
    return { success: false, skipped: true };
  }
  const result = await supabaseRequest('rpc/track_invite_open', {
    method: 'POST',
    body: { p_invite_code: code }
  });
  return result === null ? { success: true } : result;
}
