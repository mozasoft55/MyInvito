/* ==========================================================================
   PURUSHOTTAM & SANJUKTA / PARI & PARAM (Template 14)
   Royal Palace 3D Grand Door Wedding Invitation Suite:
   - Act I (1st Image - Intro Palace Grand Door):
     - Starry night entrance with 1024x1536 geometry.
     - 3D swinging palace door leaves (lL / lR with perspective: 120cqw, transform-origin: 24.2% & 75.8%).
     - 6 glowing lanterns on the door frame igniting sequentially at i * 420ms.
     - Realtime HTML5 canvas fireworks with 5 fountain launchers & soaring rocket bursts.
     - Synthesized Web Audio API sound for offline sparkler crackle & palace chime.
     - Center royal welcome board inside arch (left: 29.3%, top: 49.5%, width: 41.4%, height: 29.6%):
       "WELCOME" in Cinzel gold, "A CELEBRATION OF LOVE", couple names in Great Vibes cursive,
       "CORDIALLY INVITED", guest name & party count badge, pulsating "OPEN" button,
       and tap hotspot on red carpet ("✦ Tap to open the invitation ✦").
     - Skip Intro button neatly nested on the board.
     - Bottom navigation dock strictly hidden on intro.
     - NO top suite bar.
   - Act II (2nd Image - Screen 1): The Royal Couple & Lineage:
     - Backdrop: Royal palace interior stage (--t14-page) with dolly zoom (.t14-bg.d { transform: scale(1.2); }).
     - Frosted glass board (.t14-board) with blur 13px, gold border, and soft shadow.
     - Traditional shloka: "॥ শ্রী শ্রী প্রজাপতয়ে নমঃ ॥"
     - "Two Hearts · One Destiny", "Together with their Families"
     - "The Journey of Love & Togetherness"
     - Left: Bride medallion photo, "Bride", dynamic Pari, "d/o", Kalam (no mother name), formatted address.
     - Center: Calligraphic "&".
     - Right: Groom medallion photo, "Groom", dynamic Param, "s/o", Abdul (no mother name), formatted address.
     - Footer tagline:
       "❖"
       "Two hearts, two families,"
       "one beautiful beginning."
     - "✦ SCROLL FOR SACRED MUHURAT ✦"
     - Floating bottom navigation dock visible from this screen onward.
   - Act III (3rd Image - Screen 2): Auspicious Wedding Muhurat:
     - Mirrored side pillars using template-14-border.svg (.t14-border-l at left:0, .t14-border-r at right:0 scaleX(-1)).
     - "Auspicious Wedding Muhurat · The Sacred Wedding Date"
     - "Scratch below to reveal our sacred wedding date, followed by live countdown & calendar"
     - Interactive Scratch & Reveal Wedding Date card with gold foil canvas.
     - Live 4-box Countdown Timer (Days, Hours, Minutes, Seconds).
     - "📅 SAVE DATE TO CALENDAR" (Google Calendar link).
   - Act IV (4th Image - Screen 3): Wedding Programme:
     - Framed with mirrored side pillars (.t14-border-l & .t14-border-r).
     - Ceremony cards with event photo thumbnails, date/time ribbons, venue, and "RSVP →" links.
   - Act V (5th Image - Screen 4): Banquet & Venue:
     - Framed with mirrored side pillars (.t14-border-l & .t14-border-r).
     - Banquet Name, Location/Address, banquet hero photo (or palace fallback), and Google Maps directions.
   - Act VI (Screen 5): Closing Blessing & Royal RSVP Suite:
     - Framed with mirrored side pillars (.t14-border-l & .t14-border-r).
     - Family Invitation Board / Respected Guest badge.
     - "✉️ OPEN ROYAL RSVP MODAL" button.
     - Closing family blessing: "With love, affection, and best wishes, / The Pari & Para Families".
     - "✨ REPLAY ENTRANCE & LIGHTS" button.
   ========================================================================== */
import { PRIME_FOOTER_CSS, renderPrimeFooter } from './promo-footer.js';
import { getCoupleNameAttrs, bindCoupleNameFit } from './couple-layout.js';
import { createSmoothScratchSurface } from '../utils/scratch-cracker.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const clean = v => String(v ?? '').trim();
const safeUrl = u => (/^https?:\/\//i.test(clean(u)) ? esc(clean(u)) : '');
const safeImg = u => {
  const s = clean(u).replace(/['"<>`;\r\n]/g, '');
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^blob:/i.test(s)) return s;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif|svg\+xml);/i.test(s)) return s;
  if (/^\.?\/?assets\/[a-z0-9_\-\/.]+\.(jpg|jpeg|png|webp|svg|gif|avif)(\?.*)?$/i.test(s)) return s;
  if (/^[a-z0-9_\-\/.]+\.(jpg|jpeg|png|webp|svg|gif|avif)$/i.test(s)) {
    return s.startsWith('.') || s.startsWith('/') ? s : `./assets/${s}`;
  }
  return '';
};

const getStoredPhoto = (...keys) => {
  try {
    for (const k of keys) {
      if (!k) continue;
      if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
        const v = localStorage.getItem(k);
        if (v && v.trim()) return v.trim();
      }
      if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.getItem === 'function') {
        const v = sessionStorage.getItem(k);
        if (v && v.trim()) return v.trim();
      }
    }
  } catch { return ''; }
  return '';
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function formatWeddingDate(raw) {
  if (!raw) return 'Saturday, 28 November 2026';
  const m = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return clean(raw);
  const d = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  if (isNaN(d.getTime())) return clean(raw);
  const dayName = DAYS[d.getDay()];
  const monthName = MONTHS[d.getMonth()];
  return `${dayName}, ${d.getDate()} ${monthName} ${d.getFullYear()}`;
}

function formatRibbonDate(dateStr, timeStr) {
  let datePart = '28 Nov 2026';
  if (dateStr) {
    const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      const d = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
      if (!isNaN(d.getTime())) {
        const shortMonth = MONTHS[d.getMonth()].slice(0, 3);
        datePart = `${d.getDate()} ${shortMonth} ${d.getFullYear()}`;
      }
    } else {
      datePart = clean(dateStr);
    }
  }
  const timePart = clean(timeStr) || '07:00 PM';
  return `${datePart} · <span style="white-space:nowrap;">${timePart}</span>`;
}

function formatAddress(addr) {
  const cleaned = clean(addr);
  if (!cleaned) return '';
  const parts = cleaned.split(/,\s*/);
  if (parts.length <= 1) return esc(cleaned);
  return parts.map(p => esc(p.trim())).filter(Boolean).join('<br>');
}

function getFatherOnly(str, fallback) {
  const c = clean(str);
  if (!c) return fallback;
  const cleaned = c.replace(/^(Mr\.?\s*and\s*Mrs\.?|Mr\.?\s*&amp;\s*Mrs\.?|Mr\.?\s*&\s*Mrs\.?)\s+/i, '');
  const m = cleaned.match(/^([A-Za-z\s]+?)(?:\s+(?:and|&amp;|&)\s+|$)/i);
  if (m && m[1]) return m[1].trim();
  const f = cleaned.split(/\s*,\s*|\s+(?:and|&amp;|&)\s+/i)[0];
  return f ? f.trim() : fallback;
}

const CEREMONY_IMAGES = [
  { re: /gaye\s*holud|haldi/i, img: './assets/template-06-gaye-holud.webp' },
  { re: /mehdi|mehndi|mehendi|henna|sangeet/i, img: './assets/template-06-mehendi.webp' },
  { re: /bibaho|wedding|biye|shaadi/i, img: './assets/template-06-shubho-bibaho.webp' },
  { re: /reception|bou\s*bhat/i, img: './assets/template-06-reception.webp' }
];

function getEventPhoto(ev) {
  const photo = safeImg(ev.photo || ev.event_photo || ev.image);
  if (photo) return photo;
  const name = clean(ev.event_name || ev.name || '');
  for (const item of CEREMONY_IMAGES) {
    if (item.re.test(name)) return item.img;
  }
  return './assets/template-06-shubho-bibaho.webp';
}

