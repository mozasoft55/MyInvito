/* ==========================================================================
   Template 04 — Royal Butterfly Garden Invitation Suite
   Inspired by Royal Palace Butterfly Wings, Fairy Dust Canvas & Glassmorphism
   Full Dynamic Integration matching Template 06 Architecture
   ========================================================================== */
import { PRIME_FOOTER_CSS, renderPrimeFooter } from './promo-footer.js';
import { getCoupleNameAttrs, fitCoupleNames } from './couple-layout.js';

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ESC_MAP[ch]);
const clean = v => String(v ?? '').trim();

const safeImg = u => {
  const s = clean(u);
  if (!s) return '';
  if (/^https?:\/\/[^\s'"<>]+$/i.test(s)) return s;
  if (/^blob:[^\s'"<>]+$/i.test(s)) return s;
  if (/^\.?\/?assets\/[^\s'"<>]+$/i.test(s)) return s;
  if (/^[a-z0-9_-]+\.(jpg|jpeg|png|webp|svg)$/i.test(s)) return `./assets/${s}`;
  if (s.startsWith('data:image/') && s.includes(';base64,')) {
    if (!/[\s'"<>]/.test(s.slice(0, 50))) return s;
  }
  return '';
};

const getStoredPhoto = k => {
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
      const v = localStorage.getItem(k);
      if (v) return v;
    }
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.getItem === 'function') {
      const v = sessionStorage.getItem(k);
      if (v) return v;
    }
  } catch { return ''; }
  return '';
};

const safeUrl = v => (/^https?:\/\//i.test(clean(v)) ? esc(clean(v)) : '');

const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = n => String(n).padStart(2, '0');

function parseDate(v) {
  const s = clean(v);
  if (!s) return null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    const y = +m[1], mo = +m[2], d = +m[3];
    return makeDate(y, mo, d);
  }
  m = s.match(/^(\d{1,2})[\s/-]+([A-Za-z]{3,9})[\s/-]+(\d{4})/);
  if (m) {
    const d = +m[1], y = +m[3];
    const name = m[2].toLowerCase().slice(0, 3);
    const idx = MONTHS_SHORT.map(x => x.toLowerCase()).indexOf(name);
    if (idx >= 0) return makeDate(y, idx + 1, d);
  }
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (m) {
    const d = +m[1], mo = +m[2], y = +m[3];
    return makeDate(y, mo, d);
  }
  return null;
}

function makeDate(y, mo, d) {
  if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
  return {
    y, mo, d,
    dayName: DAYS_LONG[t.getUTCDay()],
    dayShort: DAYS_SHORT[t.getUTCDay()],
    monthName: MONTHS_LONG[mo - 1],
    monthShort: MONTHS_SHORT[mo - 1]
  };
}

function formatDateLong(v) {
  const p = parseDate(v);
  if (!p) return clean(v) || 'Date To Follow';
  return `${p.dayName}, ${p.d} ${p.monthName} ${p.y}`;
}

function formatEventDate(v) {
  const p = parseDate(v);
  if (!p) return clean(v) || '';
  return `${p.d} ${p.monthShort} ${p.y} (${p.dayShort})`;
}

function formatTime(v) {
  const raw = clean(v);
  if (!raw) return '';
  const m = raw.match(/^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
  if (m) {
    let hh = Number(m[1]), mm = m[2];
    const ap = hh >= 12 ? 'PM' : 'AM';
    hh = hh % 12 || 12;
    return `${hh}:${mm} ${ap}`;
  }
  return raw;
}

function buildGCalUrl({ title, start, end, details, location }) {
  const baseUrl = 'https://calendar.google.com/calendar/render?action=TEMPLATE';
  const fmt = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const s = start instanceof Date && !isNaN(start) ? fmt(start) : '';
  const e = end instanceof Date && !isNaN(end) ? fmt(end) : s;
  const dates = s && e ? `&dates=${s}/${e}` : '';
  return `${baseUrl}&text=${encodeURIComponent(title || 'Wedding Celebration')}${dates}&details=${encodeURIComponent(details || '')}&location=${encodeURIComponent(location || '')}`;
}

const CEREMONY_IMAGES = [
  { re: /gaye\s*holud|holud|haldi/i, img: './assets/template-06-gaye-holud.webp' },
  { re: /mehdi|mehndi|mehendi|henna/i, img: './assets/mehendi.webp' },
  { re: /sangeet|musical|dance/i, img: './assets/template-06-sangeet.webp' },
  { re: /reception|dinner|banquet/i, img: './assets/template-06-reception.webp' },
  { re: /bou\s*bhat|boubhat|walima/i, img: './assets/template-06-boubhat.webp' },
  { re: /biye|bibaho|shubho|nikah|vivah|wedding|ceremony|phere|phera/i, img: './assets/template-06-shubho-bibaho.webp' }
];

function getEventPhoto(ev, idx = 0) {
  const custom = safeImg(ev.photo || ev.photo_url || ev.event_photo || ev.image || ev.image_url);
  if (custom) return custom;
  const name = String(ev.event_name || ev.name || ev.title || '');
  for (const item of CEREMONY_IMAGES) {
    if (item.re.test(name)) return item.img;
  }
  const fallbacks = [
    './assets/template-06-shubho-bibaho.webp',
    './assets/template-06-sangeet.webp',
    './assets/template-06-reception.webp',
    './assets/template-06-gaye-holud.webp'
  ];
  return fallbacks[idx % fallbacks.length];
}

export default function renderT04({ guest, wedding, events = [] } = {}) {
  const w = wedding || {};
  const orderRef = clean(w.order_reference) || clean(w.ref) || '';
  const isT04Match = !w.template_id || w.template_id === 'template-04' || w.template_id === '04';

  const storedBride = (isT04Match && orderRef) ? getStoredPhoto(`wedding_bride_photo_${orderRef}`) : '';
  const storedGroom = (isT04Match && orderRef) ? getStoredPhoto(`wedding_groom_photo_${orderRef}`) : '';
  const storedVenue = (isT04Match && orderRef) ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : '';

  // Bride & Groom Names
  const brideName = clean(w.bride_name) || 'Bride';
  const groomName = clean(w.groom_name) || 'Groom';
  const brideInit = brideName.charAt(0).toUpperCase() || 'B';
  const groomInit = groomName.charAt(0).toUpperCase() || 'G';
  const brideFirst = clean(w.name_order) !== 'groom_first';

  // Photos
  const customBridePhoto = safeImg(w.bride_photo || w.bride_photo_url || w.bride_image || w.photo_bride || w.image2 || storedBride || (orderRef ? getStoredPhoto(`wedding_bride_photo_${orderRef}`) : ''));
  const customGroomPhoto = safeImg(w.groom_photo || w.groom_photo_url || w.groom_image || w.photo_groom || w.image1 || storedGroom || (orderRef ? getStoredPhoto(`wedding_groom_photo_${orderRef}`) : ''));
  const customVenuePhoto = safeImg(w.venue_photo || w.venue_photo_url || w.venue_image || w.banquet_photo || w.banquet_image || w.photo_venue || w.image4 || storedVenue || (orderRef ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : ''));

  const bridePhoto = customBridePhoto || './assets/template-06-bride.webp';
  const groomPhoto = customGroomPhoto || './assets/template-06-groom.webp';
  const venuePhoto = customVenuePhoto || './assets/template-06-shubho-bibaho.webp';

  // Parents & Family Details
  const brideParents = clean(w.bride_parents || w.bride_father || '');
  const groomParents = clean(w.groom_parents || w.groom_father || '');
  const brideAddress = clean(w.bride_address || w.bride_city || '');
  const groomAddress = clean(w.groom_address || w.groom_city || '');

  // Venue & Location Resolution
  const hallName = clean(w.venue_title) || clean(w.banquet_name) || clean(w.hall) || clean(w.venue_name);
  const cityName = clean(w.city) || clean(w.address) || clean(w.venue_address) || clean(w.location);
  const rawVenue = clean(w.venue);
  
  let primaryVenueTitle = hallName || rawVenue || (clean(w.date) ? 'Grand Celebration Venue' : 'Venue To Follow');
  let secondaryAddress = cityName;
  if (hallName && rawVenue && rawVenue.toLowerCase() !== hallName.toLowerCase()) {
    secondaryAddress = secondaryAddress ? `${rawVenue}, ${secondaryAddress}` : rawVenue;
  }
  secondaryAddress = secondaryAddress.replace(/^,\s*|,\s*$/g, '').trim();

  const dynamicVenue = primaryVenueTitle;
  const rawMapUrl = clean(w.map_url);
  const validMapUrl = /^https?:\/\/[^\s'"<>]+$/i.test(rawMapUrl) ? rawMapUrl : '';
  const mapUrl = validMapUrl || (primaryVenueTitle ? `https://maps.google.com/?q=${encodeURIComponent(primaryVenueTitle + ' ' + secondaryAddress)}` : '');
  const venueComment = clean(w.comment) || clean(w.venue_comment) || clean(w.note) || '';

  // Date & Auspicious Timing
  const rawDate = clean(w.date);
  const rawTime = clean(w.time);
  const dateObj = parseDate(rawDate);
  const dateLong = rawDate ? formatDateLong(rawDate) : 'Date To Follow';
  const dayName = dateObj ? dateObj.dayName : '';
  const timeFormatted = formatTime(rawTime);
  const timeStr = timeFormatted ? `${timeFormatted} Onwards` : (rawDate ? 'Auspicious Muhurat' : 'Time To Follow');

  // Target timestamp for Countdown
  let countdownTarget = '';
  if (dateObj) {
    let hh = 19, mm = 0;
    if (rawTime) {
      const tm = rawTime.match(/^([01]?\d|2[0-3]):([0-5]\d)/);
      if (tm) { hh = +tm[1]; mm = +tm[2]; }
    }
    const dt = new Date(dateObj.y, dateObj.mo - 1, dateObj.d, hh, mm, 0);
    countdownTarget = dt.toISOString();
  }

  // Google Calendar link
  let gcalDateStart = null;
  if (dateObj) {
    gcalDateStart = new Date(dateObj.y, dateObj.mo - 1, dateObj.d, 19, 0, 0);
  }
  const gcalUrl = buildGCalUrl({
    title: `${groomName} & ${brideName}'s Wedding`,
    start: gcalDateStart,
    location: `${primaryVenueTitle}, ${secondaryAddress}`,
    details: `Cordially inviting you to celebrate the wedding of ${groomName} & ${brideName}.`
  });

  // Guest Details & Badge logic
  const guestName = clean(guest?.name) || clean(guest?.guest_name) || '';
  const hasFamily = Boolean(guest?.with_family);
  const isFamilyAlreadyInName = /family/i.test(guestName);
  const guestDisplayName = guestName
    ? (hasFamily && !isFamilyAlreadyInName ? `${guestName} & Family` : guestName)
    : 'Respected Guest';

  const guestBadge = hasFamily
    ? 'Family'
    : (guest?.persons && guest.persons > 1 ? `${guest.persons} Persons` : 'Personal Invitation');

  // Page 1 tP Badge text
  const tPText = hasFamily
    ? 'Family'
    : (guest?.persons && guest.persons > 1 ? `${guest.persons} Persons` : 'Personal Invitation');

  // Events / Programme List
  const defaultEvents = [
    { event_name: 'Mehendi & Sangeet', event_date: rawDate || '2026-11-20', event_time: '17:00', venue: primaryVenueTitle, note: 'An evening of joyful music, henna, and celebratory melodies.' },
    { event_name: 'Wedding Ceremony', event_date: rawDate || '2026-11-20', event_time: rawTime || '19:30', venue: primaryVenueTitle, note: 'Auspicious wedding vows and royal banquet dinner.' }
  ];
  const eventList = (Array.isArray(events) && events.length) ? events : defaultEvents;

  const formattedDayUpper = dateObj ? dayName.toUpperCase() : '';
  const formattedScrollDate = dateObj
    ? `${String(dateObj.d).padStart(2, '0')} · ${dateObj.monthName.toUpperCase()} · ${dateObj.y}`
    : dateLong;

  const buildGoldLotusSvg = (idSuffix = '1') => `
    <svg viewBox="0 0 320 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="t04Gold${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff7cc"/>
          <stop offset="38%" stop-color="#ecc04c"/>
          <stop offset="78%" stop-color="#b98119"/>
          <stop offset="100%" stop-color="#7c4e08"/>
        </linearGradient>
        <linearGradient id="t04Line${idSuffix}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#b8892b" stop-opacity="0"/>
          <stop offset="50%" stop-color="#c99b2e" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="#7c4e08"/>
        </linearGradient>
        <linearGradient id="t04LineR${idSuffix}" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stop-color="#b8892b" stop-opacity="0"/>
          <stop offset="50%" stop-color="#c99b2e" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="#7c4e08"/>
        </linearGradient>
      </defs>
      <path d="M12 22 L114 22" stroke="url(#t04Line${idSuffix})" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M206 22 L308 22" stroke="url(#t04LineR${idSuffix})" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M114 22 C122 14, 134 15, 137 22 C139 27, 132 31, 127 28 C124 26, 125 22, 129 22" stroke="#8f5e0c" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <path d="M137 22 C143 29, 151 29, 154 24" stroke="url(#t04Gold${idSuffix})" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M206 22 C198 14, 186 15, 183 22 C181 27, 188 31, 193 28 C196 26, 195 22, 191 22" stroke="#8f5e0c" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <path d="M183 22 C177 29, 169 29, 166 24" stroke="url(#t04Gold${idSuffix})" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <circle cx="114" cy="22" r="2.6" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="0.7"/>
      <circle cx="206" cy="22" r="2.6" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="0.7"/>
      <circle cx="131" cy="17" r="2" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="0.6"/>
      <circle cx="189" cy="17" r="2" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="0.6"/>
      <!-- Sculpted Center Lotus -->
      <path d="M160 32 C147 32, 139 25, 141 15 C148 16, 154 22, 160 32 Z" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="0.9"/>
      <path d="M160 32 C173 32, 181 25, 179 15 C172 16, 166 22, 160 32 Z" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="0.9"/>
      <path d="M160 31 C150 28, 146 18, 151 9 C156 12, 159 19, 160 31 Z" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="0.9"/>
      <path d="M160 31 C170 28, 174 18, 169 9 C164 12, 161 19, 160 31 Z" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="0.9"/>
      <path d="M160 31 C153 23, 153 12, 160 4 C167 12, 167 23, 160 31 Z" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="1"/>
      <circle cx="160" cy="34.5" r="2.2" fill="url(#t04Gold${idSuffix})" stroke="#7c4e08" stroke-width="0.7"/>
      <circle cx="155" cy="33" r="1.4" fill="#fff3b8" stroke="#7c4e08" stroke-width="0.6"/>
      <circle cx="165" cy="33" r="1.4" fill="#fff3b8" stroke="#7c4e08" stroke-width="0.6"/>
    </svg>`;

  const buildSapphireCornerSvg = (pos, idSuffix = '') => `
    <svg class="t04-scroll-corner ${pos}" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="t04Cg${pos}${idSuffix}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff4bf"/>
          <stop offset="45%" stop-color="#dfaf3e"/>
          <stop offset="100%" stop-color="#7c4e08"/>
        </linearGradient>
        <radialGradient id="t04Sap${pos}${idSuffix}" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#7eb8ff"/>
          <stop offset="38%" stop-color="#1547c8"/>
          <stop offset="100%" stop-color="#071a5c"/>
        </radialGradient>
      </defs>
      <path d="M4 46 C4 22, 22 4, 46 4" stroke="url(#t04Cg${pos}${idSuffix})" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M8 34 C9 20, 20 9, 34 8" stroke="#b8892b" stroke-width="1" stroke-linecap="round"/>
      <path d="M22 10 C28 6, 36 8, 36 14 C31 15, 25 14, 22 10 Z" fill="url(#t04Cg${pos}${idSuffix})" stroke="#7c4e08" stroke-width="0.7"/>
      <path d="M10 22 C6 28, 8 36, 14 36 C15 31, 14 25, 10 22 Z" fill="url(#t04Cg${pos}${idSuffix})" stroke="#7c4e08" stroke-width="0.7"/>
      <ellipse cx="14.5" cy="14.5" rx="5.2" ry="3.2" transform="rotate(-45 14.5 14.5)" fill="url(#t04Sap${pos}${idSuffix})" stroke="#c99b2e" stroke-width="1.1"/>
      <ellipse cx="24" cy="12" rx="3.2" ry="1.8" transform="rotate(-15 24 12)" fill="url(#t04Sap${pos}${idSuffix})" stroke="#c99b2e" stroke-width="0.8"/>
      <ellipse cx="12" cy="24" rx="1.8" ry="3.2" transform="rotate(15 12 24)" fill="url(#t04Sap${pos}${idSuffix})" stroke="#c99b2e" stroke-width="0.8"/>
      <circle cx="13" cy="13" r="1.2" fill="#e6f2ff" opacity="0.85"/>
    </svg>`;

  const buildFiligreeSideSvg = (side = 'l') => `
    <svg class="t04-bar-cap ${side}" viewBox="0 0 36 42" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="t04Fg${side}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff4bf"/>
          <stop offset="50%" stop-color="#dca936"/>
          <stop offset="100%" stop-color="#7c4e08"/>
        </linearGradient>
        <radialGradient id="t04Fs${side}" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#80bcff"/>
          <stop offset="45%" stop-color="#1444c4"/>
          <stop offset="100%" stop-color="#061652"/>
        </radialGradient>
      </defs>
      <path d="M35 8 C24 8, 17 15, 6 21 C17 27, 24 34, 35 34" stroke="url(#t04Fg${side})" stroke-width="2" stroke-linecap="round"/>
      <path d="M29 12 C22 12, 18 16, 18 21 C18 26, 22 30, 29 30" stroke="#9e6d12" stroke-width="1.2" fill="none"/>
      <circle cx="19" cy="21" r="6.2" fill="url(#t04Fg${side})" stroke="#7c4e08" stroke-width="0.9"/>
      <circle cx="19" cy="21" r="4.2" fill="url(#t04Fs${side})" stroke="#f7e08a" stroke-width="0.7"/>
      <circle cx="17.5" cy="19.5" r="1.2" fill="#ffffff" opacity="0.85"/>
      <circle cx="28" cy="9" r="1.8" fill="url(#t04Fg${side})"/>
      <circle cx="28" cy="33" r="1.8" fill="url(#t04Fg${side})"/>
    </svg>`;

  const buildTasselSvg = () => `
    <svg class="t04-tassel-svg" viewBox="0 0 76 112" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="t04TsGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#8a5a10"/>
          <stop offset="35%" stop-color="#fff4b8"/>
          <stop offset="68%" stop-color="#d4a02b"/>
          <stop offset="100%" stop-color="#7c4e08"/>
        </linearGradient>
        <linearGradient id="t04TsBlue" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#061d66"/>
          <stop offset="35%" stop-color="#1851db"/>
          <stop offset="65%" stop-color="#0c329e"/>
          <stop offset="100%" stop-color="#04154f"/>
        </linearGradient>
        <radialGradient id="t04Pearl" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#f7efe2"/>
          <stop offset="100%" stop-color="#c9b48f"/>
        </radialGradient>
      </defs>
      <!-- Mount Loop & Stacked Gold Rings -->
      <circle cx="38" cy="6" r="4.5" stroke="url(#t04TsGold)" stroke-width="2.4" fill="none"/>
      <ellipse cx="38" cy="13" rx="5.5" ry="3.2" fill="url(#t04TsGold)" stroke="#6e4406" stroke-width="0.7"/>
      <!-- Turned Gold Bell Cap -->
      <path d="M29 25 C29 17, 47 17, 47 25 L50 32 C42 35, 34 35, 26 32 Z" fill="url(#t04TsGold)" stroke="#6e4406" stroke-width="0.9"/>
      <ellipse cx="38" cy="34" rx="13" ry="3.5" fill="url(#t04TsGold)" stroke="#6e4406" stroke-width="0.8"/>
      <!-- Royal Sapphire Blue & Gold Silk Tassel Folds -->
      <path d="M26 36 L14 86 C18 89, 24 89, 28 86 L34 36 Z" fill="url(#t04TsBlue)" stroke="#051342" stroke-width="0.7"/>
      <path d="M50 36 L62 86 C58 89, 52 89, 48 86 L42 36 Z" fill="url(#t04TsBlue)" stroke="#051342" stroke-width="0.7"/>
      <path d="M32 36 L26 89 C30 91, 34 91, 36 89 L37 36 Z" fill="url(#t04TsGold)" stroke="#6e4406" stroke-width="0.6"/>
      <path d="M44 36 L50 89 C46 91, 42 91, 40 89 L39 36 Z" fill="url(#t04TsGold)" stroke="#6e4406" stroke-width="0.6"/>
      <path d="M35 36 L34 92 C37 93.5, 39 93.5, 42 92 L41 36 Z" fill="url(#t04TsBlue)" stroke="#051342" stroke-width="0.6"/>
      <!-- Subtle Silk Sheen Ribs -->
      <path d="M28 40 L19 84" stroke="#5b8eff" stroke-width="0.9" opacity="0.55"/>
      <path d="M48 40 L57 84" stroke="#5b8eff" stroke-width="0.9" opacity="0.55"/>
      <!-- 5 Lustrous White Pearls with Gold Eyelets -->
      ${[
        [18, 95, 5.2],
        [27, 98, 5.4],
        [38, 100, 6.2],
        [49, 98, 5.4],
        [58, 95, 5.2]
      ].map(([cx, cy, r]) => `
        <circle cx="${cx}" cy="${cy - r - 1}" r="1.7" fill="url(#t04TsGold)"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#t04Pearl)" stroke="#b59d70" stroke-width="0.6"/>
        <circle cx="${cx - r * 0.3}" cy="${cy - r * 0.3}" r="${(r * 0.28).toFixed(1)}" fill="#ffffff" opacity="0.9"/>
      `).join('')}
    </svg>`;

  // Family Signoff & Signature format: "The Pari & Param Families"
  const defaultFamilyName = (brideName && groomName && brideName !== 'Bride' && groomName !== 'Groom')
    ? `The ${brideName} & ${groomName} Families`
    : 'The Pari & Param Families';
  const familySignature = clean(w.footer_text) || clean(w.families) || defaultFamilyName;

  return `
<!-- Template 04: Royal Butterfly Garden Invitation Suite -->

<style id="t04-styles">
:root {
  --landing: url("./assets/template-04-landing.webp");
  --page: url("./assets/template-04-page.webp");
  --border: url("./assets/template-04-border.webp");
  --bfly: url("./assets/template-04-butterfly.webp");
}
.t04-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  height: 100vh;
  height: 100dvh;
  min-height: 100dvh;
  margin: 0;
  padding: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #070d1f;
  overflow: hidden;
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}
.t04-wrapper * {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
.stage {
  position: relative;
  width: 100%;
  max-width: 480px;
  height: 100%;
  height: 100vh;
  min-height: 100vh;
  height: 100dvh;
  min-height: 100dvh;
  margin: 0 auto;
  container-type: size;
  overflow: hidden;
  background: #fff9ec;
  font-family: 'Cormorant Garamond', serif;
  box-shadow: 0 0 50px rgba(0, 0, 0, 0.7);
  image-rendering: -webkit-optimize-contrast;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
@media (max-width: 600px) {
  .stage {
    max-width: 100% !important;
    width: 100vw !important;
    height: 100vh !important;
    min-height: 100vh !important;
    height: 100dvh !important;
    min-height: 100dvh !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
}
.scroller {
  position: absolute;
  inset: 0;
  overflow-y: auto;
  scroll-snap-type: none;
  scrollbar-width: none;
  overscroll-behavior: contain;
  touch-action: pan-y;
}
.scroller::-webkit-scrollbar { display: none; }
.scroller.lock { overflow: hidden; touch-action: none; }

.pg {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  height: 100cqh;
  width: 100%;
  scroll-snap-align: start;
  overflow: hidden;
}
#p2 {
  background: var(--page) center/100% 100% no-repeat;
}
.glow {
  position: absolute;
  width: 30cqw;
  height: 30cqw;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 200, 90, 0.85), rgba(255, 170, 60, 0.3) 40%, transparent 70%);
  mix-blend-mode: screen;
  transform: translate(-50%, -50%);
  opacity: 0;
  pointer-events: none;
  will-change: opacity, transform;
}
.on .glow { animation: pulse 3s ease-in-out infinite; }
@keyframes pulse {
  0%, 100% { opacity: .5; transform: translate(-50%, -50%) scale(.9); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1.12); }
}

.card {
  position: absolute;
  left: 6%;
  right: 6%;
  top: max(2.8cqh, 14px);
  bottom: calc(max(12.5cqh, 84px) + env(safe-area-inset-bottom, 0px));
  margin: 0;
  border-radius: 3.5cqw;
  background: linear-gradient(160deg, rgba(255, 252, 244, 0.82), rgba(255, 244, 222, 0.64) 55%, rgba(255, 250, 240, 0.78));
  backdrop-filter: blur(7px) saturate(1.15);
  -webkit-backdrop-filter: blur(7px) saturate(1.15);
  box-shadow: inset 0 0 0 0.25cqw rgba(201, 162, 74, 0.85),
              inset 0 0 0 1cqw rgba(255, 248, 230, 0.5),
              inset 0 0 0 1.25cqw rgba(201, 162, 74, 0.45),
              0 2cqw 6cqw rgba(90, 58, 8, 0.28);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  justify-content: safe space-between;
  padding: clamp(12px, 2.2cqh, 18px) clamp(12px, 3.6cqw, 18px) clamp(10px, 2cqh, 16px);
  text-align: center;
  gap: clamp(3px, 0.7cqh, 7px);
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-y;
  scrollbar-width: none;
  z-index: 2;
}
.card::-webkit-scrollbar { display: none; }

#p2::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(60, 35, 5, 0.22));
  pointer-events: none;
}
#p2::after {
  content: '';
  position: absolute;
  inset: -20%;
  background: linear-gradient(105deg, transparent 42%, rgba(255, 240, 190, 0.28) 50%, transparent 58%);
  mix-blend-mode: screen;
  pointer-events: none;
  animation: ray 9s ease-in-out infinite;
}
@keyframes ray {
  0% { transform: translateX(-40%); }
  60%, 100% { transform: translateX(40%); }
}

.rv {
  opacity: 0;
  transform: translateY(2cqw);
  transition: opacity .8s ease, transform .8s ease;
  transition-delay: calc(var(--i, 0) * .22s);
}
.show .rv { opacity: 1; transform: none; }

.kick {
  font: 700 clamp(12.5px, 3.6cqw, 15.5px)/1.15 Cinzel, serif;
  letter-spacing: .38cqw;
  color: #3d2203;
  text-transform: uppercase;
}
.sub-kick {
  font: 700 clamp(11.5px, 3.1cqw, 14px)/1.25 Cinzel, serif;
  letter-spacing: .2cqw;
  color: #6b0f1a;
}
.div {
  width: 38cqw;
  height: .35cqw;
  background: linear-gradient(90deg, transparent, #c9a24a, transparent);
  position: relative;
  margin: .4cqw 0;
}
.div::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 1.6cqw;
  height: 1.6cqw;
  background: #c9a24a;
  transform: translate(-50%, -50%) rotate(45deg);
  box-shadow: 0 0 1.5cqw rgba(255, 214, 110, 0.9);
}

.p2-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(3px, 0.7cqh, 6px);
  width: 100%;
  flex-shrink: 0;
}
.p2-crest {
  width: clamp(160px, 52cqw, 220px);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin: 0 auto;
  filter: drop-shadow(0 2px 6px rgba(140, 92, 14, 0.28));
}
.p2-crest svg {
  width: 100%;
  height: auto;
  display: block;
}
.t04-bf-lane {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(26px, 7.5cqw, 34px) minmax(0, 1fr);
  gap: 1.5cqw;
  width: 100%;
  height: clamp(50px, 8.5cqh, 72px);
  align-items: center;
  flex-shrink: 0;
  pointer-events: none;
  overflow: visible;
}
.t04-bf-perch {
  position: relative;
  width: clamp(82px, 24cqw, 112px);
  height: clamp(50px, 8.5cqh, 72px);
  margin: 0 auto;
  pointer-events: none;
  overflow: visible;
}
@media (max-height: 700px) {
  .p2-crest { width: clamp(146px, 48cqw, 195px); margin: 0 auto; }
  .t04-bf-lane { height: 44px; }
  .t04-bf-perch { width: 74px; height: 44px; }
  .pair { padding-top: 0; }
  .ph { width: clamp(70px, 21cqw, 88px); height: clamp(70px, 21cqw, 88px); }
  .nm-slot { min-height: clamp(28px, 10cqw, 44px); }
}

.pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(26px, 7.5cqw, 34px) minmax(0, 1fr);
  gap: 1.5cqw;
  width: 100%;
  align-items: start;
  padding-top: 0;
  margin: 0;
}
.col {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .8cqw;
}
.amp {
  font: 9cqw/1 'Great Vibes', cursive;
  color: #b8892b;
  align-self: start;
  padding-top: 7cqw;
}
.ph {
  width: clamp(78px, 23cqw, 102px);
  height: clamp(78px, 23cqw, 102px);
  border-radius: 50%;
  padding: .9cqw;
  background: conic-gradient(#f7e08a, #b8892b, #fff3b8, #9a6f1c, #f7e08a);
  box-shadow: 0 .6cqw 2cqw rgba(90, 58, 8, 0.4), 0 0 3cqw rgba(255, 205, 100, 0.55);
}
.ph > div {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  overflow: hidden;
  background: #f4e6c4;
  display: grid;
  place-items: center;
  font: 12cqw/1 'Great Vibes', cursive;
  color: #0b1740;
}
.ph img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.nm-slot {
  width: 100%;
  min-height: clamp(32px, 11cqw, 52px);
  display: flex;
  align-items: center;
  justify-content: center;
}
.nm {
  font: calc(clamp(16px, 7.2cqw, 34px) * var(--nm-scale, 1))/1.12 'Great Vibes', cursive;
  color: #0b1740;
  white-space: normal;
  text-wrap: balance;
  overflow-wrap: break-word;
  word-break: normal;
  hyphens: none;
  max-width: 100%;
  width: 100%;
  text-align: center;
  filter: drop-shadow(0 .2cqw .2cqw rgba(201, 162, 74, 0.6));
}
.journey-tag {
  font: 700 italic clamp(12.5px, 3.4cqw, 15.5px)/1.25 'Cormorant Garamond', serif;
  color: #462703;
  letter-spacing: .06cqw;
}
.role-lbl {
  font: 700 clamp(11px, 2.7cqw, 13px)/1 Cinzel, serif;
  letter-spacing: .24cqw;
  color: #9a6c12;
  text-transform: uppercase;
}
.rel {
  font: 700 clamp(11.5px, 2.7cqw, 13.5px)/1.15 Cinzel, serif;
  letter-spacing: .14em;
  color: #462703;
  text-transform: lowercase;
}
.rel-full {
  font-size: .85em;
  opacity: .85;
}
.fa {
  font: 700 clamp(13px, 3.3cqw, 16.5px)/1.2 'Cormorant Garamond', serif;
  color: #1a1004;
  max-width: 100%;
  text-wrap: balance;
  overflow-wrap: break-word;
  word-break: normal;
}
.ad {
  font: 700 clamp(12px, 3cqw, 14.5px)/1.25 'Cormorant Garamond', serif;
  color: #2b1806;
  max-width: 100%;
  white-space: normal;
  text-wrap: balance;
  overflow-wrap: break-word;
  word-break: break-word;
}
.p2-quote {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  margin-top: 2px;
  padding-top: clamp(8px, 1.4cqh, 12px);
  border-top: 1px solid rgba(201, 162, 74, 0.45);
  width: 92%;
}
.p2-ornament {
  font-size: clamp(14px, 3.8cqw, 18px);
  color: #b8892b;
  line-height: 1;
}
.p2-quote-text {
  font: 700 italic clamp(13.5px, 3.4cqw, 16px)/1.35 'Cormorant Garamond', serif;
  color: #462703;
  text-align: center;
}
.t04-pull-tagline {
  font: 500 italic clamp(11.5px, 3cqw, 14.5px)/1.32 'Cormorant Garamond', serif;
  color: #5a3a08;
  max-width: 92%;
  margin: 0.2cqw auto;
  text-align: center;
}
.p3-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(3px, 0.7cqh, 6px);
  width: 100%;
  flex-shrink: 0;
}
.cd-section-title {
  font: 700 clamp(10.5px, 2.5cqw, 13px)/1.1 Cinzel, serif;
  letter-spacing: .22cqw;
  color: #6b0f1a;
  text-transform: uppercase;
  margin-top: .8cqw;
}
.venue-loc-sub {
  font: 600 clamp(12px, 3.2cqw, 15px)/1.25 'Cormorant Garamond', serif;
  color: #5a3a08;
}
.sig-prefix {
  font: 500 italic clamp(11.5px, 3cqw, 14.5px)/1.3 'Cormorant Garamond', serif;
  color: #5a3a08;
  text-align: center;
}

/* Inner Paper Cards */
.pg.paper {
  background: radial-gradient(#fff9ec, #f7e8c8 70%, #ebd29d);
}
.bd {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 8.5cqw;
  height: 100%;
  background: var(--border) 0 0/auto 100% no-repeat;
  -webkit-mask: linear-gradient(90deg, #000 70%, transparent);
  mask: linear-gradient(90deg, #000 70%, transparent);
  z-index: 1;
}
.bd.l { left: 0; }
.bd.r { right: 0; transform: scaleX(-1); }

.card-paper {
  position: absolute;
  left: 6%;
  right: 6%;
  top: max(4cqh, 20px);
  bottom: calc(max(14cqh, 88px) + env(safe-area-inset-bottom, 0px));
  border-radius: 3.5cqw;
  background: linear-gradient(160deg, rgba(255, 252, 244, 0.85), rgba(255, 246, 228, 0.72) 55%, rgba(255, 250, 240, 0.82));
  backdrop-filter: blur(8px) saturate(1.15);
  -webkit-backdrop-filter: blur(8px) saturate(1.15);
  box-shadow: inset 0 0 0 0.2cqw rgba(201, 162, 74, 0.85),
              inset 0 0 0 0.8cqw rgba(255, 248, 230, 0.5),
              inset 0 0 0 1.0cqw rgba(201, 162, 74, 0.4),
              0 2cqw 5cqw rgba(90, 58, 8, 0.22);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  justify-content: safe space-between;
  padding: clamp(14px, 4cqw, 20px);
  text-align: center;
  gap: clamp(8px, 1.5cqh, 14px);
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-y;
  scrollbar-width: none;
  z-index: 2;
}
.card-paper::-webkit-scrollbar { display: none; }
#prog-card {
  justify-content: flex-start;
  padding-bottom: max(18px, 3.5cqh);
}
#p4 {
  height: auto;
  min-height: 100dvh;
  overflow: visible;
  display: flow-root;
}
#p4 #prog-card {
  position: relative;
  left: auto;
  right: auto;
  top: auto;
  bottom: auto;
  width: 88%;
  margin: max(3.5cqh, 18px) auto calc(max(14cqh, 88px) + env(safe-area-inset-bottom, 0px));
  height: auto;
  max-height: none;
  overflow: visible;
}

/* Programme Timeline with Ceremony Thumbnails */
.prog-list {
  display: flex;
  flex-direction: column;
  gap: 2.8cqw;
  width: 100%;
  margin-top: 1cqw;
}
.prog-item {
  display: flex;
  flex-direction: column;
  border-radius: 2.4cqw;
  background: rgba(255, 255, 255, 0.75);
  border: 1.5px solid rgba(201, 162, 74, 0.55);
  box-shadow: 0 .8cqw 2.5cqw rgba(90, 58, 8, 0.1);
  overflow: hidden;
  text-align: center;
}
.prog-img-wrap {
  position: relative;
  width: 100%;
  height: 22cqw;
  overflow: hidden;
  background: #ebd8b2;
}
.prog-img-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.prog-badge {
  position: absolute;
  top: 1.5cqw;
  left: 2cqw;
  padding: .5cqw 2.2cqw;
  border-radius: 50px;
  background: rgba(107, 15, 26, 0.9);
  color: #ffe082;
  font: 700 clamp(9.5px, 2.2cqw, 11.5px)/1 Cinzel, serif;
  letter-spacing: .15cqw;
  box-shadow: 0 .4cqw 1.2cqw rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(255, 224, 130, 0.6);
}
.prog-info {
  padding: clamp(10px, 2.5cqw, 16px) clamp(10px, 3cqw, 16px);
  display: flex;
  flex-direction: column;
  gap: clamp(4px, 0.8cqw, 8px);
  align-items: center;
}
.prog-item-title {
  font: 700 clamp(14px, 3.8cqw, 18px)/1.18 Cinzel, serif;
  color: #6b0f1a;
  letter-spacing: .15cqw;
}
.prog-item-time {
  font: 600 clamp(12.5px, 3.2cqw, 16px)/1.25 'Cormorant Garamond', serif;
  color: #5a3a08;
}
.prog-item-venue {
  font: 600 clamp(12px, 3cqw, 15px)/1.25 'Cormorant Garamond', serif;
  color: #1a1004;
}
.prog-item-note {
  font: 500 italic clamp(11.5px, 2.8cqw, 14px)/1.3 'Cormorant Garamond', serif;
  color: #4a2c06;
}
.add-cal-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1cqw;
  margin-top: .6cqw;
  align-self: center;
  font: 600 clamp(10px, 2.4cqw, 12.5px)/1 Cinzel, serif;
  color: #6b0f1a;
  text-decoration: none;
  padding: clamp(6px, 1.4cqw, 9px) clamp(12px, 3cqw, 18px);
  border-radius: 50px;
  background: rgba(201, 162, 74, 0.18);
  border: 1px solid rgba(201, 162, 74, 0.6);
  transition: all .2s;
}

/* Royal Golden Rod & Pull-to-Reveal Scroll for Save the Date */
#date-card {
  justify-content: center;
  gap: clamp(8px, 1.8cqh, 14px);
}
#date-card.is-revealed {
  justify-content: space-evenly;
  gap: clamp(4px, 1.2cqh, 10px);
}
.t04-lotus-divider {
  width: clamp(200px, 68cqw, 280px);
  margin: 0 auto;
  filter: drop-shadow(0 2px 5px rgba(140, 92, 14, 0.28));
}
.t04-lotus-divider svg {
  width: 100%;
  height: auto;
  display: block;
}
.t04-scroll-wrap {
  position: relative;
  width: min(90cqw, 350px);
  max-width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0 auto;
}
.t04-rod {
  position: relative;
  z-index: 4;
  display: flex;
  align-items: center;
  width: 100%;
  height: 18px;
}
.t04-finial {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  flex-shrink: 0;
  background: radial-gradient(circle at 32% 28%, #fffbe0 0%, #f5ce5c 38%, #bd8218 74%, #6e4206 100%);
  border: 1px solid rgba(110, 66, 6, 0.8);
  box-shadow: 0 3px 7px rgba(80, 48, 6, 0.45), inset 0 1px 2px rgba(255, 255, 255, 0.75);
}
.t04-rod-bar {
  flex: 1;
  height: 12px;
  border-radius: 3px;
  background: linear-gradient(180deg, #fff9d2 0%, #f2c44e 30%, #b57b14 68%, #d9a834 88%, #7a4b07 100%);
  border-top: 1px solid rgba(255, 248, 200, 0.8);
  border-bottom: 1px solid #744708;
  box-shadow: 0 4px 10px rgba(70, 42, 6, 0.38);
}
.t04-scroll-body {
  width: 88%;
  max-height: 0;
  opacity: 0;
  overflow: hidden;
  transform-origin: top center;
  transition: max-height 0.72s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
  will-change: max-height, opacity;
  position: relative;
  z-index: 3;
}
.t04-scroll-wrap.is-revealed .t04-scroll-body {
  max-height: clamp(180px, 40cqh, 245px);
  opacity: 1;
}
.t04-scroll-parchment {
  padding: clamp(7px, 2cqw, 10px);
  background: linear-gradient(180deg, #ebd29b 0%, #fffaf0 10%, #fdf4dd 90%, #e5c686 100%);
  border-left: 3.5px solid #c9962b;
  border-right: 3.5px solid #c9962b;
  box-shadow: inset 4px 0 8px rgba(120, 78, 12, 0.2),
              inset -4px 0 8px rgba(120, 78, 12, 0.2),
              inset 0 6px 10px rgba(120, 80, 12, 0.14),
              inset 0 -6px 10px rgba(120, 80, 12, 0.14),
              0 8px 18px rgba(90, 58, 8, 0.2);
}
.t04-scroll-inner-border {
  position: relative;
  border: 1.5px solid #b9861f;
  outline: 1px solid rgba(201, 162, 74, 0.55);
  outline-offset: -4px;
  padding: clamp(18px, 4.5cqw, 24px) clamp(16px, 4.2cqw, 24px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(3px, 0.7cqh, 6px);
  background: rgba(255, 253, 246, 0.72);
  text-align: center;
}
.t04-scroll-corner {
  position: absolute;
  width: clamp(26px, 6.8cqw, 34px);
  height: clamp(26px, 6.8cqw, 34px);
  pointer-events: none;
}
.t04-scroll-corner.tl { top: 2px; left: 2px; }
.t04-scroll-corner.tr { top: 2px; right: 2px; transform: scaleX(-1); }
.t04-scroll-corner.bl { bottom: 2px; left: 2px; transform: scaleY(-1); }
.t04-scroll-corner.br { bottom: 2px; right: 2px; transform: scale(-1); }
.t04-scroll-day {
  font: 700 clamp(10.5px, 2.5cqw, 12.5px)/1 Cinzel, serif;
  letter-spacing: .28em;
  color: #15429e;
  text-transform: uppercase;
}
.t04-scratch-date {
  font: 700 clamp(15px, 4.2cqw, 20px)/1.18 Cinzel, serif;
  color: #5a0a14;
  letter-spacing: .08cqw;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.9);
}
.t04-date-rule {
  width: clamp(80px, 28cqw, 120px);
  height: 1px;
  background: linear-gradient(90deg, transparent, #c99b2e, transparent);
  margin: 1px 0;
}
.t04-scratch-time {
  font: 600 clamp(12px, 3.1cqw, 15px)/1.25 'Cormorant Garamond', serif;
  color: #4a2c06;
}
.t04-scratch-badge {
  font: 700 clamp(9.5px, 2.2cqw, 11.5px)/1.1 Cinzel, serif;
  letter-spacing: .12cqw;
  color: #9a6f1c;
  text-transform: uppercase;
}
.t04-scroll-bottom {
  position: relative;
  z-index: 4;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: -3px;
}
.t04-tassel-handle {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  background: none;
  border: 0;
  padding: 0 22px 4px;
  margin-top: -2px;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.t04-tassel-handle:active { cursor: grabbing; }
.t04-tassel-svg {
  width: clamp(50px, 14cqw, 64px);
  height: auto;
  display: block;
  transform-origin: 50% 6%;
  animation: t04TasselSway 3s ease-in-out infinite;
  filter: drop-shadow(0 5px 8px rgba(10, 24, 70, 0.26));
}
@keyframes t04TasselSway {
  0%, 100% { transform: rotate(-2.5deg); }
  50% { transform: rotate(2.5deg); }
}
.t04-pull-cta {
  margin-top: 4px;
  padding: clamp(6px, 1.5cqw, 8px) clamp(14px, 3.6cqw, 20px);
  border-radius: 999px;
  background: linear-gradient(180deg, #ffe996 0%, #f1c14d 42%, #c58b18 88%, #edd070 100%);
  color: #462203;
  font: 700 clamp(10px, 2.3cqw, 12px)/1.1 Cinzel, serif;
  letter-spacing: .14cqw;
  border: 1.5px solid #8a5a10;
  box-shadow: 0 4px 12px rgba(90, 58, 8, 0.28), inset 0 1px 1px rgba(255, 255, 255, 0.85);
  text-transform: uppercase;
}
.t04-scroll-wrap.is-revealed .t04-tassel-handle {
  cursor: default;
  padding-bottom: 0;
}
.t04-scroll-wrap.is-revealed .t04-pull-cta,
.t04-scroll-wrap.is-revealed .t04-pull-finger {
  display: none !important;
}
.t04-pull-finger {
  position: absolute;
  left: calc(50% + clamp(38px, 11cqw, 52px));
  top: 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: none;
  z-index: 6;
  animation: t04FingerPull 1.6s ease-in-out infinite;
}
.t04-finger-icon {
  font-size: clamp(19px, 5cqw, 24px);
  line-height: 1;
  transform: rotate(180deg);
  filter: drop-shadow(0 2px 5px rgba(90, 58, 8, 0.3));
}
.t04-finger-trail {
  width: 2px;
  height: 14px;
  margin-top: 2px;
  background: linear-gradient(180deg, rgba(184, 137, 43, 0.85), transparent);
}
@keyframes t04FingerPull {
  0% { opacity: 0; transform: translateY(-4px); }
  25% { opacity: 1; transform: translateY(0); }
  75% { opacity: 1; transform: translateY(20px); }
  100% { opacity: 0; transform: translateY(24px); }
}

/* Petal & Confetti Burst Layer */
.t04-burst-layer {
  position: absolute;
  inset: -20px -16px;
  pointer-events: none;
  overflow: visible;
  z-index: 12;
}
.t04-burst-piece {
  position: absolute;
  left: 50%;
  top: 48%;
  pointer-events: none;
  animation: t04BurstParticle var(--dur, 1.9s) cubic-bezier(0.16, 0.85, 0.35, 1) forwards;
}
.t04-burst-piece.petal {
  width: 11px;
  height: 14px;
  border-radius: 75% 0 75% 25%;
  box-shadow: inset 0 0 4px rgba(255, 255, 255, 0.35);
}
.t04-burst-piece.confetti {
  width: 7px;
  height: 7px;
  border-radius: 1.5px;
}
@keyframes t04BurstParticle {
  0% { opacity: 1; transform: translate(-50%, -50%) rotate(0deg) scale(0.6); }
  72% { opacity: 1; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) rotate(var(--rot)) scale(1.05); }
}

/* Hidden Until Date Is Revealed: One-Line Live Countdown + Add to Calendar */
.t04-after-reveal {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(8px, 1.4cqh, 12px);
  max-height: 0;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  overflow: hidden;
  transform: translateY(10px);
  transition: max-height 0.55s ease, opacity 0.48s ease 0.16s, transform 0.48s ease 0.16s;
}
.t04-after-reveal.is-revealed {
  max-height: 150px;
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: none;
  margin-top: clamp(2px, 0.8cqh, 6px);
}
.t04-countdown-filigree-wrap {
  position: relative;
  width: min(92cqw, 355px);
  max-width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.t04-bar-cap {
  width: clamp(24px, 7cqw, 34px);
  height: auto;
  flex-shrink: 0;
  z-index: 2;
  filter: drop-shadow(0 2px 4px rgba(100, 62, 8, 0.25));
}
.t04-bar-cap.l { margin-right: -7px; }
.t04-bar-cap.r { margin-left: -7px; transform: scaleX(-1); }
.countdown-line {
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: clamp(3px, 1.2cqw, 8px);
  padding: clamp(7px, 1.7cqw, 10px) clamp(10px, 2.8cqw, 16px);
  border-radius: 10px;
  background: linear-gradient(180deg, #fffdf7, #f9edd2);
  border: 1.5px solid #c99b2e;
  outline: 1px solid rgba(184, 137, 43, 0.45);
  outline-offset: -4px;
  box-shadow: 0 4px 12px rgba(90, 58, 8, 0.14);
  font-family: 'Cormorant Garamond', Georgia, serif;
  color: #5a3a08;
}
.t04-gold-pill-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1.2cqw;
  min-width: clamp(190px, 56cqw, 240px);
  padding: clamp(9px, 2.2cqw, 12px) clamp(20px, 5cqw, 28px);
  border-radius: 999px;
  background: linear-gradient(180deg, #ffe996 0%, #f1c14d 42%, #c58b18 88%, #edd070 100%);
  color: #462203;
  font: 700 clamp(10.5px, 2.6cqw, 13px)/1.1 Cinzel, serif;
  letter-spacing: .16cqw;
  text-decoration: none;
  border: 1.5px solid #8a5a10;
  box-shadow: 0 5px 14px rgba(100, 62, 8, 0.32),
              inset 0 1.5px 1px rgba(255, 255, 255, 0.85),
              inset 0 -2px 4px rgba(120, 72, 6, 0.3);
  cursor: pointer;
  text-transform: uppercase;
  margin-top: 2px;
}
.t04-gold-pill-btn:active { transform: scale(0.97); }
.cd-unit {
  display: inline-flex;
  align-items: baseline;
  gap: 2.5px;
}
.cd-unit strong {
  font-family: Cinzel, serif;
  font-weight: 700;
  font-size: clamp(12.5px, 3.5cqw, 16px);
  color: #6b0f1a;
}
.cd-unit small {
  font-size: clamp(10.5px, 2.6cqw, 13px);
  font-weight: 600;
  color: #5a3a08;
}
.cd-dot {
  color: #b8892b;
  font-weight: 700;
  font-size: clamp(12px, 3cqw, 15px);
}

/* Venue Showcase */
.venue-photo-wrap {
  width: 100%;
  max-width: clamp(190px, 60cqw, 265px);
  border-radius: 2.5cqw;
  padding: .6cqw;
  background: conic-gradient(#f7e08a, #b8892b, #fff3b8, #9a6f1c, #f7e08a);
  box-shadow: 0 1cqw 3cqw rgba(90, 58, 8, 0.2);
  margin: .4cqw auto;
}
.venue-photo-wrap img {
  width: 100%;
  height: clamp(118px, 32cqw, 175px);
  object-fit: cover;
  border-radius: 2cqw;
  display: block;
}
.venue-arch-wrap {
  width: 100%;
  max-width: 44cqw;
  height: 22cqw;
  border-radius: 2.5cqw;
  background: rgba(201, 162, 74, 0.12);
  border: 1.5px dashed rgba(201, 162, 74, 0.6);
  display: grid;
  place-items: center;
  margin: .8cqw auto;
}
.venue-arch-icon {
  font-size: 8cqw;
}
.venue-address-text {
  display: flex;
  flex-direction: column;
  gap: .8cqw;
  margin: .8cqw 0;
  width: 100%;
  align-items: center;
}
.venue-name-bold {
  font: 700 4.2cqw/1.2 Cinzel, serif;
  color: #6b0f1a;
  letter-spacing: .15cqw;
}
.venue-full-addr {
  font: 600 clamp(12px, 3.3cqw, 16px)/1.3 'Cormorant Garamond', serif;
  color: #1a1004;
  max-width: 92%;
  text-wrap: balance;
}
.venue-timing {
  font: 600 clamp(12px, 3.1cqw, 15px)/1.25 'Cormorant Garamond', serif;
  color: #5a3a08;
}
.venue-note {
  font: 500 italic clamp(11.5px, 2.8cqw, 14px)/1.25 'Cormorant Garamond', serif;
  color: #4a2c06;
}

/* Gold Action Buttons */
.gold-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1.5cqw;
  padding: clamp(9px, 2.4cqw, 13px) clamp(18px, 5cqw, 26px);
  border-radius: 50px;
  background: linear-gradient(135deg, #b8892b, #e0be6c 50%, #9a6f1c);
  color: #fff;
  font: 700 clamp(10.5px, 2.8cqw, 13px)/1.1 Cinzel, serif;
  letter-spacing: .2cqw;
  text-decoration: none;
  box-shadow: 0 .8cqw 2.5cqw rgba(90, 58, 8, 0.35);
  border: 1px solid rgba(255, 235, 170, 0.6);
  cursor: pointer;
  transition: transform .2s, box-shadow .2s;
  text-transform: uppercase;
  margin-top: .5cqw;
}
.gold-btn:active { transform: scale(0.97); }

.gold-btn-sm {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1.2cqw;
  padding: clamp(8px, 2cqw, 11px) clamp(16px, 4cqw, 22px);
  border-radius: 50px;
  background: linear-gradient(135deg, #b8892b, #e0be6c 50%, #9a6f1c);
  color: #fff;
  font: 700 clamp(10.5px, 2.5cqw, 12.5px)/1.1 Cinzel, serif;
  letter-spacing: .18cqw;
  text-decoration: none;
  box-shadow: 0 .6cqw 2cqw rgba(90, 58, 8, 0.28);
  border: 1px solid rgba(255, 235, 170, 0.6);
  cursor: pointer;
  margin-top: .8cqw;
}

.venue-signature {
  display: flex;
  flex-direction: column;
  gap: .6cqw;
  align-items: center;
  margin-top: 1cqw;
  padding-top: 1.2cqw;
  border-top: 1px solid rgba(201, 162, 74, 0.35);
  width: 100%;
}
.sig-name {
  font: 700 italic clamp(14px, 3.6cqw, 18px)/1.2 'Cormorant Garamond', serif;
  color: #6b0f1a;
}
.sig-sub {
  font: 500 italic clamp(11.5px, 2.8cqw, 14px)/1.25 'Cormorant Garamond', serif;
  color: #5a3a08;
}
.start-again-btn {
  margin-top: .5cqw;
  padding: 8px 16px;
  background: none;
  border: none;
  font: 600 clamp(10.5px, 2.5cqw, 12.5px)/1 Cinzel, serif;
  letter-spacing: .2cqw;
  color: #b8892b;
  cursor: pointer;
  text-transform: uppercase;
}

/* Page 1 Intro / Landing Screen */
#intro {
  position: absolute;
  inset: 0;
  z-index: 5;
  background: var(--landing) center/100% 100% no-repeat;
  opacity: 1;
  transition: opacity .25s, transform 1.2s ease;
  will-change: opacity, transform;
  cursor: pointer;
  touch-action: manipulation;
}
#intro.ready { opacity: 1; }
#intro.out {
  opacity: 0;
  transform: scale(1.06);
  transition: opacity 1.6s ease, transform 1.6s ease;
  pointer-events: none;
}
.tx {
  position: absolute;
  left: 0;
  right: 0;
  text-align: center;
  pointer-events: none;
  transform: translateY(-50%);
  max-width: 78cqw;
  margin: 0 auto;
  white-space: normal;
  text-wrap: balance;
  line-height: 1.15;
}
.tx span { display: inline-block; }

#tW {
  top: 7.2%;
  font: 700 clamp(15px, 4.9cqw, 22px)/1.1 Cinzel, serif;
  color: #520812;
  letter-spacing: .55cqw;
  text-shadow: 0 1px 0 rgba(255, 252, 244, 0.96), 0 0 10px rgba(255, 248, 232, 0.9);
}
#tW span, .nmL span {
  background: linear-gradient(100deg, #4f0812 0%, #8c1426 38%, #c98f22 50%, #8c1426 62%, #4f0812 100%) 0 0/260% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
  animation: sheen 6s ease-in-out infinite;
  padding: 0 .4cqw;
}
@keyframes sheen {
  0%, 35% { background-position: 100% 0; }
  80%, 100% { background-position: 0 0; }
}
#tW, .nmL {
  filter: drop-shadow(0 1px 1px rgba(255, 250, 236, 0.95)) drop-shadow(0 .2cqw .3cqw rgba(160, 118, 32, 0.45));
}
#tC {
  top: 11.4%;
  font: 700 clamp(10.5px, 2.7cqw, 12.5px)/1.15 Cinzel, serif;
  color: #462b04;
  letter-spacing: .3cqw;
  text-shadow: 0 1px 0 rgba(255, 252, 244, 0.96), 0 0 8px rgba(255, 248, 232, 0.92);
}
.nmL {
  font: clamp(22px, 6.8cqw, 33px)/1.08 'Great Vibes', cursive;
  color: #6b0f1a;
}
#tG { top: 16.5%; }
#tA {
  top: 20.6%;
  font: clamp(18px, 5.8cqw, 28px)/1 'Great Vibes', cursive;
  color: #9e6f19;
  text-shadow: 0 1px 0 rgba(255, 252, 244, 0.96), 0 0 10px rgba(255, 244, 200, 0.95);
}
#tB { top: 24.8%; }
#tI {
  top: 30.0%;
  font: 700 clamp(10px, 2.6cqw, 12.5px)/1.15 Cinzel, serif;
  color: #462b04;
  letter-spacing: .32cqw;
  text-shadow: 0 1px 0 rgba(255, 252, 244, 0.96), 0 0 8px rgba(255, 248, 232, 0.92);
}
#tN {
  top: 34.4%;
  width: fit-content;
  max-width: 76cqw;
  font: 700 italic clamp(15px, 4.6cqw, 21px)/1.15 'Cormorant Garamond', serif;
  color: #520812;
  padding: clamp(3px, 0.9cqw, 6px) clamp(12px, 3.8cqw, 20px);
  border-radius: 999px;
  background: rgba(255, 251, 242, 0.88);
  border: 1px solid rgba(201, 162, 74, 0.55);
  box-shadow: 0 2px 10px rgba(90, 58, 8, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.95);
}
#tN span {
  color: #520812;
  text-shadow: 0 1px 0 rgba(255, 252, 244, 0.9);
  padding: 0 .2cqw;
}
#tP {
  top: 44.8%;
  width: fit-content;
  font: 700 clamp(10px, 2.6cqw, 12px)/1.15 Cinzel, serif;
  color: #462b04;
  letter-spacing: .24cqw;
  padding: 2px clamp(10px, 3cqw, 14px);
  border-radius: 999px;
  background: rgba(255, 251, 242, 0.82);
  text-shadow: 0 1px 0 rgba(255, 252, 244, 0.95);
}
#pill {
  position: absolute;
  left: 30.2%;
  width: 39.6%;
  top: 79%;
  height: 8.5%;
  border: 0;
  background: none;
  cursor: pointer;
  z-index: 6;
}
#fx {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 9;
  mix-blend-mode: screen;
}

/* 3D Butterfly positioned centered in the lower arch */
.bf {
  position: absolute;
  left: 21%;
  top: 53%;
  width: 58cqw;
  height: 47cqw;
  z-index: 8;
  perspective: 100cqw;
  cursor: pointer;
  will-change: transform, opacity;
  transform-origin: 50% 50%;
  --a: 24deg;
}
.bf.fast {
  --fl: .22s;
  --a: 58deg;
}
.bf.dead { pointer-events: none; }
.bf.landed {
  left: 10cqw;
  right: auto;
  top: clamp(132px, 24cqh, 198px);
  width: clamp(110px, 31cqw, 140px);
  height: clamp(89px, 25cqw, 114px);
  transform: rotate(-12deg) translateZ(0);
  opacity: 1 !important;
  visibility: visible !important;
  pointer-events: none !important;
  z-index: 6;
  --fl: 3.6s;
  --a: 26deg;
  filter: drop-shadow(0 6px 14px rgba(90, 58, 8, 0.38));
}
.t04-bf-perch > .bf.landed {
  position: relative !important;
  left: auto !important;
  right: auto !important;
  top: auto !important;
  width: 100% !important;
  height: 100% !important;
  transform: rotate(-10deg) translateZ(0);
}
.bf i {
  position: absolute;
  top: 0;
  height: 100%;
  background: var(--bfly) 0 0/auto 100% no-repeat;
  will-change: transform;
  backface-visibility: visible;
}
.bf .l {
  left: 0;
  width: 60%;
  background-size: 166.67% 100%;
  background-position: 0 0;
  transform-origin: 100% 50%;
  animation: wl var(--fl, 3.2s) ease-in-out infinite;
}
.bf .r {
  left: 60%;
  width: 40%;
  background-size: 250% 100%;
  background-position: 100% 0;
  transform-origin: 0 50%;
  animation: wr var(--fl, 3.2s) ease-in-out infinite;
}
.bf .b {
  left: 55.6%;
  width: 12.8%;
  background-size: 781.25% 100%;
  background-position: 63.8% 0;
  z-index: 2;
}
@keyframes wl {
  0%, 100% { transform: rotateY(0); }
  50% { transform: rotateY(var(--a, 24deg)); }
}
@keyframes wr {
  0%, 100% { transform: rotateY(0); }
  50% { transform: rotateY(calc(var(--a, 24deg) * -1)); }
}
.bf::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 40%, rgba(255, 255, 255, 0.55) 50%, transparent 60%) -150% 0/250% 100%;
  mix-blend-mode: overlay;
  -webkit-mask: var(--bfly) 0 0/100% 100% no-repeat;
  mask: var(--bfly) 0 0/100% 100% no-repeat;
  animation: glint 3.6s ease-in-out infinite;
  pointer-events: none;
}
@keyframes glint {
  0%, 60% { background-position: -150% 0; }
  100% { background-position: 150% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .bf i, .bf::after, .on .glow { animation-duration: 6s; }
}
${PRIME_FOOTER_CSS}
</style>

<div class="t04-wrapper">
  <main class="stage" id="stage">
    <!-- Scrollable Snapping Pages -->
    <div class="scroller lock" id="sc">
      <!-- Page 2: Two Hearts · One Destiny -->
      <section class="pg" id="p2">
        <div class="glow" style="left:8.8%;top:72.3%"></div>
        <div class="glow" style="left:91.5%;top:72%"></div>
        <div class="card" id="card">
          <div class="p2-header">
            <div class="kick rv" style="--i:0">TWO HEARTS · ONE DESTINY</div>
            <div class="sub-kick rv" style="--i:0.4">Together with their Families</div>
            <div class="journey-tag rv" style="--i:0.8">The Journey of Love &amp; Togetherness</div>
            <div class="p2-crest rv" style="--i:1.2" aria-hidden="true">
              ${buildGoldLotusSvg('P2')}
            </div>
          </div>
          <div class="t04-bf-lane rv" style="--i:1.6" aria-hidden="true">
            ${brideFirst ? '<div class="t04-bf-perch" id="t04-bf-perch"></div><div></div><div></div>' : '<div></div><div></div><div class="t04-bf-perch" id="t04-bf-perch"></div>'}
          </div>
          <div class="pair rv" style="--i:2">
            ${(() => {
              const brideCol = {
                role: 'BRIDE',
                phRole: 'bride-ph',
                name: brideName,
                init: brideInit,
                photo: bridePhoto,
                rel: 'd/o',
                parents: brideParents,
                address: brideAddress
              };
              const groomCol = {
                role: 'GROOM',
                phRole: 'groom-ph',
                name: groomName,
                init: groomInit,
                photo: groomPhoto,
                rel: 's/o',
                parents: groomParents,
                address: groomAddress
              };
              const cols = brideFirst ? [brideCol, groomCol] : [groomCol, brideCol];
              const renderCol = (c, idx) => `
            <div class="col" style="--i:${idx}">
              <div class="ph" data-role="${c.phRole}">
                <div>
                  <img src="${c.photo}" alt="${esc(c.name)}" loading="lazy" decoding="async" onerror="this.style.display='none';this.parentElement.textContent='${c.init}';" />
                </div>
              </div>
              <div class="role-lbl">${c.role}</div>
              <div class="nm-slot"><div class="nm" ${getCoupleNameAttrs(c.name)}>${esc(c.name)}</div></div>
              ${c.parents ? `<div class="rel">${c.rel}</div><div class="fa">${esc(c.parents)}</div>` : ''}
              ${c.address ? `<div class="ad">📍 ${esc(c.address)}</div>` : ''}
            </div>`;
              return `${renderCol(cols[0], 0)}
            <div class="amp">&amp;</div>
            ${renderCol(cols[1], 1)}`;
            })()}
          </div>
          <div class="p2-quote rv" style="--i:3">
            <div class="p2-ornament">❖</div>
            <p class="p2-quote-text">Two hearts, two families,<br>one beautiful beginning.</p>
          </div>
        </div>
      </section>

      <!-- Page 3: Save the Date — Interactive Pull-to-Reveal Royal Scroll -->
      <section class="pg paper" id="p3">
        <div class="bd l"></div>
        <div class="bd r"></div>
        <div class="card-paper" id="date-card">
          <div class="p3-header">
            <div class="kick">AUSPICIOUS WEDDING MUHURAT</div>
            <div class="sub-kick">SAVE THE DATE</div>
            <div class="t04-lotus-divider">${buildGoldLotusSvg('P3')}</div>
          </div>

          <!-- Royal Golden Rod & Pull-to-Reveal Scroll -->
          <div class="t04-scroll-wrap" id="t04-scroll-reveal">
            <div class="t04-rod t04-rod-top" aria-hidden="true">
              <span class="t04-finial"></span>
              <span class="t04-rod-bar"></span>
              <span class="t04-finial"></span>
            </div>

            <div class="t04-scroll-body" id="t04-scroll-body">
              <div class="t04-scroll-parchment">
                <div class="t04-scroll-inner-border">
                  ${buildSapphireCornerSvg('tl', 'S3')}
                  ${buildSapphireCornerSvg('tr', 'S3')}
                  ${buildSapphireCornerSvg('bl', 'S3')}
                  ${buildSapphireCornerSvg('br', 'S3')}
                  ${formattedDayUpper ? `<div class="t04-scroll-day">${esc(formattedDayUpper)}</div>` : ''}
                  <div class="t04-scratch-date">${esc(formattedScrollDate)}</div>
                  <div class="t04-date-rule" aria-hidden="true"></div>
                  <div class="t04-scratch-time">⏰ Auspicious Muhurat: ${esc(timeStr)}</div>
                  <div class="t04-scratch-badge">✦ Shubh Vivah · Sacred Union ✦</div>
                </div>
              </div>
            </div>

            <div class="t04-scroll-bottom">
              <div class="t04-rod t04-rod-bot" aria-hidden="true">
                <span class="t04-finial"></span>
                <span class="t04-rod-bar"></span>
                <span class="t04-finial"></span>
              </div>

              <button
                type="button"
                class="t04-tassel-handle"
                id="t04-tassel-handle"
                aria-label="Pull or tap tassel to reveal the wedding date"
                aria-expanded="false"
                aria-controls="t04-after-reveal"
              >
                ${buildTasselSvg()}
                <span class="t04-pull-cta">↕ Pull Down or Tap</span>
              </button>

              <div class="t04-pull-finger" id="t04-pull-finger" aria-hidden="true">
                <span class="t04-finger-icon">👆</span>
                <span class="t04-finger-trail"></span>
              </div>
            </div>

            <div class="t04-burst-layer" id="t04-burst-layer" aria-hidden="true"></div>
          </div>

          <!-- Hidden Until Date Is Revealed: Filigree One-Line Countdown + Metallic Gold Pill Button -->
          <div class="t04-after-reveal" id="t04-after-reveal" aria-hidden="true">
            <div class="t04-countdown-filigree-wrap">
              ${buildFiligreeSideSvg('l')}
              <div class="countdown-line" id="t04-countdown" data-target="${countdownTarget}">
                <span class="cd-unit"><strong data-cd="days">00</strong> <small>days</small></span>
                <span class="cd-dot" aria-hidden="true">·</span>
                <span class="cd-unit"><strong data-cd="hours">00</strong> <small>hrs</small></span>
                <span class="cd-dot" aria-hidden="true">·</span>
                <span class="cd-unit"><strong data-cd="minutes">00</strong> <small>min</small></span>
                <span class="cd-dot" aria-hidden="true">·</span>
                <span class="cd-unit"><strong data-cd="seconds">00</strong> <small>sec</small></span>
              </div>
              ${buildFiligreeSideSvg('r')}
            </div>

            <a href="${gcalUrl}" target="_blank" rel="noopener noreferrer" class="t04-gold-pill-btn" id="t04-calendar" tabindex="-1">
              📅 Add to Calendar
            </a>
          </div>
        </div>
      </section>

      <!-- Page 4: Wedding Programme with Ceremony Photos -->
      <section class="pg paper" id="p4">
        <div class="bd l"></div>
        <div class="bd r"></div>
        <div class="card-paper" id="prog-card">
          <div class="kick">WEDDING PROGRAMME</div>
          <div class="sub-kick">Sacred Ceremonies &amp; Celebrations</div>
          <div class="div"></div>
          <div class="prog-list">
            ${eventList.map((e, idx) => {
              const eName = clean(e.event_name) || clean(e.name) || clean(e.title) || `Ceremony ${idx + 1}`;
              const eDateStr = formatEventDate(e.event_date || rawDate);
              const eTimeStr = formatTime(e.event_time || rawTime);
              const eVenue = clean(e.venue) || clean(e.venue_title) || primaryVenueTitle;
              const eNote = clean(e.note) || clean(e.comment) || clean(e.description) || venueComment;
              const evImg = getEventPhoto(e, idx);
              return `
              <div class="prog-item">
                <div class="prog-img-wrap">
                  <img src="${esc(evImg)}" alt="${esc(eName)}" loading="lazy" decoding="async" onerror="this.src='./assets/template-06-shubho-bibaho.webp';" />
                  <span class="prog-badge">CEREMONY ${idx + 1}</span>
                </div>
                <div class="prog-info">
                  <div class="prog-item-title">${esc(eName)}</div>
                  ${(eDateStr || eTimeStr) ? `<div class="prog-item-time">🗓️ ${esc(eDateStr)}${eTimeStr ? ' • ⏰ ' + esc(eTimeStr) : ''}</div>` : ''}
                  ${eVenue ? `<div class="prog-item-venue">📍 ${esc(eVenue)}</div>` : ''}
                  ${eNote ? `<div class="prog-item-note">“${esc(eNote)}”</div>` : ''}
                  <a href="${gcalUrl}" target="_blank" rel="noopener noreferrer" class="add-cal-link">
                    📅 Add To Calendar
                  </a>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- Page 5: Celebration Venue & Directions -->
      <section class="pg paper" id="p5">
        <div class="bd l"></div>
        <div class="bd r"></div>
        <div class="card-paper" id="venue-card">
          <div class="kick">CELEBRATION VENUE</div>
          <div class="sub-kick">${esc(primaryVenueTitle)}</div>
          ${secondaryAddress ? `<div class="venue-loc-sub">${esc(secondaryAddress)}</div>` : ''}
          <div class="div"></div>
          <div class="venue-photo-wrap">
            <img src="${esc(venuePhoto)}" alt="${esc(primaryVenueTitle)}" class="venue-img" loading="lazy" decoding="async" onerror="this.src='./assets/template-06-shubho-bibaho.webp';" />
          </div>
          <div class="venue-address-text">
            <p class="venue-name-bold">${esc(primaryVenueTitle)}</p>
            ${secondaryAddress ? `<p class="venue-full-addr">📍 ${esc(secondaryAddress)}</p>` : ''}
            ${timeStr ? `<p class="venue-timing">⏰ ${esc(timeStr)}</p>` : ''}
            ${venueComment ? `<p class="venue-note"><em>“${esc(venueComment)}”</em></p>` : ''}
          </div>
          <div class="venue-actions">
            <a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" class="gold-btn" id="t04-maps">
              📍 Get Directions • Google Maps
            </a>
          </div>
          <div class="royal-standalone-rsvp-row">
            <button type="button" class="royal-rsvp-launch-btn royal-venue-rsvp-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" aria-label="Respond to Invitation RSVP">
              <span class="royal-rsvp-icon" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8.5-5.4-8.5-11.2A4.8 4.8 0 0 1 12 7.1a4.8 4.8 0 0 1 8.5 2.7C20.5 15.6 12 21 12 21z"/></svg></span> Respond · RSVP
            </button>
          </div>

          <div class="venue-signature">
            <div class="sig-prefix">With love, affection, and best wishes,</div>
            <div class="sig-name">${esc(familySignature)}</div>
            <div class="sig-sub">We eagerly look forward to celebrating with you!</div>
            <button type="button" class="start-again-btn" data-restart>Start Again ↻</button>
          </div>
          ${renderPrimeFooter({ compact: true, color: '#4a2a30' })}
        </div>
      </section>
    </div>

    <!-- Entrance Landing Screen with Exact Butterfly Animations -->
    <div id="intro" role="button" tabindex="0" aria-label="Open invitation" data-open>
      <div class="tx" id="tW"><span>WELCOME</span></div>
      <div class="tx" id="tC"><span>A CELEBRATION OF LOVE</span></div>
      <div class="tx nmL" id="tG"><span>${esc(groomName)}</span></div>
      <div class="tx" id="tA"><span>&amp;</span></div>
      <div class="tx nmL" id="tB"><span>${esc(brideName)}</span></div>
      <div class="tx" id="tI"><span>CORDIALLY INVITED</span></div>
      <div class="tx" id="tN"><span>${esc(guestDisplayName)}</span></div>
      <div class="tx" id="tP"><span>${esc(tPText)}</span></div>
      <button id="pill" aria-label="Open" data-open></button>
    </div>

    <canvas id="fx"></canvas>
    <div class="bf" id="bf" role="button" tabindex="0" aria-label="Open invitation" data-open><i class="l"></i><i class="r"></i><i class="b"></i></div>
  </main>
</div>
`;
}

export function mount(root, { guest, wedding, events } = {}) {
  if (!root) return () => {};

  const st = (typeof root.querySelector === 'function' ? root.querySelector('#stage') : null) || root;
  const bf = typeof root.querySelector === 'function' ? root.querySelector('#bf') : null;
  const pill = typeof root.querySelector === 'function' ? root.querySelector('#pill') : null;
  const intro = typeof root.querySelector === 'function' ? root.querySelector('#intro') : null;
  const cv = typeof root.querySelector === 'function' ? root.querySelector('#fx') : null;
  const sc = typeof root.querySelector === 'function' ? root.querySelector('#sc') : null;
  const p2 = typeof root.querySelector === 'function' ? root.querySelector('#p2') : null;

  let raf = 0;
  let countdownTimer = null;
  const cleanups = [];

  // 1. Batched Text Fitting (groups DOM reads before writes)
  let fitRaf = 0;
  const fitAll = () => {
    if (typeof root.querySelector !== 'function' || !st) return;
    const clientW = st.clientWidth || 360;
    const getCS = (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function')
      ? el => parseFloat(window.getComputedStyle(el).fontSize || '16')
      : () => 16;

    const specs = [];
    ['tW', 'tC', 'tG', 'tB', 'tI', 'tN', 'tP'].forEach(id => {
      const el = root.querySelector('#' + id);
      if (el) specs.push({ el, box: el.firstElementChild || el, mx: 74 * clientW / 100, minPx: 11 });
    });
    if (!specs.length) return;

    for (const sp of specs) if (sp.el.style) sp.el.style.fontSize = '';
    const updates = [];
    for (const sp of specs) {
      const base = getCS(sp.el);
      const w = typeof sp.box.getBoundingClientRect === 'function' ? sp.box.getBoundingClientRect().width : 0;
      if (w > sp.mx && sp.mx > 0) {
        const next = Math.max(sp.minPx, base * sp.mx / w);
        updates.push({ el: sp.el, next });
      }
    }
    for (const u of updates) u.el.style.fontSize = u.next + 'px';
    fitCoupleNames(root, '.pair .nm', { maxLines: 2, minPx: 14 });
  };
  const scheduleFitAll = () => {
    if (typeof requestAnimationFrame === 'function') {
      if (fitRaf) cancelAnimationFrame(fitRaf);
      fitRaf = requestAnimationFrame(() => { fitRaf = 0; fitAll(); });
    } else {
      fitAll();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('resize', scheduleFitAll, { passive: true });
    cleanups.push(() => {
      window.removeEventListener('resize', scheduleFitAll);
      if (fitRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(fitRaf);
    });
    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleFitAll).catch(() => {});
    }
  }
  const fitInitTimer = setTimeout(scheduleFitAll, 50);
  cleanups.push(() => clearTimeout(fitInitTimer));

  // 2. Canvas Fairy Dust Particle Engine
  let P = [];
  let spawn = () => {};
  let setTrail = () => {};
  if (cv && st && typeof cv.getContext === 'function') {
    const cx = cv.getContext('2d');
    const rs = () => {
      if (!cv || !st || !cx) return;
      const d = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      cv.width = (st.clientWidth || 360) * d;
      cv.height = (st.clientHeight || 540) * d;
      if (typeof cx.setTransform === 'function') cx.setTransform(d, 0, 0, d, 0, 0);
    };
    rs();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', rs, { passive: true });
      cleanups.push(() => window.removeEventListener('resize', rs));
    }

    spawn = (k, burst) => {
      if (!bf || !st || typeof st.getBoundingClientRect !== 'function' || typeof bf.getBoundingClientRect !== 'function') return;
      const s = st.getBoundingClientRect(), r = bf.getBoundingClientRect();
      const x = r.left - s.left + r.width / 2 + (Math.random() - .5) * r.width * .5;
      const y = r.top - s.top + r.height / 2 + (Math.random() - .5) * r.height * .4;
      for (let i = 0; i < k; i++) {
        const a = Math.random() * 6.283;
        const v = burst ? 1 + Math.random() * 3 : Math.random() * .6;
        P.push({
          x, y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - (burst ? 1 : .3),
          life: 0,
          max: 40 + Math.random() * 50,
          sz: 1 + Math.random() * 2.6,
          hue: 42 + Math.random() * 12
        });
      }
      if (typeof requestAnimationFrame === 'function' && !raf && (!document || !document.hidden)) {
        raf = requestAnimationFrame(loop);
      }
    };

    let trail = false;
    setTrail = (val) => { trail = Boolean(val); };
    let tLast = 0;
    const loop = (t) => {
      raf = 0;
      if (!cv || !cx || !st) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      cx.clearRect(0, 0, st.clientWidth || 360, st.clientHeight || 540);
      if (trail && t - tLast > 45) {
        spawn(3, false);
        tLast = t;
      }
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += .015;
        p.life++;
        const prog = p.life / p.max;
        if (prog >= 1) { P.splice(i, 1); continue; }
        const op = Math.sin(prog * Math.PI);
        cx.save();
        cx.beginPath();
        cx.arc(p.x, p.y, p.sz * (1 - prog * .4), 0, 6.283);
        cx.fillStyle = `hsla(${p.hue}, 100%, 75%, ${op * .9})`;
        cx.fill();
        cx.restore();
      }
      if (P.length > 0 || trail) {
        raf = requestAnimationFrame(loop);
      }
    };
  }

  // 3. Butterfly Flight & Unveiling Sequence (stays visibly perched on #p2 after landing)
  const tf = (x, y, r, s) => `translate(${x}cqw, ${y}cqh) rotate(${r}deg) scale(${s})`;
  let started = false;
  const timers = [];
  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };
  cleanups.push(() => timers.forEach(id => clearTimeout(id)));

  const start = () => {
    if (started) return;
    started = true;

    // Synchronously trigger background soundtrack (respecting explicit user mute)
    let sessionMuted = false;
    try { sessionMuted = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('guest_music_muted') === 'true'; } catch (_) {}
    const isMuted = sessionMuted
      || (typeof window !== 'undefined' && typeof window.__isMusicMutedByUser === 'function' && window.__isMusicMutedByUser());
    if (typeof window !== 'undefined') {
      if (!isMuted && typeof window.__startWeddingMusic === 'function') {
        try { window.__startWeddingMusic(false); } catch (_) {}
      }
      try { window.dispatchEvent(new CustomEvent('invitation-unveiled')); } catch (_) {}
    }

    if (intro && intro.style) intro.style.pointerEvents = 'none';
    if (!bf || !intro) return;
    bf.classList.add('fast', 'dead');
    if (bf.style) bf.style.pointerEvents = 'none';
    if (typeof bf.setAttribute === 'function') bf.setAttribute('aria-hidden', 'true');
    spawn(36, true);

    const perch = p2 && typeof p2.querySelector === 'function' ? p2.querySelector('#t04-bf-perch') : null;
    const getTargetBox = () => {
      const sr = st && typeof st.getBoundingClientRect === 'function' ? st.getBoundingClientRect() : null;
      if (!sr || sr.width <= 0) return null;
      const pr = perch && typeof perch.getBoundingClientRect === 'function' ? perch.getBoundingClientRect() : null;
      if (pr && pr.width > 0) {
        return {
          sr,
          targetW: pr.width,
          targetH: pr.height,
          targetCx: (pr.left - sr.left) + pr.width / 2,
          targetCy: (pr.top - sr.top) + pr.height / 2
        };
      }
      let targetW = Math.min(110, Math.max(76, sr.width * 0.24));
      let targetH = targetW * 0.815;
      const bridePh = p2 && typeof p2.querySelector === 'function' ? p2.querySelector('[data-role="bride-ph"]') : null;
      const p2Header = p2 && typeof p2.querySelector === 'function' ? p2.querySelector('.p2-header') : null;
      const bpr = bridePh && typeof bridePh.getBoundingClientRect === 'function' ? bridePh.getBoundingClientRect() : null;
      const hr = p2Header && typeof p2Header.getBoundingClientRect === 'function' ? p2Header.getBoundingClientRect() : null;
      let targetCx = sr.width * 0.72;
      let targetCy = Math.max(125, sr.height * 0.22);
      if (bpr && bpr.width > 0) {
        targetCx = (bpr.left - sr.left) + bpr.width / 2;
        const headerBottom = hr ? (hr.bottom - sr.top) : Math.max(100, sr.height * 0.16);
        const photoTop = bpr.top - sr.top;
        const avail = Math.max(24, photoTop - headerBottom - 6);
        if (targetH > avail) {
          targetH = Math.max(36, avail);
          targetW = targetH / 0.815;
        }
        targetCy = Math.min(photoTop - targetH / 2 - 4, headerBottom + (photoTop - headerBottom) / 2);
      }
      return { sr, targetW, targetH, targetCx, targetCy };
    };

    const syncLandedPosition = () => {
      if (!bf || !bf.classList || !bf.classList.contains('landed') || !bf.style) return;
      if (perch && bf.parentNode === perch) {
        bf.style.left = '';
        bf.style.right = '';
        bf.style.top = '';
        bf.style.width = '';
        bf.style.height = '';
        return;
      }
      const t = getTargetBox();
      if (!t) return;
      bf.style.left = `${Math.round(t.targetCx - t.targetW / 2)}px`;
      bf.style.right = 'auto';
      bf.style.top = `${Math.round(t.targetCy - t.targetH / 2)}px`;
      bf.style.width = `${Math.round(t.targetW)}px`;
      bf.style.height = `${Math.round(t.targetH)}px`;
    };

    // Compute exact px landing offset directly above Bride's photo (below header text)
    let landTransform = tf(-22, -32, -12, 0.53);
    let midArcA = tf(12, -20, 14, 0.85);
    let midArcB = tf(-14, -36, -16, 0.66);
    const tBox = getTargetBox();
    if (tBox && typeof bf.getBoundingClientRect === 'function') {
      const br = bf.getBoundingClientRect();
      if (br.width > 0) {
        const curCx = (br.left - tBox.sr.left) + br.width / 2;
        const curCy = (br.top - tBox.sr.top) + br.height / 2;
        const dx = tBox.targetCx - curCx;
        const dy = tBox.targetCy - curCy;
        const endScale = tBox.targetW / br.width;
        midArcA = `translate(${Math.round(dx * 0.35 + 24)}px, ${Math.round(dy * 0.4)}px) rotate(14deg) scale(${((1 + endScale) * 0.54).toFixed(2)})`;
        midArcB = `translate(${Math.round(dx * 0.85 - 10)}px, ${Math.round(dy * 0.88 - 18)}px) rotate(-18deg) scale(${(endScale * 1.16).toFixed(2)})`;
        landTransform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px) rotate(-12deg) scale(${endScale.toFixed(3)})`;
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', syncLandedPosition, { passive: true });
      cleanups.push(() => window.removeEventListener('resize', syncLandedPosition));
    }

    later(() => {
      setTrail(true);
      if (typeof bf.animate === 'function') {
        bf.animate([
          { transform: 'none', opacity: 1, offset: 0 },
          { transform: 'translate(2cqw, -10cqh) rotate(-8deg) scale(0.95)', opacity: 1, offset: 0.18 },
          { transform: midArcA, opacity: 1, offset: 0.46 },
          { transform: midArcB, opacity: 1, offset: 0.74 },
          { transform: landTransform, opacity: 1, offset: 1 }
        ], { duration: 3200, easing: 'cubic-bezier(.32,.08,.24,1)', fill: 'forwards' });
      }
    }, 180);

    later(() => intro.classList.add('out'), 1600);
    later(() => { if (p2) p2.classList.add('show', 'on'); }, 2200);

    later(() => {
      setTrail(false);
      bf.classList.remove('fast');
      bf.classList.add('landed');
      if (typeof bf.getAnimations === 'function') {
        bf.getAnimations().forEach(a => a.cancel());
      }
      if (perch && typeof perch.appendChild === 'function') {
        if (bf.parentNode !== perch) perch.appendChild(bf);
      } else if (p2 && bf.parentNode !== p2 && typeof p2.appendChild === 'function') {
        p2.appendChild(bf);
      }
      if (bf.style) {
        bf.style.opacity = '1';
        bf.style.visibility = 'visible';
        bf.style.pointerEvents = 'none';
        bf.style.zIndex = '6';
      }
      syncLandedPosition();
      if (intro) intro.remove();
      if (sc) sc.classList.remove('lock');
      fitAll();
    }, 3550);
  };

  const onStart = () => { start(); };
  const onStartKeydown = (e) => {
    if (e && (e.key === 'Enter' || e.key === ' ')) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      start();
    }
  };
  if (intro) {
    intro.addEventListener('click', onStart);
    intro.addEventListener('touchend', onStart, { passive: true });
    intro.addEventListener('keydown', onStartKeydown);
    cleanups.push(() => {
      intro.removeEventListener('click', onStart);
      intro.removeEventListener('touchend', onStart);
      intro.removeEventListener('keydown', onStartKeydown);
    });
  }
  if (bf) {
    bf.addEventListener('click', onStart);
    bf.addEventListener('touchend', onStart, { passive: true });
    bf.addEventListener('keydown', onStartKeydown);
    cleanups.push(() => {
      bf.removeEventListener('click', onStart);
      bf.removeEventListener('touchend', onStart);
      bf.removeEventListener('keydown', onStartKeydown);
    });
  }
  if (pill) {
    pill.addEventListener('click', onStart);
    pill.addEventListener('touchend', onStart, { passive: true });
    cleanups.push(() => {
      pill.removeEventListener('click', onStart);
      pill.removeEventListener('touchend', onStart);
    });
  }

  // Present intro immediately so first paint is never delayed by opacity:0
  if (intro) {
    intro.classList.add('ready');
    scheduleFitAll();
  }

  // 4. Interactive Pull-to-Reveal Scroll Controller (drag or tap tassel)
  const dateCard = root.querySelector('#date-card');
  const scrollWrap = root.querySelector('#t04-scroll-reveal');
  const scrollBody = root.querySelector('#t04-scroll-body');
  const tasselHandle = root.querySelector('#t04-tassel-handle');
  const afterReveal = root.querySelector('#t04-after-reveal');
  const gcalBtn = root.querySelector('#t04-calendar');
  const burstLayer = root.querySelector('#t04-burst-layer');

  function triggerPetalConfettiBurst() {
    if (typeof window !== 'undefined' && window.RoyalScratchCracker && tasselHandle && typeof tasselHandle.getBoundingClientRect === 'function') {
      const r = tasselHandle.getBoundingClientRect();
      try {
        window.RoyalScratchCracker.triggerFirecrackerCelebration(r.left + r.width / 2, r.top);
      } catch (_) {}
    }
    if (!burstLayer || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    const petalPalette = ['#1547c8', '#5b92ff', '#f7e08a', '#d4a736', '#c92a49', '#f4a4b8'];
    const total = 34;
    for (let i = 0; i < total; i++) {
      const piece = document.createElement('span');
      const isPetal = i % 2 === 0;
      piece.className = `t04-burst-piece ${isPetal ? 'petal' : 'confetti'}`;
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.35;
      const dist = 55 + Math.random() * 125;
      const tx = Math.round(Math.cos(angle) * dist);
      const ty = Math.round(Math.sin(angle) * dist * 0.85 + 24);
      const rot = `${Math.round((Math.random() - 0.5) * 520)}deg`;
      const dur = `${(1.35 + Math.random() * 0.8).toFixed(2)}s`;
      piece.style.backgroundColor = petalPalette[i % petalPalette.length];
      piece.style.setProperty('--tx', `${tx}px`);
      piece.style.setProperty('--ty', `${ty}px`);
      piece.style.setProperty('--rot', rot);
      piece.style.setProperty('--dur', dur);
      burstLayer.appendChild(piece);
    }
    later(() => {
      if (burstLayer) burstLayer.innerHTML = '';
    }, 2400);
  }

  let scrollRevealed = false;
  function revealScroll() {
    if (scrollRevealed) return;
    scrollRevealed = true;
    if (scrollBody && scrollBody.style) {
      scrollBody.style.transition = '';
      scrollBody.style.maxHeight = '';
      scrollBody.style.opacity = '';
    }
    if (tasselHandle && tasselHandle.style) {
      tasselHandle.style.transition = '';
      tasselHandle.style.transform = '';
    }
    if (scrollWrap && scrollWrap.classList) scrollWrap.classList.add('is-revealed');
    if (dateCard && dateCard.classList) dateCard.classList.add('is-revealed');
    if (afterReveal) {
      if (afterReveal.classList) afterReveal.classList.add('is-revealed');
      if (typeof afterReveal.setAttribute === 'function') afterReveal.setAttribute('aria-hidden', 'false');
    }
    if (tasselHandle && typeof tasselHandle.setAttribute === 'function') {
      tasselHandle.setAttribute('aria-expanded', 'true');
    }
    if (gcalBtn && typeof gcalBtn.removeAttribute === 'function') {
      gcalBtn.removeAttribute('tabindex');
    }
    triggerPetalConfettiBurst();
  }

  if (tasselHandle) {
    let dragging = false;
    let startY = 0;
    let lastDy = 0;
    let activePointerId = null;

    const getClientY = (e) => {
      if (!e) return 0;
      if (e.touches && e.touches[0]) return e.touches[0].clientY;
      if (e.changedTouches && e.changedTouches[0]) return e.changedTouches[0].clientY;
      return typeof e.clientY === 'number' ? e.clientY : 0;
    };

    const startPull = (e) => {
      if (scrollRevealed) return;
      dragging = true;
      startY = getClientY(e);
      lastDy = 0;
      if (e && e.pointerId !== undefined) activePointerId = e.pointerId;
      if (scrollBody && scrollBody.style) scrollBody.style.transition = 'none';
      if (tasselHandle.style) tasselHandle.style.transition = 'none';
    };

    const movePull = (e) => {
      if (!dragging || scrollRevealed) return;
      const dy = Math.max(0, Math.min(140, getClientY(e) - startY));
      lastDy = dy;
      if (scrollBody && scrollBody.style) {
        scrollBody.style.maxHeight = `${Math.round(dy * 1.45)}px`;
        scrollBody.style.opacity = dy > 3 ? String(Math.min(1, 0.25 + dy / 52)) : '0';
      }
      if (tasselHandle.style) {
        tasselHandle.style.transform = `translateY(${Math.min(24, Math.round(dy * 0.28))}px)`;
      }
      if (dy >= 48) {
        dragging = false;
        revealScroll();
      }
    };

    const endPull = () => {
      if (!dragging) return;
      dragging = false;
      activePointerId = null;
      if (scrollRevealed) return;
      if (lastDy < 8 || lastDy >= 38) {
        revealScroll();
      } else {
        if (scrollBody && scrollBody.style) {
          scrollBody.style.transition = '';
          scrollBody.style.maxHeight = '';
          scrollBody.style.opacity = '';
        }
        if (tasselHandle.style) {
          tasselHandle.style.transition = '';
          tasselHandle.style.transform = '';
        }
      }
    };

    const onTasselClick = () => { revealScroll(); };
    const onTasselKey = (e) => {
      if (e && (e.key === 'Enter' || e.key === ' ')) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        revealScroll();
      }
    };

    tasselHandle.addEventListener('click', onTasselClick);
    tasselHandle.addEventListener('keydown', onTasselKey);
    tasselHandle.addEventListener('mousedown', startPull);
    tasselHandle.addEventListener('touchstart', startPull, { passive: true });
    cleanups.push(() => {
      tasselHandle.removeEventListener('click', onTasselClick);
      tasselHandle.removeEventListener('keydown', onTasselKey);
      tasselHandle.removeEventListener('mousedown', startPull);
      tasselHandle.removeEventListener('touchstart', startPull);
    });

    if (typeof window !== 'undefined') {
      const onWinMove = (e) => {
        if (activePointerId === null || e.pointerId === undefined || e.pointerId === activePointerId) {
          movePull(e);
        }
      };
      window.addEventListener('mousemove', onWinMove, { passive: true });
      window.addEventListener('touchmove', movePull, { passive: true });
      window.addEventListener('mouseup', endPull, { passive: true });
      window.addEventListener('touchend', endPull, { passive: true });
      window.addEventListener('touchcancel', endPull, { passive: true });
      cleanups.push(() => {
        window.removeEventListener('mousemove', onWinMove);
        window.removeEventListener('touchmove', movePull);
        window.removeEventListener('mouseup', endPull);
        window.removeEventListener('touchend', endPull);
        window.removeEventListener('touchcancel', endPull);
      });
    }
  }

  // 5. Live Countdown Timer
  const cdEl = root.querySelector('#t04-countdown');
  if (cdEl && cdEl.dataset.target) {
    const targetMs = new Date(cdEl.dataset.target).getTime();
    if (!isNaN(targetMs)) {
      const daysEl = cdEl.querySelector('[data-cd="days"]');
      const hoursEl = cdEl.querySelector('[data-cd="hours"]');
      const minsEl = cdEl.querySelector('[data-cd="minutes"]');
      const secsEl = cdEl.querySelector('[data-cd="seconds"]');

      const updateCountdown = () => {
        const diff = targetMs - Date.now();
        if (diff <= 0) {
          if (daysEl) daysEl.textContent = '00';
          if (hoursEl) hoursEl.textContent = '00';
          if (minsEl) minsEl.textContent = '00';
          if (secsEl) secsEl.textContent = '00';
          return;
        }
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);

        if (daysEl) daysEl.textContent = pad(d);
        if (hoursEl) hoursEl.textContent = pad(h);
        if (minsEl) minsEl.textContent = pad(m);
        if (secsEl) secsEl.textContent = pad(s);
      };
      updateCountdown();
      countdownTimer = setInterval(updateCountdown, 1000);
      cleanups.push(() => clearInterval(countdownTimer));
    }
  }

  // 6. Start Again Button
  const restartBtn = root.querySelector('[data-restart]');
  if (restartBtn && sc) {
    restartBtn.addEventListener('click', () => {
      sc.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  return () => {
    if (raf) cancelAnimationFrame(raf);
    cleanups.forEach(fn => { try { fn(); } catch (_) {} });
  };
}