function makeCalendarLink({ title, description, location, startDate, startTime }) {
  let sDate = '20261128';
  let sTime = '190000';
  if (startDate) {
    const m = String(startDate).match(/^(\d{4})-?(\d{2})-?(\d{2})$/);
    if (m) sDate = `${m[1]}${m[2]}${m[3]}`;
  }
  if (startTime) {
    const tm = String(startTime).match(/(\d{1,2}):?(\d{2})/);
    if (tm) {
      let hh = parseInt(tm[1], 10);
      const mm = tm[2];
      if (/pm/i.test(startTime) && hh < 12) hh += 12;
      if (/am/i.test(startTime) && hh === 12) hh = 0;
      sTime = `${String(hh).padStart(2, '0')}${mm}00`;
    }
  }
  const startIso = `${sDate}T${sTime}`;
  const endIso = `${sDate}T235900`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title || 'Sacred Wedding Ceremony',
    dates: `${startIso}/${endIso}`,
    details: description || 'Cordially invited to grace the auspicious wedding celebration.',
    location: location || 'Royal Palace Banquet'
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/* ==========================================================================
   DEFAULT EXPORT: RENDER HTML
   ========================================================================== */
export default function renderTemplate14({ guest = {}, wedding = {}, events = [] } = {}) {
  const rawGuestName = clean(guest.name || guest.guest_name || guest.family_name) || 'Respected Guest';
  const rawPersons = guest.persons ?? guest.guest_count ?? guest.family_members ?? guest.party_size ?? guest.passes;
  const isExplicitPerson = guest.with_family === false || String(guest.category || '').toLowerCase() === 'person';
  const isExplicitFamily = guest.with_family === true || String(guest.category || '').toLowerCase() === 'family' || Boolean(guest.is_family) || Boolean(guest.family_name && !guest.name) || /family/i.test(rawGuestName);

  const partySize = Math.max(1, parseInt(rawPersons ?? (isExplicitFamily ? 2 : 1), 10) || (isExplicitFamily ? 2 : 1));
  const isFamily = !isExplicitPerson && (isExplicitFamily || (partySize > 1 && guest.with_family !== false));

  const hasFamilyInName = /family/i.test(rawGuestName);
  const guestDisplayName = isFamily && !hasFamilyInName ? `${rawGuestName} & Family` : rawGuestName;

  const partyBadge = isFamily
    ? 'Family'
    : (partySize > 1 ? `Personal Invitation · ${partySize} Persons` : 'Personal Invitation · 1 Person');

  const brideName = clean(wedding.bride_name) || 'Pari';
  const groomName = clean(wedding.groom_name) || 'Param';

  const orderRef = clean(wedding.order_reference) || clean(wedding.ref) || '';
  const isT14Match = !wedding.template_id || wedding.template_id === 'template-14' || wedding.template_id === '14';

  const bridePhoto = safeImg(wedding.bride_photo)
    || safeImg(wedding.bride_photo_url)
    || safeImg(wedding.bride_image)
    || safeImg(wedding.bridePhoto)
    || safeImg(wedding.photo_bride)
    || safeImg(wedding.bride_img)
    || safeImg(wedding.image2)
    || (orderRef ? getStoredPhoto(`wedding_bride_photo_${orderRef}`) : '')
    || safeImg(wedding.couple_photo)
    || './assets/template-06-bride.webp';

  const groomPhoto = safeImg(wedding.groom_photo)
    || safeImg(wedding.groom_photo_url)
    || safeImg(wedding.groom_image)
    || safeImg(wedding.groomPhoto)
    || safeImg(wedding.photo_groom)
    || safeImg(wedding.groom_img)
    || safeImg(wedding.image1)
    || (orderRef ? getStoredPhoto(`wedding_groom_photo_${orderRef}`) : '')
    || safeImg(wedding.couple_photo)
    || './assets/template-06-groom.webp';

  const brideAddr = clean(wedding.bride_address) || clean(wedding.bride_city) || '';
  const groomAddr = clean(wedding.groom_address) || clean(wedding.groom_city) || '';
  const isGroomFirst = (clean(wedding.name_order) || clean(wedding.couple_order)) === 'groom_first';

  const brideParents = clean(wedding.bride_parents) || clean(wedding.bride_father) || '';
  const groomParents = clean(wedding.groom_parents) || clean(wedding.groom_father) || '';

  const weddingDateStr = formatWeddingDate(wedding.date || wedding.event_date);
  const venueName = clean(wedding.venue)
    || clean(wedding.venue_name)
    || clean(wedding.banquet_name)
    || clean(wedding.banquet)
    || clean(wedding.venue_title)
    || clean(wedding.hall)
    || clean(wedding.hall_name)
    || 'Royal Palace Banquet';

  const venueAddr = clean(wedding.address)
    || clean(wedding.venue_address)
    || clean(wedding.location)
    || clean(wedding.city_address)
    || clean(wedding.city)
    || 'Grand Imperial Ballroom, Heritage Boulevard';

  const banquetPhoto = safeImg(wedding.venue_photo)
    || safeImg(wedding.venue_photo_url)
    || safeImg(wedding.banquet_photo)
    || safeImg(wedding.venue_image)
    || safeImg(wedding.banquet_image)
    || safeImg(wedding.photo_venue)
    || safeImg(wedding.image4)
    || (orderRef ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : '')
    || './assets/template-14-page.webp';

  const mapLink = safeUrl(wedding.map_url)
    || (venueName || venueAddr ? `https://maps.google.com/?q=${encodeURIComponent([venueName, venueAddr].filter(Boolean).join(', '))}` : '');
  const calLink = makeCalendarLink({
    title: `Wedding of ${groomName} & ${brideName}`,
    description: `You are cordially invited to celebrate the auspicious wedding of ${groomName} and ${brideName}.`,
    location: `${venueName}, ${venueAddr}`,
    startDate: wedding.date,
    startTime: wedding.time
  });

  const rawEvents = Array.isArray(events) && events.length ? events : [
    { event_name: 'Ceremony 1 · Gaye Holud', event_date: '2026-11-20', event_time: '10:00 AM', venue: venueName },
    { event_name: 'Ceremony 2 · Sangeet & Mehendi', event_date: '2026-11-24', event_time: '6:30 PM', venue: venueName },
    { event_name: 'Ceremony 3 · Shubho Bibaho', event_date: wedding.date || '2026-11-28', event_time: wedding.time || '7:00 PM', venue: venueName },
    { event_name: 'Ceremony 4 · Grand Reception', event_date: '2026-11-30', event_time: '7:30 PM', venue: venueName }
  ];

  // Geometries for 1024 x 1536 artwork
  const W0 = 1024, H0 = 1536;
  const pctW = x => `${(x / W0 * 100).toFixed(2)}%`;
  const pctH = y => `${(y / H0 * 100).toFixed(2)}%`;
  const LAMPS = [
    [175, 645, 300],
    [850, 645, 300],
    [22, 1052, 160],
    [998, 1052, 160],
    [98, 1078, 130],
    [925, 1078, 130]
  ];

  return `
<style>
/* ==========================================================================
   TEMPLATE 14 STYLES (Royal Palace 3D Grand Door Suite)
   ========================================================================== */
:root {
  --t14-landing: url('./assets/template-14-cover.webp');
  --t14-page: url('./assets/template-14-page.webp');
  --t14-border: url('./assets/template-14-border.svg');
  --t14-navy: #050a1a;
  --t14-gold-start: #fffbe8;
  --t14-gold-mid: #ffe9a6;
  --t14-gold-end: #f0c35c;
  --t14-crimson: #7a1426;
  --t14-dark-wine: #320912;
}

#t14-stage * {
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  -webkit-user-select: none;
}

#t14-stage {
  position: relative;
  overflow: hidden;
  container-type: size;
  height: 100vh;
  height: 100dvh;
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
  background: var(--t14-navy);
  font-family: 'Cormorant Garamond', Georgia, serif;
}

/* ==========================================================================
   ACT I: 3D PALACE DOOR INTRO (Screen 0)
   ========================================================================== */
.t14-intro {
  position: absolute;
  inset: 0;
  z-index: 50;
  opacity: 0;
  perspective: 120cqw;
  transition: opacity 0.6s ease;
  cursor: pointer;
  touch-action: none;
}
.t14-intro.ready {
  opacity: 1;
}
.t14-intro > * {
  position: absolute;
  inset: 0;
}

.t14-frame-wrap {
  position: absolute;
  inset: 0;
  background: var(--t14-landing) 0 0/100% 100% no-repeat;
  transition: opacity 3.6s linear;
}
.t14-frame-wrap.f {
  opacity: 0;
}

.t14-leaf {
  position: absolute;
  inset: 0;
  background: var(--t14-landing) 0 0/100% 100% no-repeat;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transition: transform 7s cubic-bezier(0.42, 0.05, 0.4, 1), filter 7s linear, opacity 1.2s ease;
  will-change: transform;
}
.t14-leaf.o {
  filter: brightness(0.3);
}
.t14-leaf-l {
  transform-origin: 24.2% 50%;
}
.t14-leaf-r {
  transform-origin: 75.8% 50%;
}
.t14-leaf-l.o {
  transform: rotateY(100deg);
}
.t14-leaf-r.o {
  transform: rotateY(-100deg);
}
.t14-leaf.x {
  opacity: 0;
}

/* 6 Glowing sequential lamps */
.t14-glow {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 225, 150, 0.95) 0%, rgba(255, 160, 50, 0.55) 28%, rgba(255, 110, 20, 0.18) 52%, transparent 70%);
  mix-blend-mode: screen;
  opacity: 0;
  pointer-events: none;
}
.t14-glow.on {
  animation: t14LampIn 1.4s ease-out forwards, t14LampFlick 1.6s 1.4s infinite alternate;
}
@keyframes t14LampIn {
  to { opacity: 0.85; }
}
@keyframes t14LampFlick {
  from { opacity: 0.85; transform: scale(0.98); }
  to { opacity: 0.55; transform: scale(1.02); }
}

/* Central Frosted Deep-Burgundy Glass Panel inside Mandap */
#t14-intro-text-box {
  position: absolute;
  left: 20.5%;
  top: 36.2%;
  right: auto;
  bottom: 11.2%;
  width: 59%;
  height: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3.4cqw 4.2cqw 3.2cqw;
  border-radius: 5cqw;
  background: linear-gradient(
    180deg,
    rgba(104, 10, 24, 0.80) 0%,
    rgba(74, 4, 16, 0.87) 52%,
    rgba(52, 2, 10, 0.91) 100%
  );
  -webkit-backdrop-filter: blur(10px) saturate(1.15);
  backdrop-filter: blur(10px) saturate(1.15);
  border: 0.42cqw solid rgba(235, 196, 106, 0.88);
  box-shadow:
    inset 0 0 0 0.9cqw rgba(70, 5, 16, 0.45),
    inset 0 0 0 1.18cqw rgba(240, 206, 122, 0.44),
    inset 0 0 8cqw rgba(212, 162, 52, 0.16),
    0 2.6cqw 7.5cqw rgba(16, 1, 5, 0.72),
    0 0 4.5cqw rgba(226, 174, 66, 0.28);
  pointer-events: auto;
  cursor: pointer;
  transition: opacity 0.8s ease;
  z-index: 6;
}
#t14-intro-text-box.h {
  opacity: 0;
  pointer-events: none;
}
.t14-glass-crest {
  position: absolute;
  top: -3.2cqw;
  left: 50%;
  transform: translateX(-50%);
  width: 28cqw;
  height: 5.5cqw;
  pointer-events: none;
  filter: drop-shadow(0 0.4cqw 0.8cqw rgba(20, 2, 5, 0.7));
}
.t14-tin {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  gap: 0.7cqh;
}
.t14-ln {
  width: auto;
  max-width: 100%;
  text-align: center;
  line-height: 1.16;
  white-space: normal;
  text-wrap: balance;
  overflow-wrap: break-word;
}
.t14-kicker-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.8cqw;
  width: 92%;
}
.t14-kicker-row::before,
.t14-kicker-row::after {
  content: '';
  flex: 1;
  height: 0.2cqw;
  background: linear-gradient(90deg, transparent, rgba(242, 212, 134, 0.75));
}
.t14-kicker-row::after {
  background: linear-gradient(90deg, rgba(242, 212, 134, 0.75), transparent);
}
.t14-sm {
  font-family: 'Cinzel', serif;
  font-weight: 700;
  font-size: clamp(9.5px, 2.55cqw, 12.5px);
  letter-spacing: 0.16em;
  color: #f4d88c;
  margin: 0;
  text-shadow: 0 0.25cqw 0.6cqw rgba(20, 2, 6, 0.9);
  white-space: nowrap;
}
.t14-wl {
  font-family: 'Cinzel', serif;
  font-weight: 700;
  font-size: clamp(19px, 6.2cqw, 30px);
  letter-spacing: 0.2em;
  padding-left: 0.2em;
  line-height: 1.05;
  background: linear-gradient(180deg, #fff7d4 0%, #f0ca68 52%, #c98f22 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0.3cqw 0.5cqw rgba(18, 2, 5, 0.92));
}
.t14-glass-div {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.6cqw;
  width: 78%;
  color: #f2cf78;
  font-size: clamp(9px, 2.2cqw, 11px);
  line-height: 1;
  margin: 0.15cqh 0;
  opacity: 0.92;
}
.t14-glass-div::before,
.t14-glass-div::after {
  content: '';
  flex: 1;
  height: 0.22cqw;
  background: linear-gradient(90deg, transparent, rgba(242, 207, 120, 0.85));
}
.t14-glass-div::after {
  background: linear-gradient(90deg, rgba(242, 207, 120, 0.85), transparent);
}
.t14-cover-couple {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding: 0 1cqw;
  gap: 0.4cqh;
}
.t14-gr {
  font-family: 'Great Vibes', cursive;
  font-weight: 400;
  font-size: calc(clamp(22px, 8cqw, 39px) * var(--nm-scale, 1));
  line-height: 1.18;
  background: linear-gradient(180deg, #fff9de 0%, #f5d376 58%, #d49b32 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0.35cqw 0.65cqw rgba(18, 2, 5, 0.92)) drop-shadow(0 0 1.4cqw rgba(255, 210, 110, 0.38));
}
.t14-gr-sub {
  font-size: calc(clamp(21px, 7.6cqw, 37px) * var(--nm-scale, 1));
}
.t14-gu {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-weight: 700;
  font-size: clamp(18px, 5.6cqw, 26px);
  color: #ffffff;
  text-shadow: 0 0.3cqw 0.9cqw rgba(15, 1, 4, 0.9);
  margin: 0.2cqh 0 0;
  line-height: 1.15;
}
.t14-subline {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-style: italic;
  font-weight: 600;
  font-size: clamp(12px, 3.3cqw, 15.5px);
  color: #f6e4bc;
  text-shadow: 0 0.25cqw 0.6cqw rgba(15, 1, 4, 0.85);
  margin: 0;
  line-height: 1.25;
}
.t14-pe {
  font-family: 'Cinzel', serif;
  font-weight: 700;
  font-size: clamp(9.5px, 2.2cqw, 11px);
  letter-spacing: 0.14em;
  color: #f4d694;
  text-shadow: 0 0.2cqw 0.5cqw rgba(15, 1, 4, 0.85);
  max-width: 92%;
  margin: 0 auto;
  text-transform: uppercase;
}
.t14-op {
  pointer-events: auto;
  cursor: pointer;
  border: 0.35cqw solid #f0cb70;
  margin-top: 0.4cqh;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 2.2cqw;
  min-width: 68%;
  font: 700 clamp(13px, 4.1cqw, 19px) 'Cinzel', serif;
  letter-spacing: 0.22em;
  color: #fff2c4;
  background: linear-gradient(180deg, #9d172c 0%, #630918 58%, #470510 100%);
  padding: 2cqw 5.5cqw;
  border-radius: 999px;
  box-shadow:
    inset 0 0 0 0.55cqw rgba(118, 15, 32, 0.88),
    inset 0 0 0 0.78cqw rgba(244, 212, 130, 0.68),
    0 0 3.2cqw rgba(255, 206, 92, 0.55),
    0 1.2cqw 2.8cqw rgba(15, 2, 5, 0.65);
  animation: t14Pulse 2s ease-in-out infinite;
}
.t14-op-gem {
  font-size: 0.72em;
  color: #f3cf72;
  letter-spacing: 0;
}
@keyframes t14Pulse {
  0%, 100% {
    box-shadow:
      inset 0 0 0 0.55cqw rgba(118, 15, 32, 0.88),
      inset 0 0 0 0.78cqw rgba(244, 212, 130, 0.68),
      0 0 2.6cqw rgba(255, 206, 92, 0.45),
      0 1.2cqw 2.8cqw rgba(15, 2, 5, 0.65);
  }
  50% {
    box-shadow:
      inset 0 0 0 0.55cqw rgba(118, 15, 32, 0.88),
      inset 0 0 0 0.78cqw rgba(255, 226, 148, 0.92),
      0 0 4.6cqw rgba(255, 214, 108, 0.88),
      0 1.2cqw 2.8cqw rgba(15, 2, 5, 0.65);
  }
}

.t14-skip-intro {
  position: absolute;
  left: 50%;
  bottom: 2.2cqw;
  transform: translateX(-50%);
  right: auto;
  top: auto;
  width: max-content;
  height: max-content;
  pointer-events: auto;
  cursor: pointer;
  background: rgba(58, 4, 12, 0.82);
  border: 0.25cqw solid rgba(235, 196, 106, 0.65);
  border-radius: 999px;
  padding: 0.9cqw 3.2cqw;
  font: 700 clamp(9.5px, 2.2cqw, 11px) 'Cinzel', serif;
  letter-spacing: 0.18em;
  color: #f4d892;
  text-shadow: 0 0.2cqw 0.4cqw rgba(0, 0, 0, 0.9);
  opacity: 0.92;
  z-index: 8;
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.t14-skip-intro:active {
  opacity: 1;
  transform: translateX(-50%) scale(0.96);
}
#t14-carpet-tap {
  display: none;
  pointer-events: none;
}

/* Fireworks Canvas */
#t14-fireworks {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 55;
  mix-blend-mode: screen;
  pointer-events: none;
  display: none;
}

/* ==========================================================================
   PAGES CONTAINER & SCREENS
   ========================================================================== */
.t14-pages {
  position: absolute;
  inset: 0;
  overflow: hidden;
  scroll-snap-type: none;
  overscroll-behavior: contain;
  scroll-behavior: smooth;
  touch-action: pan-y;
}
.t14-pages.u {
  overflow-y: auto;
  scrollbar-width: none;
}
.t14-pages.u::-webkit-scrollbar {
  display: none;
}

.t14-page {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  height: 100cqh;
  min-height: 100cqh;
  scroll-snap-align: start;
  overflow: hidden;
}

/* ==========================================================================
   SCREEN 1 (2nd Image): ROYAL COUPLE & LINEAGE (Palace Backdrop)
   ========================================================================== */
.t14-page-couple {
  background: #0b1740;
  position: relative;
  overflow: hidden;
}
.t14-bg {
  position: absolute;
  inset: 0;
  background: var(--t14-page) center top / 100% 100% no-repeat;
  transform-origin: 50% 20%;
  transform: scale(1);
  transition: transform 5s ease-out;
}
.t14-bg.d {
  transform: scale(1.05);
}

/* Frosted glass veil on Screen 1 */
.t14-board {
  position: absolute;
  left: 7.5%;
  right: 7.5%;
  top: 9%;
  bottom: calc(84px + env(safe-area-inset-bottom, 0px));
  border-radius: 4cqw;
  -webkit-backdrop-filter: blur(13px) saturate(1.1);
  backdrop-filter: blur(13px) saturate(1.1);
  background: linear-gradient(160deg, rgba(255, 250, 238, 0.62), rgba(255, 240, 214, 0.46));
  box-shadow: inset 0 0 0 0.35cqw rgba(214, 170, 70, 0.8), inset 0 0 0 0.9cqw rgba(255, 255, 255, 0.22), 0 3cqw 8cqw rgba(60, 20, 0, 0.35);
  opacity: 0;
  transition: opacity 1.4s ease;
  pointer-events: none;
  z-index: 1;
}
.t14-board.on {
  opacity: 1;
}

.t14-cb {
  position: absolute;
  left: 10%;
  width: 80%;
  top: 9.5%;
  bottom: calc(88px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-evenly;
  justify-content: safe space-evenly;
  gap: 1.4cqh;
  color: #1a1004;
  font-weight: 700;
  z-index: 2;
  text-align: center;
  padding: 1.5cqw 2cqw;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}
.t14-it {
  opacity: 0;
  transform: translateY(2cqw);
  transition: opacity 0.9s ease, transform 0.9s ease;
}
.t14-cb.on .t14-it {
  opacity: 1;
  transform: none;
}

.t14-hd {
  text-align: center;
  margin-bottom: 1cqw;
}
.t14-shloka {
  font-family: 'Cinzel', serif;
  font-size: 2.8cqw;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #801428;
  margin-bottom: 0.4cqw;
  text-shadow: 0 0 1.2cqw rgba(255, 248, 236, 0.95);
}
.t14-eyebrow {
  font: 700 3.2cqw 'Cinzel', serif;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: #4a3006;
  padding-left: 0.28em;
  text-shadow: 0 0 1.5cqw rgba(255, 248, 236, 0.9);
}
.t14-kicker {
  font-family: 'Cormorant Garamond', serif;
  font-size: 3.4cqw;
  font-style: italic;
  font-weight: 600;
  color: #63430c;
  margin-top: 0.3cqw;
  text-shadow: 0 0 1.2cqw rgba(255, 248, 236, 0.9);
}
.t14-hero-title {
  font-family: 'Cinzel', serif;
  font-size: 3.4cqw;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #801428;
  margin-top: 0.4cqw;
  padding-left: 0.2em;
  text-shadow: 0 0 1.5cqw rgba(255, 248, 236, 0.95);
}
.t14-gold-line {
  display: block;
  width: 32cqw;
  height: 0.5cqw;
  margin: 1.4cqw auto 0;
  background: linear-gradient(90deg, transparent, #b8862b, #f3d98b, #b8862b, transparent);
  border-radius: 1cqw;
}

/* Couple Columns Grid (Left Bride, Right Groom) */
.t14-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(20px, 6cqw, 30px) minmax(0, 1fr);
  width: 100%;
  align-items: start;
  margin: 0.6cqw 0;
}
.t14-col {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.t14-amp {
  width: 100%;
  text-align: center;
  font: 400 8.5cqw 'Great Vibes', cursive;
  color: #801428;
  margin-top: 6cqw;
  line-height: 1;
}

.t14-ph {
  width: 22cqw;
  height: 22cqw;
  border-radius: 50%;
  padding: 0.9cqw;
  background: conic-gradient(#b8862b, #f7e08f, #b8862b, #f7e08f, #b8862b);
  box-shadow: 0 1cqw 3cqw rgba(60, 30, 0, 0.35);
  margin-bottom: 1.2cqw;
}
.t14-pi {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  overflow: hidden;
  background: #f6e6c0;
  display: flex;
  align-items: center;
  justify-content: center;
  font: 400 11cqw 'Great Vibes', cursive;
  color: #0b1740;
}
.t14-pi img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.t14-role {
  font: 700 2.4cqw 'Cinzel', serif;
  letter-spacing: 0.22em;
  color: #801428;
  padding-left: 0.22em;
  margin-top: 0.6cqw;
  text-transform: uppercase;
}
.t14-nm-slot {
  width: 100%;
  min-height: clamp(36px, 13cqw, 60px);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 0.3cqw;
}
.t14-nm {
  width: 100%;
  max-width: 100%;
  font-family: 'Great Vibes', cursive;
  font-weight: 700;
  font-size: calc(clamp(16px, 6.8cqw, 32px) * var(--nm-scale, 1));
  color: #0b1740;
  line-height: 1.12;
  white-space: normal;
  text-wrap: balance;
  overflow-wrap: break-word;
  word-break: normal;
  hyphens: none;
  text-align: center;
  text-shadow: 0 0 1.2cqw rgba(255, 248, 236, 0.95);
}
.t14-lb {
  font: 700 clamp(9.5px, 2.4cqw, 12px) 'Cinzel', serif;
  letter-spacing: 0.18em;
  color: #4a3006;
  margin-top: 0.8cqw;
  text-transform: lowercase;
}
.t14-fa {
  font-weight: 700;
  font-size: clamp(12px, 3.6cqw, 16.5px);
  color: #1a1004;
  line-height: 1.2;
  margin-top: 0.3cqw;
  max-width: 100%;
  text-wrap: balance;
  overflow-wrap: break-word;
  text-shadow: 0 0 1.2cqw rgba(255, 248, 236, 0.95);
}
.t14-ad {
  font-weight: 700;
  font-size: clamp(10.5px, 2.8cqw, 14px);
  color: #38240f;
  line-height: 1.22;
  margin-top: 0.6cqw;
  max-width: 100%;
  white-space: normal;
  text-wrap: balance;
  overflow-wrap: break-word;
  word-break: break-word;
  text-shadow: 0 0 1.2cqw rgba(255, 248, 236, 0.95);
}

/* Footer Tagline on Screen 1 */
.t14-p1-footer {
  margin-top: 0.6cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.t14-ornament-icon {
  font-size: 3.4cqw;
  color: #801428;
  margin-bottom: 0.3cqw;
}
.t14-tagline {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 3.4cqw;
  font-style: italic;
  font-weight: 600;
  color: #4a3006;
  line-height: 1.35;
  margin: 0;
  text-shadow: 0 0 1.2cqw rgba(255, 248, 236, 0.95);
}
.t14-scroll-cue {
  font-family: 'Cinzel', serif;
  font-size: 2.2cqw;
  font-weight: 700;
  letter-spacing: 0.24em;
  color: #801428;
  margin-top: 1.2cqw;
  animation: t14Float 2s ease-in-out infinite;
}
@keyframes t14Float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(3px); }
}

/* ==========================================================================
   FRAMED SCREENS: 2, 3, 4, 5 (template-14-border.svg)
   ========================================================================== */
.t14-page-framed {
  background: radial-gradient(120% 90% at 50% 45%, #fffaf2 0%, #faebd0 60%, #efd6a1 100%);
  box-shadow: inset 0 0 9cqw rgba(104, 10, 24, 0.12);
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  justify-content: safe space-evenly;
  align-items: center;
  padding-top: calc(18px + 2.5cqw);
  padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px));
  padding-left: 17.2cqw;
  padding-right: 17.2cqw;
  text-align: center;
  overflow: hidden;
}
#events-section.t14-page-framed {
  height: auto;
  min-height: 100dvh;
}

/* Mirrored side pillar borders */
.t14-page-framed i {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 16.1cqw;
  background: var(--t14-border) 0 0/100% 100% no-repeat;
  pointer-events: none;
  z-index: 2;
}
.t14-page-framed .t14-border-l,
.t14-page-framed i:nth-of-type(1) {
  left: 0 !important;
  right: auto !important;
}
.t14-page-framed .t14-border-r,
.t14-page-framed i:nth-of-type(2) {
  right: 0 !important;
  left: auto !important;
  transform: scaleX(-1);
}

.t14-framed-content {
  position: relative;
  z-index: 3;
  width: 100%;
  height: 100%;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  justify-content: safe space-evenly;
  gap: clamp(10px, 1.8cqh, 16px);
  align-items: center;
}
.t14-framed-content::-webkit-scrollbar { display: none; }

.t14-sec-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}
.t14-sec-kicker {
  font-family: 'Cinzel', serif;
  font-size: clamp(10px, 2.5cqw, 12.5px);
  font-weight: 700;
  letter-spacing: 0.22em;
  color: #841225;
  text-transform: uppercase;
}
.t14-sec-title {
  font-family: 'Cinzel', serif;
  font-size: clamp(17px, 4.4cqw, 22px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #2b070e;
  margin-top: 0.6cqw;
  text-transform: uppercase;
}
.t14-sec-orn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.5cqw;
  width: 44%;
  margin: 1cqw auto 0.6cqw;
  color: #b88524;
  font-size: 2.8cqw;
}
.t14-sec-orn span {
  flex: 1;
  height: 0.25cqw;
  background: linear-gradient(90deg, transparent, #c79632, transparent);
}
.t14-sec-subtitle {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: clamp(13px, 3.3cqw, 16px);
  font-style: italic;
  font-weight: 600;
  color: #5b380b;
  margin-top: 0.4cqw;
  line-height: 1.35;
}

/* ==========================================================================
   SCREEN 2: AUSPICIOUS WEDDING MUHURAT (Scratch & Reveal + Countdown)
   ========================================================================== */
.t14-scratch-card {
  position: relative;
  width: 100%;
  max-width: 66cqw;
  margin: 0.6cqw auto 0.2cqw;
  border-radius: 3cqw;
  padding: 0.7cqw;
  background: conic-gradient(from 180deg, #a67818, #ffe59c, #cf9d2d, #fff5cb, #9d6f14, #ffd85a, #a67818);
  box-shadow: 0 1.4cqw 3.4cqw rgba(78, 12, 24, 0.25);
}
.t14-scratch-box {
  position: relative;
  border-radius: 2.3cqw;
  background: radial-gradient(circle at 50% 35%, #ffffff 0%, #fcf4e1 100%);
  border: 0.25cqw solid rgba(132, 18, 37, 0.22);
  overflow: hidden;
  min-height: 20cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2.6cqw 2.4cqw;
}
.t14-scratch-underlay {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.t14-muhurat-shloka {
  font-family: 'Cinzel', serif;
  font-size: clamp(10px, 2.3cqw, 12px);
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #841225;
  margin-bottom: 0.5cqw;
}
.t14-muhurat-date {
  font-family: 'Cinzel', serif;
  font-size: clamp(16px, 4.2cqw, 21px);
  font-weight: 700;
  color: #2b070e;
  letter-spacing: 0.06em;
  line-height: 1.24;
}
.t14-muhurat-time {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: clamp(13px, 3.4cqw, 16px);
  font-weight: 700;
  color: #7b1426;
  margin-top: 0.6cqw;
}
.t14-muhurat-badge {
  display: inline-block;
  margin-top: 1cqw;
  padding: 0.4cqw 2.4cqw;
  border-radius: 99px;
  background: linear-gradient(180deg, #fff5dc 0%, #fae4b2 100%);
  border: 0.22cqw solid #d4a63f;
  font-family: 'Cinzel', serif;
  font-size: clamp(9.5px, 2cqw, 11px);
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #6d4107;
}

.t14-scratch-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
  cursor: grab;
  touch-action: none;
  transition: opacity 0.6s ease;
}
.t14-scratch-canvas.revealed {
  opacity: 0;
  pointer-events: none;
}

/* 4-Box Countdown Timer (Rich Burgundy & Double Gold Hairline) */
.t14-countdown-wrap {
  display: flex;
  gap: 2cqw;
  justify-content: center;
  align-items: center;
  margin: 0.4cqw auto;
  width: 100%;
  max-width: 66cqw;
}
.t14-cd-box {
  flex: 1;
  background: linear-gradient(180deg, #8a1428 0%, #4b0714 100%);
  border: 0.28cqw solid #deb349;
  border-radius: 2.4cqw;
  padding: 1.8cqw 0.8cqw;
  box-shadow:
    inset 0 0 0 0.52cqw rgba(94, 10, 24, 0.88),
    inset 0 0 0 0.72cqw rgba(242, 208, 122, 0.5),
    0 1.2cqw 2.6cqw rgba(72, 10, 22, 0.28);
  display: flex;
  flex-direction: column;
  align-items: center;
}
.t14-cd-num {
  font-family: 'Cinzel', serif;
  font-size: clamp(19px, 5.2cqw, 26px);
  font-weight: 700;
  color: #ffe8a6;
  line-height: 1.05;
  text-shadow: 0 0.25cqw 0.5cqw rgba(20, 2, 5, 0.7);
}
.t14-cd-lbl {
  font-family: 'Cinzel', serif;
  font-size: clamp(9.5px, 1.9cqw, 11px);
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #f3d284;
  margin-top: 0.5cqw;
  text-transform: uppercase;
}

/* Calendar Button */
.t14-btn-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1.8cqw;
  padding: 2.2cqw 5.5cqw;
  border-radius: 999px;
  background: linear-gradient(180deg, #91152a 0%, #4e0714 100%);
  border: 0.3cqw solid #deb349;
  box-shadow:
    inset 0 0 0 0.55cqw rgba(108, 13, 29, 0.9),
    inset 0 0 0 0.76cqw rgba(242, 208, 122, 0.55),
    0 1.2cqw 2.8cqw rgba(78, 10, 22, 0.35);
  font-family: 'Cinzel', serif;
  font-size: clamp(11px, 2.7cqw, 13.5px);
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #fff2c8;
  text-decoration: none;
  cursor: pointer;
  transition: transform 0.2s ease, filter 0.2s ease;
}
.t14-btn-action:active {
  transform: scale(0.96);
  filter: brightness(0.92);
}

/* ==========================================================================
   SCREEN 3: WEDDING PROGRAMME (Ceremonies with Images)
   ========================================================================== */
.t14-events-list {
  display: flex;
  flex-direction: column;
  gap: 2cqw;
  width: 100%;
  max-width: 100%;
  margin: 0.6cqw auto;
}
.t14-event-card {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, rgba(255, 253, 249, 0.98) 0%, rgba(252, 240, 214, 0.96) 100%);
  border: 0.28cqw solid #d9b048;
  border-left: 0.9cqw solid #861226;
  border-radius: 2.6cqw;
  padding: 1.6cqw 1.8cqw;
  box-shadow:
    inset 0 0 0 0.25cqw rgba(255, 255, 255, 0.65),
    0 1.2cqw 2.8cqw rgba(85, 20, 18, 0.14);
  gap: 2.2cqw;
  text-align: left;
}
.t14-ev-thumb {
  width: 14.8cqw;
  height: 14.8cqw;
  border-radius: 50%;
  padding: 0.55cqw;
  background: conic-gradient(#a67818, #ffe79e, #d4af37, #fff2bf, #a67818);
  box-shadow: 0 0.7cqw 1.6cqw rgba(80, 35, 10, 0.22);
  flex-shrink: 0;
  overflow: hidden;
}
.t14-ev-thumb img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}
.t14-ev-info {
  flex: 1;
  min-width: 0;
}
.t14-ev-ribbon {
  display: inline-block;
  padding: 0.35cqw 1.4cqw;
  border-radius: 99px;
  background: rgba(134, 18, 38, 0.08);
  border: 0.15cqw solid rgba(134, 18, 38, 0.2);
  font-family: 'Cinzel', serif;
  font-size: clamp(9.5px, 2cqw, 11.5px);
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.25;
  color: #841225;
  text-transform: uppercase;
  white-space: normal;
  overflow-wrap: break-word;
}
.t14-ev-name {
  font-family: 'Cinzel', serif;
  font-size: clamp(12.5px, 2.9cqw, 15px);
  font-weight: 700;
  color: #2b070e;
  margin-top: 0.5cqw;
  white-space: normal;
  line-height: 1.25;
  word-break: break-word;
}
.t14-ev-venue {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: clamp(11.5px, 2.8cqw, 14px);
  font-weight: 600;
  color: #5b380b;
  margin-top: 0.3cqw;
  line-height: 1.25;
  white-space: normal;
  overflow-wrap: break-word;
}
.t14-ev-badge {
  font-family: 'Cinzel', serif;
  font-size: clamp(9.5px, 2cqw, 11px);
  font-weight: 700;
  color: #fff2c4;
  letter-spacing: 0.12em;
  padding: 0.8cqw 1.6cqw;
  border: 0.2cqw solid #deb349;
  border-radius: 999px;
  background: linear-gradient(180deg, #8d1428 0%, #520916 100%);
  box-shadow: 0 0.5cqw 1.2cqw rgba(82, 9, 22, 0.24);
  flex-shrink: 0;
  cursor: pointer;
}

/* ==========================================================================
   SCREEN 4: BANQUET & VENUE (With Image)
   ========================================================================== */
.t14-venue-card {
  width: 100%;
  max-width: 62cqw;
  background: linear-gradient(180deg, #fffdf8 0%, #faecd0 100%);
  border: 0.3cqw solid #d4af37;
  border-radius: 2.5cqw;
  padding: 1.5cqw;
  box-shadow: 0 1.2cqw 3cqw rgba(70, 30, 10, 0.2);
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0.8cqw auto 0.4cqw;
}
.t14-venue-hero {
  width: 100%;
  height: 28cqw;
  border-radius: 1.8cqw;
  overflow: hidden;
  position: relative;
  box-shadow: inset 0 0 2cqw rgba(0, 0, 0, 0.3);
  border: 0.2cqw solid #e0b44a;
}
.t14-venue-hero img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.t14-venue-name {
  font-family: 'Cinzel', serif;
  font-size: 4cqw;
  font-weight: 700;
  color: #1a0b02;
  margin-top: 1.2cqw;
  letter-spacing: 0.12em;
}
.t14-venue-addr {
  font-family: 'Cormorant Garamond', serif;
  font-size: 3.3cqw;
  font-weight: 600;
  color: #553508;
  margin-top: 0.6cqw;
  line-height: 1.3;
}

/* ==========================================================================
   SCREEN 5: CLOSING BLESSINGS & ROYAL RSVP SUITE
   ========================================================================== */
.t14-guest-card {
  width: 100%;
  max-width: 62cqw;
  background: linear-gradient(180deg, #fffdfa 0%, #f7ecd6 100%);
  border: 0.3cqw solid #d4af37;
  border-radius: 2.5cqw;
  padding: 2.4cqw 2cqw;
  box-shadow: 0 1.2cqw 3cqw rgba(70, 30, 10, 0.2);
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0.8cqw auto 0.4cqw;
}
.t14-guest-kicker {
  font-family: 'Cinzel', serif;
  font-size: 2.4cqw;
  font-weight: 700;
  letter-spacing: 0.24em;
  color: #801428;
  text-transform: uppercase;
}
.t14-guest-name {
  font-family: 'Cinzel', serif;
  font-size: 5.2cqw;
  font-weight: 700;
  color: #1a0b02;
  margin-top: 0.6cqw;
}
.t14-guest-badge {
  font-family: 'Cormorant Garamond', serif;
  font-size: 3.4cqw;
  font-style: italic;
  font-weight: 600;
  color: #553508;
  margin-top: 0.6cqw;
}

.t14-closing-text {
  margin: 1.2cqw 0 0.8cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4cqw;
}
.t14-closing-line1 {
  font-family: 'Cormorant Garamond', Georgia, serif;
  font-size: 3.8cqw;
  font-style: italic;
  font-weight: 600;
  color: #4a3006;
}
.t14-closing-line2 {
  font-family: 'Cinzel', serif;
  font-size: 4cqw;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #801428;
}

.t14-btn-rsvp {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1.5cqw;
  width: 100%;
  max-width: 58cqw;
  padding: 2cqw 4cqw;
  border-radius: 99px;
  background: linear-gradient(180deg, #8c1729 0%, #540816 100%);
  border: 0.3cqw solid #e5b95a;
  box-shadow: 0 1cqw 2.5cqw rgba(84, 8, 22, 0.4), inset 0 0.2cqw 0.5cqw rgba(255, 230, 160, 0.4);
  font-family: 'Cinzel', serif;
  font-size: 3cqw;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: #fff6d9;
  cursor: pointer;
  margin-top: 1cqw;
  transition: transform 0.2s ease, filter 0.2s ease;
}
.t14-btn-rsvp:active {
  transform: scale(0.96);
  filter: brightness(0.92);
}

.t14-btn-replay {
  background: none;
  border: 0.2cqw solid #c9a44b;
  border-radius: 99px;
  padding: 1cqw 3cqw;
  font-family: 'Cinzel', serif;
  font-size: 2.2cqw;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #6d4107;
  cursor: pointer;
  margin-top: 1.2cqw;
  transition: transform 0.2s ease;
}
.t14-btn-replay:active {
  transform: scale(0.95);
}
${PRIME_FOOTER_CSS}
</style>

<div id="t14-stage">
  <!-- Screen 0: 3D Palace Grand Door Intro -->
  <div class="t14-intro" id="t14-intro" role="button" tabindex="0" aria-label="Open invitation" data-open>
    <div class="t14-frame-wrap" id="t14-frame">
      ${LAMPS.map(([cx, cy, s], i) => `
        <div class="t14-glow" id="t14-glow-${i}" style="left: ${pctW(cx - s/2)}; top: ${pctH(cy - s/2)}; width: ${pctW(s)}; height: ${pctH(s)};"></div>
      `).join('')}
    </div>
    <div class="t14-leaf t14-leaf-l" id="t14-leaf-l"></div>
    <div class="t14-leaf t14-leaf-r" id="t14-leaf-r"></div>
    
    <div id="t14-intro-text-box">
      <svg class="t14-glass-crest" viewBox="0 0 180 34" aria-hidden="true">
        <defs>
          <linearGradient id="t14CrestG" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#c9932b" stop-opacity="0"/>
            <stop offset="28%" stop-color="#f6db88"/>
            <stop offset="50%" stop-color="#fff4c4"/>
            <stop offset="72%" stop-color="#f6db88"/>
            <stop offset="100%" stop-color="#c9932b" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="M12 27 C34 27, 50 18, 68 18 C78 18, 84 22, 90 12 C96 22, 102 18, 112 18 C130 18, 146 27, 168 27" fill="none" stroke="url(#t14CrestG)" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M90 4 L95 12 L90 20 L85 12 Z" fill="#f7de8e"/>
        <circle cx="70" cy="14" r="2.1" fill="#f3cf72"/>
        <circle cx="110" cy="14" r="2.1" fill="#f3cf72"/>
      </svg>
      <div class="t14-tin" id="t14-tin">
        <div class="t14-ln t14-kicker-row"><span class="t14-sm">A CELEBRATION OF LOVE</span></div>
        <div class="t14-ln t14-wl">WELCOME</div>
        <div class="t14-glass-div" aria-hidden="true">❖</div>
        <div class="t14-cover-couple">
          <div class="t14-ln t14-gr" ${getCoupleNameAttrs(groomName)}>${esc(groomName)}</div>
          <div class="t14-ln t14-gr t14-gr-sub" ${getCoupleNameAttrs(brideName)}>&amp; ${esc(brideName)}</div>
        </div>
        <div class="t14-glass-div" aria-hidden="true">❖</div>
        <div class="t14-ln t14-sm">CORDIALLY INVITED</div>
        <div class="t14-glass-div" aria-hidden="true">❖</div>
        <div class="t14-ln t14-gu">${esc(guestDisplayName)}</div>
        <div class="t14-ln t14-subline">A Special Invitation for You</div>
        ${!isFamily ? `<div class="t14-ln t14-pe">${esc(partyBadge)}</div>` : ''}
        <button class="t14-ln t14-op" id="t14-hit-open" type="button"><span class="t14-op-gem" aria-hidden="true">❖</span><span>OPEN</span><span class="t14-op-gem" aria-hidden="true">❖</span></button>
      </div>
    </div>

    <button class="t14-skip-intro" id="t14-skip-btn" type="button">SKIP INTRO</button>
    <div id="t14-carpet-tap" aria-hidden="true">✦ Tap to open the invitation ✦</div>
  </div>

  <!-- Realtime Canvas Fireworks -->
  <canvas id="t14-fireworks"></canvas>

  <!-- Screens Container -->
  <div class="t14-pages" id="t14-pages">
    <!-- Screen 1 (2nd Image): Royal Couple & Lineage -->
    <section class="t14-page t14-page-couple" id="t14-screen-1">
      <div class="t14-bg" id="t14-bg"></div>
      <div class="t14-board" id="t14-board"></div>
      <div class="t14-cb" id="t14-cb">
        <div class="t14-hd t14-it">
          <div class="t14-shloka">॥ শ্রী শ্রী প্রজাপতয়ে নমঃ ॥</div>
          <div class="t14-eyebrow">Two Hearts · One Destiny</div>
          <div class="t14-kicker">Together with their Families</div>
          <div class="t14-hero-title">The Journey of Love &amp; Togetherness</div>
          <i class="t14-gold-line"></i>
        </div>

        <div class="t14-row t14-it">
          ${isGroomFirst ? `
          <!-- Left: Groom -->
          <div class="t14-col">
            <div class="t14-ph">
              <div class="t14-pi">
                ${groomPhoto ? `<img src="${groomPhoto}" alt="${esc(groomName)}" loading="lazy" decoding="async" onerror="this.remove();">` : (groomName.charAt(0) || '♥')}
              </div>
            </div>
            <div class="t14-role">GROOM</div>
            <div class="t14-nm-slot"><div class="t14-nm" ${getCoupleNameAttrs(groomName)}>${esc(groomName)}</div></div>
            ${groomParents ? `
              <div class="t14-lb">s/o</div>
              <div class="t14-fa">${esc(groomParents)}</div>
            ` : ''}
            ${groomAddr ? `<div class="t14-ad">${formatAddress(groomAddr)}</div>` : ''}
          </div>

          <div class="t14-amp">&amp;</div>

          <!-- Right: Bride -->
          <div class="t14-col">
            <div class="t14-ph">
              <div class="t14-pi">
                ${bridePhoto ? `<img src="${bridePhoto}" alt="${esc(brideName)}" loading="lazy" decoding="async" onerror="this.remove();">` : (brideName.charAt(0) || '♥')}
              </div>
            </div>
            <div class="t14-role">BRIDE</div>
            <div class="t14-nm-slot"><div class="t14-nm" ${getCoupleNameAttrs(brideName)}>${esc(brideName)}</div></div>
            ${brideParents ? `
              <div class="t14-lb">d/o</div>
              <div class="t14-fa">${esc(brideParents)}</div>
            ` : ''}
            ${brideAddr ? `<div class="t14-ad">${formatAddress(brideAddr)}</div>` : ''}
          </div>
          ` : `
          <!-- Left: Bride -->
          <div class="t14-col">
            <div class="t14-ph">
              <div class="t14-pi">
                ${bridePhoto ? `<img src="${bridePhoto}" alt="${esc(brideName)}" loading="lazy" decoding="async" onerror="this.remove();">` : (brideName.charAt(0) || '♥')}
              </div>
            </div>
            <div class="t14-role">BRIDE</div>
            <div class="t14-nm-slot"><div class="t14-nm" ${getCoupleNameAttrs(brideName)}>${esc(brideName)}</div></div>
            ${brideParents ? `
              <div class="t14-lb">d/o</div>
              <div class="t14-fa">${esc(brideParents)}</div>
            ` : ''}
            ${brideAddr ? `<div class="t14-ad">${formatAddress(brideAddr)}</div>` : ''}
          </div>

          <div class="t14-amp">&amp;</div>

          <!-- Right: Groom -->
          <div class="t14-col">
            <div class="t14-ph">
              <div class="t14-pi">
                ${groomPhoto ? `<img src="${groomPhoto}" alt="${esc(groomName)}" loading="lazy" decoding="async" onerror="this.remove();">` : (groomName.charAt(0) || '♥')}
              </div>
            </div>
            <div class="t14-role">GROOM</div>
            <div class="t14-nm-slot"><div class="t14-nm" ${getCoupleNameAttrs(groomName)}>${esc(groomName)}</div></div>
            ${groomParents ? `
              <div class="t14-lb">s/o</div>
              <div class="t14-fa">${esc(groomParents)}</div>
            ` : ''}
            ${groomAddr ? `<div class="t14-ad">${formatAddress(groomAddr)}</div>` : ''}
          </div>
          `}
        </div>

        <div class="t14-p1-footer t14-it">
          <div class="t14-ornament-icon">❖</div>
          <p class="t14-tagline">Two hearts, two families,<br>one beautiful beginning.</p>
          <div class="t14-scroll-cue">✦ SCROLL FOR SACRED MUHURAT ✦</div>
        </div>
      </div>
    </section>

    <!-- Screen 2 (3rd Image): Auspicious Wedding Muhurat -->
    <section class="t14-page t14-page-framed" id="dates-section" data-screen="2">
      <i class="t14-border-l" aria-hidden="true"></i>
      <i class="t14-border-r" aria-hidden="true"></i>
      <div class="t14-framed-content">
        <div class="t14-sec-head">
          <div class="t14-sec-kicker">Auspicious Wedding Muhurat</div>
          <div class="t14-sec-title">The Sacred Wedding Date</div>
          <div class="t14-sec-orn" aria-hidden="true"><span></span><i>❖</i><span></span></div>
          <div class="t14-sec-subtitle">Scratch below to reveal our sacred wedding date, followed by live countdown &amp; calendar</div>
        </div>

        <!-- Scratch Card -->
        <div class="t14-scratch-card" id="t14-scratch-card">
          <div class="t14-scratch-box">
            <div class="t14-scratch-underlay">
              <div class="t14-muhurat-shloka">॥ শুভ বিবাহ লগ্ন ॥</div>
              <div class="t14-muhurat-date">${esc(weddingDateStr)}</div>
              <div class="t14-muhurat-time">Auspicious Lagna: ${esc(wedding.time || '07:30 PM')} Onwards</div>
              <div class="t14-muhurat-badge">✨ Scratch Completed!</div>
            </div>
            <canvas class="t14-scratch-canvas" id="t14-scratch-canvas"></canvas>
          </div>
        </div>

        <!-- 4-Box Countdown Timer -->
        <div class="t14-countdown-wrap" id="t14-countdown" data-date="${esc(wedding.date || '2026-11-28')}">
          <div class="t14-cd-box"><span class="t14-cd-num" id="t14-cd-days">00</span><span class="t14-cd-lbl">Days</span></div>
          <div class="t14-cd-box"><span class="t14-cd-num" id="t14-cd-hours">00</span><span class="t14-cd-lbl">Hours</span></div>
          <div class="t14-cd-box"><span class="t14-cd-num" id="t14-cd-mins">00</span><span class="t14-cd-lbl">Mins</span></div>
          <div class="t14-cd-box"><span class="t14-cd-num" id="t14-cd-secs">00</span><span class="t14-cd-lbl">Secs</span></div>
        </div>

        <!-- Save Date to Google Calendar -->
        <a class="t14-btn-action" href="${calLink}" target="_blank" rel="noopener noreferrer">
          <span>📅</span><span>SAVE DATE TO CALENDAR</span>
        </a>
      </div>
    </section>

    <!-- Screen 3 (4th Image): Wedding Programme -->
    <section class="t14-page t14-page-framed" id="events-section" data-screen="3">
      <i class="t14-border-l" aria-hidden="true"></i>
      <i class="t14-border-r" aria-hidden="true"></i>
      <div class="t14-framed-content">
        <div class="t14-sec-head">
          <div class="t14-sec-kicker">Auspicious Ceremonies</div>
          <div class="t14-sec-title">Wedding Programme</div>
          <div class="t14-sec-orn" aria-hidden="true"><span></span><i>❖</i><span></span></div>
          <div class="t14-sec-subtitle">Every ritual marked with timeless tradition &amp; joy</div>
        </div>

        <div class="t14-events-list">
          ${rawEvents.slice(0, 4).map(ev => `
            <div class="t14-event-card">
              <div class="t14-ev-thumb">
                <img src="${esc(getEventPhoto(ev))}" alt="${esc(ev.event_name || 'Ceremony')}" loading="lazy" decoding="async">
              </div>
              <div class="t14-ev-info">
                <div class="t14-ev-ribbon">${formatRibbonDate(ev.event_date, ev.event_time)}</div>
                <div class="t14-ev-name">${esc(ev.event_name || ev.name || 'Sacred Ritual')}</div>
                <div class="t14-ev-venue">📍 ${esc(ev.venue || venueName)}</div>
                ${clean(ev.note || ev.comment || ev.description || ev.event_comment) ? `<div class="t14-ev-note" style="font-size:12px;color:#5c3b08;margin-top:2px;">💬 ${esc(clean(ev.note || ev.comment || ev.description || ev.event_comment))}</div>` : ''}
              </div>
              <button type="button" class="t14-ev-badge" data-trigger-rsvp="true" aria-label="RSVP for ${esc(ev.event_name || 'Ceremony')}">RSVP →</button>
            </div>
          `).join('')}
        </div>

        <div class="t14-sec-subtitle">Your gracious presence completes our happiness</div>
      </div>
    </section>

    <!-- Screen 4 (5th Image): Banquet & Venue -->
    <section class="t14-page t14-page-framed" id="map-section" data-screen="4">
      <i class="t14-border-l" aria-hidden="true"></i>
      <i class="t14-border-r" aria-hidden="true"></i>
      <div class="t14-framed-content">
        <div>
          <div class="t14-sec-kicker">Celebration Details</div>
          <div class="t14-sec-title">Banquet &amp; Venue</div>
          <div class="t14-sec-subtitle">Join us where sacred vows turn into a lifetime of bliss</div>
        </div>

        <div class="t14-venue-card">
          <div class="t14-venue-hero">
            <img src="${banquetPhoto}" alt="${esc(venueName)}" loading="lazy" decoding="async">
          </div>
          <div class="t14-venue-name">${esc(venueName)}</div>
          <div class="t14-venue-addr">📍 ${esc(venueAddr)}</div>
        </div>

        <a class="t14-btn-action" href="${mapLink}" target="_blank" rel="noopener noreferrer">
          <span>📍</span><span>GET DIRECTIONS ON GOOGLE MAPS</span>
        </a>
      </div>
    </section>

    <!-- Screen 5: Closing Blessing & Royal RSVP Suite -->
    <section class="t14-page t14-page-framed" id="rsvp-section" data-screen="5">
      <i class="t14-border-l" aria-hidden="true"></i>
      <i class="t14-border-r" aria-hidden="true"></i>
      <div class="t14-framed-content">
        <div class="t14-guest-card">
          <div class="t14-guest-kicker">YOUR PRESENCE IS OUR PRESENT</div>
          <h2 style="font-family:'Cinzel',serif;font-size:3.8cqw;font-weight:700;color:#7B1828;margin:0.4cqw 0">Kindly RSVP</h2>
          <div style="font-family:'Cinzel',serif;font-size:clamp(10px,1.8cqw,12px);letter-spacing:0.18em;color:#801428;font-weight:700;margin-top:0.4cqw">${isFamily ? 'FAMILY INVITATION BOARD' : 'PERSONAL INVITATION BOARD'}</div>
          <div class="t14-guest-name">${esc(guestDisplayName)}</div>
          <div class="t14-guest-badge">Cordially inviting you ${isFamily ? 'and your family' : ''} (${esc(partyBadge)})</div>
        </div>

        <div class="royal-standalone-rsvp-row" style="margin:clamp(14px, 3cqw, 22px) auto clamp(12px, 2.4cqw, 18px);">
          <button type="button" class="royal-rsvp-launch-btn royal-venue-rsvp-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" aria-label="Respond to Invitation RSVP">
            <span class="royal-rsvp-icon" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8.5-5.4-8.5-11.2A4.8 4.8 0 0 1 12 7.1a4.8 4.8 0 0 1 8.5 2.7C20.5 15.6 12 21 12 21z"/></svg></span> Respond · RSVP
          </button>
        </div>

        <div class="t14-closing-text">
          <div class="t14-closing-line1">With love, affection, and best wishes,</div>
          <div class="t14-closing-line2">The ${esc(brideName)} &amp; ${esc(groomName)} Families</div>
        </div>

        <button class="t14-btn-replay" id="t14-replay-bottom-btn" type="button">
          ✨ REPLAY ENTRANCE &amp; LIGHTS
        </button>
        ${renderPrimeFooter({ compact: true, dockSafe: false, color: '#4a2a30' })}
      </div>
    </section>
  </div>
</div>
`;
}

/* ==========================================================================
   INITIALIZATION & INTERACTION CONTROLLER
   ========================================================================== */
export function initTemplate14(container) {
  if (!container) return () => {};
  const stage = container.querySelector('#t14-stage') || container;
  const intro = stage.querySelector('#t14-intro');
  const leafL = stage.querySelector('#t14-leaf-l');
  const leafR = stage.querySelector('#t14-leaf-r');
  const frame = stage.querySelector('#t14-frame');
  const board = stage.querySelector('#t14-board');
  const cb = stage.querySelector('#t14-cb');
  const bg = stage.querySelector('#t14-bg');
  const tx = stage.querySelector('#t14-intro-text-box');
  const carpetTap = stage.querySelector('#t14-carpet-tap');
  const openBtn = stage.querySelector('#t14-hit-open');
  const skipBtn = stage.querySelector('#t14-skip-btn');
  const fireworksCanvas = stage.querySelector('#t14-fireworks');
  const pagesEl = stage.querySelector('#t14-pages');
  const pCouple = stage.querySelector('#t14-screen-1');
  const bottomReplayBtn = stage.querySelector('#t14-replay-bottom-btn');
  const openRsvpBtn = stage.querySelector('#open-rsvp-modal-btn, #t14-open-rsvp-btn');
  const glows = Array.from(stage.querySelectorAll('.t14-glow') || []);

  /* 1. Geometry Setup (1024 x 1536 Artwork) */
  const W0 = 1024, H0 = 1536;
  const LEAF = [[512, 300], [445, 318], [430, 430], [390, 500], [330, 560], [262, 600], [248, 680], [248, 1335], [512, 1335]];
  const pc = ([x, y]) => `${(x / W0 * 100).toFixed(2)}% ${(y / H0 * 100).toFixed(2)}%`;
  const RL = LEAF.map(([x, y]) => [W0 - x, y]);

  if (leafL && leafL.style) leafL.style.clipPath = `polygon(${LEAF.map(pc).join(',')})`;
  if (leafR && leafR.style) leafR.style.clipPath = `polygon(${RL.map(pc).join(',')})`;

  const hole = [...LEAF, ...RL.slice().reverse()].map(([x, y]) => [512 + (x - 512) * 0.992, 820 + (y - 820) * 0.992]);
  if (frame && frame.style) {
    frame.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${hole.map(pc).join(',')}, ${pc(hole[0])}, 0 0)`;
  }

  /* 2. Web Audio Synthesis for Sparklers & Crackers */
  const isUserMutedNow = () => (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('guest_music_muted') === 'true')
    || (typeof window !== 'undefined' && typeof window.__isMusicMutedByUser === 'function' && window.__isMusicMutedByUser());

  let audioCtx = null;
  function playPalaceAudio() {
    if (isUserMutedNow()) return;
    try {
      const win = typeof window !== 'undefined' ? window : null;
      if (!win) return;
      const AudioContextClass = win.AudioContext || win.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      // Soft crackle burst
      const bufferSize = audioCtx.sampleRate * 2.2;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (Math.random() < 0.08 ? white * 0.45 : white * 0.04);
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 3200;
      filter.Q.value = 1.2;

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.01, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2.1);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      noise.start();

      // Golden chime
      const osc = audioCtx.createOscillator();
      const oscGain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime); // E5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.9); // A5
      oscGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      oscGain.gain.linearRampToValueAtTime(0.15, audioCtx.currentTime + 0.1);
      oscGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.8);
      osc.connect(oscGain);
      oscGain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 1.9);
    } catch (_) {}
  }

  /* 3. Realtime HTML5 Canvas Fireworks */
  let fxRunning = false;
  let fxAnimId = null;

  function runFireworks() {
    if (!fireworksCanvas || typeof fireworksCanvas.getContext !== 'function') return;
    const ctx = fireworksCanvas.getContext('2d');
    if (!ctx) return;

    const win = typeof window !== 'undefined' ? window : null;
    const d = Math.min((win && win.devicePixelRatio) || 1, 2);
    const w = stage.clientWidth || 400;
    const h = stage.clientHeight || 700;
    fireworksCanvas.width = Math.round(w * d);
    fireworksCanvas.height = Math.round(h * d);
    fireworksCanvas.style.display = 'block';

    const S = w * d / 100;
    const t0 = (win && win.performance && win.performance.now) ? win.performance.now() : Date.now();
    let P = [];
    let K = [];
    let F = [];
    let nx = 300;
    let last = t0;
    const C = ['#ffd36b', '#ff3b3b', '#ff7eb6', '#4aa8ff', '#ffffff', '#46e08a', '#ff9a2e'];
    const r = (a, b) => a + Math.random() * (b - a);
    const pk = () => C[(r(0, C.length) | 0)];
    const add = o => { if (P.length < 2200) P.push(o); };

    function burst(px, py) {
      F.push({ x: px, y: py, l: 1 });
      const m = (r(70, 120) | 0);
      const a = pk();
      const b = Math.random() < 0.4 ? pk() : a;
      const tw = Math.random() < 0.4;
      const sp = r(14, 28);
      for (let i = 0; i < m; i++) {
        const an = r(0, 6.283);
        const s = sp * Math.sqrt(Math.random() + 0.05);
        add({
          x: px, y: py,
          vx: Math.cos(an) * s,
          vy: Math.sin(an) * s,
          l: 1, dc: r(0.5, 0.9),
          c: i % 2 ? a : b,
          g: 14, tw, f: 0.985
        });
      }
    }

    fxRunning = true;
    function fr(now) {
      if (!fxRunning) return;
      const t = now - t0;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (ctx.clearRect) ctx.clearRect(0, 0, fireworksCanvas.width, fireworksCanvas.height);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      if (t < 8600) {
        [20, 35, 50, 65, 80].forEach(px => {
          for (let i = 0; i < 5; i++) {
            const an = -1.5708 + r(-0.85, 0.85);
            const s = r(14, 40);
            add({
              x: px + r(-0.5, 0.5), y: 132,
              vx: Math.cos(an) * s, vy: Math.sin(an) * s,
              l: 1, dc: r(1.6, 3),
              c: ['#ffd36b', '#ffffff', '#ff9a2e', '#ffe9a8'][(r(0, 4) | 0)],
              g: 45, f: 0.97, sp: 1
            });
          }
        });
      }

      if (t < 8000 && t >= nx) {
        K.push({ x: r(15, 85), y: 150, vx: r(-3, 3), vy: -r(75, 100) });
        nx += r(400, 900);
      }

      K = K.filter(k => {
        k.x += k.vx * dt;
        k.y += k.vy * dt;
        k.vy += 40 * dt;
        add({ x: k.x, y: k.y, vx: r(-2, 2), vy: r(2, 8), l: 0.7, dc: 2.5, c: '#ffcf7a', g: 0, f: 1, sp: 1 });
        if (ctx.beginPath) {
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(k.x * S, k.y * S, 0.5 * S, 0, 6.3);
          ctx.fill();
        }
        if (k.vy > -8) {
          burst(k.x, k.y);
          return false;
        }
        return true;
      });

      P = P.filter(p => {
        const q = Math.pow(p.f, dt * 60);
        p.vx *= q;
        p.vy = p.vy * q + p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.l -= p.dc * dt;
        if (p.l <= 0) return false;
        ctx.globalAlpha = p.l * (p.tw && Math.random() < 0.4 ? 0.3 : 1);
        ctx.strokeStyle = p.c;
        ctx.lineWidth = (p.sp ? 0.45 : 0.6) * S;
        if (ctx.beginPath && ctx.moveTo && ctx.lineTo && ctx.stroke) {
          ctx.beginPath();
          ctx.moveTo((p.x - p.vx * 0.035) * S, (p.y - p.vy * 0.035) * S);
          ctx.lineTo(p.x * S, p.y * S);
          ctx.stroke();
        }
        return true;
      });

      F = F.filter(f => {
        f.l -= dt * 5;
        if (f.l <= 0) return false;
        if (ctx.createRadialGradient && ctx.fillRect) {
          const g = ctx.createRadialGradient(f.x * S, f.y * S, 0, f.x * S, f.y * S, 7 * S);
          g.addColorStop(0, `rgba(255,240,200,${0.45 * f.l})`);
          g.addColorStop(1, 'rgba(255,200,120,0)');
          ctx.globalAlpha = 1;
          ctx.fillStyle = g;
          ctx.fillRect((f.x - 7) * S, (f.y - 7) * S, 14 * S, 14 * S);
        }
        return true;
      });

      if (t > 9800 || (typeof document !== 'undefined' && document.hidden)) {
        fxRunning = false;
        fireworksCanvas.style.display = 'none';
        fxAnimId = null;
        return;
      }
      if (typeof requestAnimationFrame === 'function') {
        fxAnimId = requestAnimationFrame(fr);
      }
    }

    if (typeof requestAnimationFrame === 'function' && !(typeof document !== 'undefined' && document.hidden)) {
      fxAnimId = requestAnimationFrame(fr);
    }
  }

  function stopFireworks() {
    fxRunning = false;
    if (fxAnimId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(fxAnimId);
      fxAnimId = null;
    }
    if (fireworksCanvas) fireworksCanvas.style.display = 'none';
  }

  /* 4. Timeline Orchestration */
  let timers = [];
  let busy = false;
  let isDone = false;
  const T = (ms, fn) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  function startSequence() {
    if (busy || isDone) return;
    busy = true;
    if (intro && intro.style) intro.style.pointerEvents = 'none';

    const win = typeof window !== 'undefined' ? window : null;
    if (win) {
      if (!isUserMutedNow() && typeof win.__startWeddingMusic === 'function') {
        try { win.__startWeddingMusic(false); } catch {}
      }
      if (typeof win.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
        try {
          win.dispatchEvent(new CustomEvent('invitation-unveiled'));
        } catch {}
      }
    }

    if (carpetTap) {
      carpetTap.classList.add('h');
      carpetTap.style.pointerEvents = 'none';
    }
    if (openBtn && openBtn.style) openBtn.style.pointerEvents = 'none';
    if (skipBtn && skipBtn.style) {
      skipBtn.style.pointerEvents = 'none';
      skipBtn.style.opacity = '0';
    }

    // 1. Lanterns light up sequentially
    glows.forEach((g, i) => T(i * 420, () => g.classList.add('on')));

    // 2. Door leaves swing open & fireworks begin at 3200ms
    T(3200, () => {
      if (leafL) leafL.classList.add('o');
      if (leafR) leafR.classList.add('o');
      if (tx) tx.classList.add('h');
      if (bg) bg.classList.add('d');
      runFireworks();
      playPalaceAudio();
    });

    // 3. Frame fades out at 4600ms
    T(4600, () => {
      if (frame) frame.classList.add('f');
    });

    // 4. Door leaves fully vanish at 8400ms
    T(8400, () => {
      if (leafL) leafL.classList.add('x');
      if (leafR) leafR.classList.add('x');
    });

    // 5. Board and couple info show up with transition at 9000ms
    T(9000, () => {
      if (board) board.classList.add('on');
      if (cb) cb.classList.add('on');
    });

    // 6. Intro removed from flow at 10800ms, enable smooth vertical scrolling
    T(10800, () => {
      isDone = true;
      busy = false;
      if (intro) intro.style.display = 'none';
      if (pagesEl) pagesEl.classList.add('u');
      if (pCouple && typeof pCouple.scrollIntoView === 'function') {
        pCouple.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      const win = typeof window !== 'undefined' ? window : null;
      const doc = typeof document !== 'undefined' ? document : null;
      if (doc && doc.body) doc.body.classList.add('invitation-unveiled');
      if (win) {
        win._invitationUnveiled = true;
        if (typeof win.__updateRoyalDockVisibility === 'function') {
          win.__updateRoyalDockVisibility();
        }
        if (typeof win.dispatchEvent === 'function') {
          win.dispatchEvent(new CustomEvent('invitation-unveiled'));
        }
      }
    });
  }

  function skipIntro() {
    timers.forEach(clearTimeout);
    timers = [];
    stopFireworks();
    isDone = true;
    busy = false;

    glows.forEach(g => g.classList.add('on'));
    if (leafL) { leafL.classList.add('o', 'x'); }
    if (leafR) { leafR.classList.add('o', 'x'); }
    if (frame) frame.classList.add('f');
    if (tx) tx.classList.add('h');
    if (carpetTap) carpetTap.classList.add('h');
    if (board) board.classList.add('on');
    if (cb) cb.classList.add('on');
    if (bg) bg.classList.add('d');

    if (intro) intro.style.display = 'none';
    if (pagesEl) pagesEl.classList.add('u');
    if (pCouple && typeof pCouple.scrollIntoView === 'function') {
      pCouple.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    const win = typeof window !== 'undefined' ? window : null;
    const doc = typeof document !== 'undefined' ? document : null;
    if (doc && doc.body) doc.body.classList.add('invitation-unveiled');
    if (win) {
      win._invitationUnveiled = true;
      if (!isUserMutedNow() && typeof win.__startWeddingMusic === 'function') {
        try { win.__startWeddingMusic(false); } catch {}
      }
      if (typeof win.__updateRoyalDockVisibility === 'function') {
        win.__updateRoyalDockVisibility();
      }
      if (typeof win.dispatchEvent === 'function') {
        win.dispatchEvent(new CustomEvent('invitation-unveiled'));
      }
    }
  }

  function replayAll() {
    timers.forEach(clearTimeout);
    timers = [];
    stopFireworks();
    busy = false;
    isDone = false;

    if (pagesEl) {
      pagesEl.classList.remove('u');
      pagesEl.scrollTop = 0;
    }
    glows.forEach(g => g.classList.remove('on'));
    if (leafL) { leafL.classList.remove('o', 'x'); }
    if (leafR) { leafR.classList.remove('o', 'x'); }
    if (frame) frame.classList.remove('f');
    if (tx) tx.classList.remove('h');
    if (board) board.classList.remove('on');
    if (cb) cb.classList.remove('on');
    if (bg) bg.classList.remove('d');

    if (carpetTap) {
      carpetTap.classList.remove('h');
      carpetTap.style.pointerEvents = 'auto';
    }
    if (openBtn && openBtn.style) openBtn.style.pointerEvents = 'auto';
    if (skipBtn && skipBtn.style) {
      skipBtn.style.pointerEvents = 'auto';
      skipBtn.style.opacity = '';
    }

    if (intro) {
      intro.style.display = 'block';
      intro.style.pointerEvents = 'auto';
      intro.classList.add('ready');
    }
    const win = typeof window !== 'undefined' ? window : null;
    const doc = typeof document !== 'undefined' ? document : null;
    if (doc && doc.body) doc.body.classList.remove('invitation-unveiled');
    if (win) {
      win._invitationUnveiled = false;
      if (typeof win.__updateRoyalDockVisibility === 'function') {
        win.__updateRoyalDockVisibility();
      }
    }
  }

  const onIntroClick = e => {
    if (e?.target?.closest?.('#t14-skip-btn, .t14-skip-intro')) return;
    startSequence();
  };
  const onIntroKeydown = e => {
    if (e && (e.key === 'Enter' || e.key === ' ')) {
      if (e.target?.closest?.('#t14-skip-btn, .t14-skip-intro')) return;
      e.preventDefault?.();
      startSequence();
    }
  };
  if (intro) {
    intro.addEventListener('click', onIntroClick);
    intro.addEventListener('touchend', onIntroClick, { passive: true });
    intro.addEventListener('keydown', onIntroKeydown);
  }
  if (carpetTap) carpetTap.addEventListener('click', e => { e?.stopPropagation?.(); startSequence(); });
  if (openBtn) openBtn.addEventListener('click', e => { e?.stopPropagation?.(); startSequence(); });
  if (skipBtn) skipBtn.addEventListener('click', e => { e?.stopPropagation?.(); skipIntro(); });
  if (bottomReplayBtn) bottomReplayBtn.addEventListener('click', replayAll);

  // Ready intro reveal
  if (intro) {
    intro.classList.add('ready');
  }

  /* 5. Gold Scratch Card Canvas Controller */
  const scratchCanvas = stage.querySelector('#t14-scratch-canvas');
  const scratchCtrl14 = createSmoothScratchSurface(scratchCanvas, {
    threshold: 0.64,
    revealClass: 'revealed',
    hideOnReveal: false,
    paintFoil: (sctx, w, h) => {
      if (sctx.createLinearGradient && sctx.fillRect) {
        const grad = sctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#caa23f');
        grad.addColorStop(0.3, '#f5e49c');
        grad.addColorStop(0.55, '#c59a35');
        grad.addColorStop(0.85, '#faeab0');
        grad.addColorStop(1, '#a67c1e');
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, w, h);

        if (sctx.fillText) {
          sctx.fillStyle = '#4a2c04';
          sctx.font = 'bold 14px "Cinzel", serif';
          sctx.textAlign = 'center';
          sctx.textBaseline = 'middle';
          sctx.fillText('✦ SCRATCH TO REVEAL DATE ✦', w / 2, h / 2);
        }
      }
    }
  });

  /* 6. Live Countdown Timer */
  const cdWrap = stage.querySelector('#t14-countdown');
  const dEl = stage.querySelector('#t14-cd-days');
  const hEl = stage.querySelector('#t14-cd-hours');
  const mEl = stage.querySelector('#t14-cd-mins');
  const sEl = stage.querySelector('#t14-cd-secs');

  let cdInterval = null;
  if (cdWrap && dEl && hEl && mEl && sEl) {
    const rawDate = cdWrap.getAttribute('data-date') || '2026-11-28';
    const parsedTarget = new Date(`${rawDate}T19:00:00`);
    const fallbackTarget = new Date(String(rawDate).replace(/-/g, '/'));
    const target = !isNaN(parsedTarget.getTime()) ? parsedTarget.getTime() : (!isNaN(fallbackTarget.getTime()) ? fallbackTarget.getTime() : Date.now());

    function updateCd() {
      const now = Date.now();
      const diff = Math.max(0, target - now);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      dEl.textContent = String(days).padStart(2, '0');
      hEl.textContent = String(hours).padStart(2, '0');
      mEl.textContent = String(mins).padStart(2, '0');
      sEl.textContent = String(secs).padStart(2, '0');
    }
    updateCd();
    cdInterval = setInterval(updateCd, 1000);
  }

  /* 7. Open Royal RSVP Trigger (standalone button + ceremony RSVP pills) */
  function triggerRoyalRsvp(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (typeof window !== 'undefined' && typeof window.__openRoyalRsvpModal === 'function') {
      window.__openRoyalRsvpModal();
      return;
    }
    if (typeof document !== 'undefined') {
      const dockBtn = document.getElementById('royalDockRsvp') || document.querySelector('.bottom-dock__btn[data-action="rsvp"]') || document.querySelector('[data-action="rsvp"]');
      if (dockBtn && typeof dockBtn.click === 'function') {
        dockBtn.click();
      } else {
        const modal = document.querySelector('.rsvp-modal') || document.querySelector('#rsvp-modal');
        if (modal && modal.classList) modal.classList.add('is-open');
      }
    }
  }
  if (stage && typeof stage.querySelectorAll === 'function') {
    const rsvpBtns = stage.querySelectorAll('[data-trigger-rsvp="true"]');
    if (rsvpBtns && typeof rsvpBtns.forEach === 'function') {
      rsvpBtns.forEach((btn) => {
        if (btn && typeof btn.addEventListener === 'function') {
          btn.addEventListener('click', triggerRoyalRsvp);
        }
      });
    }
  } else if (openRsvpBtn && typeof openRsvpBtn.addEventListener === 'function') {
    openRsvpBtn.addEventListener('click', triggerRoyalRsvp);
  }

  const stopCoupleFit = bindCoupleNameFit(stage, '.t14-nm', { maxLines: 2, minPx: 14 });
  const stopCoverCoupleFit = bindCoupleNameFit(stage, '.t14-gr', { maxLines: 2, minPx: 16 });

  /* Cleanup Callback */
  return function cleanup() {
    scratchCtrl14.destroy();
    stopCoupleFit();
    stopCoverCoupleFit();
    timers.forEach(clearTimeout);
    timers = [];
    stopFireworks();
    if (cdInterval) clearInterval(cdInterval);
    if (audioCtx && audioCtx.state !== 'closed') {
      try { audioCtx.close(); } catch { /* ignore */ }
    }
  };
}

export function mount(root, options = {}) {
  return initTemplate14(root, options);
}
