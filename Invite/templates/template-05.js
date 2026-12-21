/**
 * Template-05: Pari & Param Royal Emerald & Gold Wedding Invitation
 * Faithfully matches original Pari & Param design with exact front page layout,
 * 3D split-envelope opening animation, centered wax seal, jhumar movement & lighting,
 * scratch-to-reveal date with guaranteed countdown & calendar unblurring,
 * non-overlapping couple typography, and 100% full-screen mobile HD optimization under 200 KB.
 */
import { PRIME_FOOTER_CSS, renderPrimeFooter } from './promo-footer.js';
import { getCoupleNameAttrs, fitCoupleNames } from './couple-layout.js';
import { createSmoothScratchSurface } from '../utils/scratch-cracker.js';

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEventArtwork(eventName = '') {
  const n = String(eventName).toLowerCase();
  if (n.includes('haldi') || n.includes('gaye') || n.includes('holud') || n.includes('pithi')) {
    return 'assets/template-06-gaye-holud.webp';
  }
  if (n.includes('sangeet') || n.includes('dance') || n.includes('music') || n.includes('cocktail')) {
    return 'assets/template-06-sangeet.webp';
  }
  if (n.includes('milad') || n.includes('milaad')) {
    return 'assets/template-06-milad-sharif.webp';
  }
  if (n.includes('mehdi') || n.includes('mehndi') || n.includes('mehendi') || n.includes('henna')) {
    return 'assets/mehendi.webp';
  }
  if (n.includes('phere') || n.includes('nikah') || n.includes('shaadi') || n.includes('vow') || n.includes('wedding ceremony') || n.includes('ceremony')) {
    return 'assets/template-06-phere.webp';
  }
  if (n.includes('reception') || n.includes('boubhat') || n.includes('walima') || n.includes('party')) {
    return 'assets/template-06-reception.webp';
  }
  return 'assets/template-06-shubho-bibaho.webp';
}

function cleanField(val) {
  return val == null ? '' : String(val).trim();
}

function safeImg(val) {
  const s = cleanField(val).replace(/['"<>`;\r\n]/g, '');
  if (!s || /^javascript:/i.test(s)) return '';
  if (/^(https?:\/\/[^\s]+|data:image\/(?:png|jpeg|jpg|webp|gif|avif);|blob:|\.\/|\/|assets\/)/i.test(s)) return s;
  if (/^[a-z0-9_-]+\.(jpg|jpeg|png|webp|svg|avif)$/i.test(s)) return `assets/${s}`;
  return '';
}

function getStoredPhoto(key) {
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
      return safeImg(localStorage.getItem(key) || '');
    }
  } catch (_) {}
  return '';
}

export default function renderT05({ guest = {}, wedding = {}, events = [] } = {}) {
  const w = wedding || {};
  const orderRef = cleanField(w.order_reference) || cleanField(w.ref) || '';
  const isT05Match = !w.template_id || w.template_id === 'template-05' || w.template_id === '05';

  const brideName = w.bride_name || 'Pari';
  const groomName = w.groom_name || 'Param';
  const brideParents = cleanField(w.bride_parents || w.bride_father || '');
  const groomParents = cleanField(w.groom_parents || w.groom_father || '');
  const brideAddress = cleanField(w.bride_address || w.bride_city || '');
  const groomAddress = cleanField(w.groom_address || w.groom_city || '');
  const formatCoupleAddr = addr => (addr ? (/^address\s*:/i.test(addr) ? addr : `Address: ${addr}`) : '');

  const customBridePhoto = safeImg(
    w.bride_photo
    || w.bride_photo_url
    || w.bride_image
    || w.photo_bride
    || w.image2
    || (isT05Match && orderRef ? getStoredPhoto(`wedding_bride_photo_${orderRef}`) : '')
  );
  const customGroomPhoto = safeImg(
    w.groom_photo
    || w.groom_photo_url
    || w.groom_image
    || w.photo_groom
    || w.image1
    || (isT05Match && orderRef ? getStoredPhoto(`wedding_groom_photo_${orderRef}`) : '')
  );
  const customVenuePhoto = safeImg(
    w.venue_photo
    || w.venue_photo_url
    || w.venue_image
    || w.banquet_photo
    || w.banquet_image
    || w.photo_venue
    || w.image4
    || (isT05Match && orderRef ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : '')
  );

  const bridePhoto = customBridePhoto || './assets/template-06-bride.webp';
  const groomPhoto = customGroomPhoto || './assets/template-06-groom.webp';
  const venuePhoto = customVenuePhoto || './assets/template-06-shubho-bibaho.webp';

  const guestName = guest.name || 'Honoured Guest';
  const isFamily = Boolean(guest.with_family || /family/i.test(guestName) || /family/i.test(guest.category || ''));
  const guestCount = Number(guest.persons || guest.family_members || 2);
  const personsLabel = isFamily ? 'With Family' : `${guestCount} ${guestCount === 1 ? 'Person' : 'Persons'}`;

function parseSafeDate(raw, fallbackIso = '2027-02-20T19:00:00') {
  const s = String(raw || '').trim();
  if (!s) return new Date(fallbackIso);
  let d = new Date(s);
  if (!isNaN(d.getTime())) return d;
  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 19, 0, 0);
    if (!isNaN(d.getTime())) return d;
  }
  const dmyMatch = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    d = new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]), 19, 0, 0);
    if (!isNaN(d.getTime())) return d;
  }
  return new Date(fallbackIso);
}
const dateObj = parseSafeDate(w.event_date || w.date);

  const daysOfWeek = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const monthNames = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
  ];

  const dayOfWeek = daysOfWeek[dateObj.getDay()];
  const dayNum = String(dateObj.getDate()).padStart(2, '0');
  const monthYear = `${monthNames[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
  const timeFormatted = w.time || dateObj.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const venueName = w.venue_title || w.venue_name || w.venue || w.banquet_name || 'Royal Palace Banquet';
  const venueAddress = w.venue_address || w.address || 'Park Street, Kolkata';
  const rawMapUrl = cleanField(w.map_url);
  const validMapUrl = /^https?:\/\/[^\s'"<>]+$/i.test(rawMapUrl) ? rawMapUrl : '';
  const mapUrl = validMapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName} ${venueAddress}`)}`;

  // Wax seal initials (e.g. PP)
  const bInitial = (brideName.trim()[0] || 'P').toUpperCase();
  const gInitial = (groomName.trim()[0] || 'P').toUpperCase();

  // Normalized events list
  const normalizedEvents = (Array.isArray(events) && events.length ? events : [
    { name: 'Mehndi', date: '2027-02-18', time: '5:00 PM', venue: 'Royal Palace Lawn' },
    { name: 'Sangeet & Cocktail', date: '2027-02-19', time: '7:00 PM', venue: 'Imperial Ballroom' },
    { name: 'Auspicious Nikah / Ceremony', date: '2027-02-20', time: '7:00 PM', venue: venueName },
    { name: 'Grand Reception Feast', date: '2027-02-21', time: '8:00 PM', venue: venueName }
  ]).map(ev => {
    const evName = ev.name || ev.event_name || 'Ceremony';
    const evDate = ev.date || ev.event_date || '';
    const evTime = ev.time || ev.event_time || '';
    const evVenue = ev.venue || ev.location || '';
    const evComment = ev.note || ev.comment || ev.description || '';
    const evPhoto = ev.photo || ev.event_photo || getEventArtwork(evName);
    return {
      name: evName,
      timing: evTime ? `${evDate ? `${evDate} · ` : ''}${evTime}` : evDate,
      venue: evVenue,
      comment: evComment,
      photo: evPhoto
    };
  });

  return `
<style>
:root {
  --f1: url('assets/template-05-cover.webp');
  --f2: url('assets/template-05-page.webp');
  --gold: #d9a93f;
  --lt: #fff3bf;
  --deep: #0e3b26;
  --ink: #6b4a0e;
  color-scheme: dark;
}
@property --a { syntax: '<angle>'; initial-value: 0deg; inherits: false; }

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  -webkit-tap-highlight-color: transparent;
}
.t05-wrap {
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #03100a;
  overflow: hidden;
  font-family: 'Playfair Display', 'Cormorant Garamond', Georgia, serif;
  color: var(--ink);
  position: relative;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
.stage {
  position: relative;
  width: min(100vw, 66.667vh);
  height: min(100vh, 150vw);
  width: min(100vw, 66.667dvh);
  height: min(100dvh, 150vw);
  container-type: size;
  overflow: hidden;
  background: #06180f;
  perspective: 150cqw;
}

/* ============================================================
   FRONT PAGE COVER & 3D SPLIT ENVELOPE
   ============================================================ */
#cv {
  position: absolute;
  inset: 0;
  z-index: 20;
  perspective: 140cqw;
  opacity: 1;
  transition: opacity 1s;
  cursor: pointer;
  touch-action: manipulation;
}
#cv .h {
  position: absolute;
  left: 0;
  width: 100%;
  overflow: hidden;
  will-change: transform;
  transition: transform 2.3s cubic-bezier(0.7, 0, 0.2, 1) 0.45s;
}
#cv .h.t {
  top: 0;
  height: 49.8cqh;
  transform-origin: 50% 0;
}
#cv .h.b {
  bottom: 0;
  height: 50.2cqh;
  transform-origin: 50% 100%;
}
#cv .full {
  position: absolute;
  left: 0;
  width: 100cqw;
  height: 100cqh;
  background: var(--f1) center/100% 100% no-repeat;
}
#cv .h.t .full {
  top: 0;
}
#cv .h.b .full {
  top: -49.8cqh;
}
.o .h.t {
  transform: translateY(-102%) rotateX(38deg);
}
.o .h.b {
  transform: translateY(102%) rotateX(-38deg);
}
.ct {
  position: absolute;
  left: 10cqw;
  right: 10cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  pointer-events: none;
}
.k {
  font: 600 min(3cqw, 2.2cqh) Cinzel, serif;
  letter-spacing: 0.22em;
  color: var(--ink);
}

/* COUPLE TYPOGRAPHY - Sized and spaced cleanly across Desktop & Mobile */
.cn {
  font-family: 'Playfair Display', serif;
  font-style: italic;
  font-weight: 500;
  font-size: clamp(20px, min(8.2cqw, 5.4cqh), 36px);
  line-height: 1.15;
  color: var(--deep);
  text-shadow: 0 0.25cqw 0 rgba(255, 255, 255, 0.45);
  white-space: nowrap;
  max-width: 92%;
  overflow: visible;
}
.amp {
  font-family: 'Playfair Display', serif;
  font-style: italic;
  font-weight: 500;
  font-size: clamp(14px, min(4.8cqw, 3.2cqh), 21px);
  line-height: 0.95;
  color: #b8862b;
  margin: 0.1cqh 0;
}
.pa {
  font-family: 'Playfair Display', Georgia, serif;
  font-weight: 600;
  font-size: clamp(12px, min(3.7cqw, 2.4cqh), 17px);
  line-height: 1.25;
  color: #2b1c04;
  max-width: 100%;
  text-wrap: balance;
  overflow-wrap: break-word;
  word-break: normal;
}
.sm {
  font-family: 'Playfair Display', serif;
  font-style: italic;
  font-weight: 500;
  font-size: clamp(12px, min(3.4cqw, 2.3cqh), 16px);
  line-height: 1.3;
  color: #3d2a06;
}
.seam {
  position: absolute;
  left: 0;
  right: 0;
  top: 49.8cqh;
  height: 0.7cqw;
  z-index: 22;
  pointer-events: none;
  transform: translateY(-50%);
  background: linear-gradient(90deg, transparent, #fff7d0 20%, #fff7d0 80%, transparent);
  box-shadow: 0 0 5cqw 1.5cqw rgba(255, 205, 90, 0.85);
  opacity: 0.75;
}
.seam::after {
  content: "";
  position: absolute;
  inset: 0;
  width: 25%;
  background: #fff;
  filter: blur(0.5cqw);
  animation: sl 2.4s linear infinite;
}
.o .seam {
  animation: fl 2.8s 0.2s forwards;
}
@keyframes fl {
  30% { transform: translateY(-50%) scaleY(1); opacity: 1; }
  100% { transform: translateY(-50%) scaleY(60); opacity: 0; }
}

/* WAX SEAL BUTTON - Centered inside medallion across Desktop & Mobile */
#sl {
  position: absolute;
  z-index: 25;
  left: 50%;
  top: 49.8cqh;
  width: min(17.5cqw, 12.2cqh);
  height: min(17.5cqw, 12.2cqh);
  margin: 0;
  transform: translate(-50%, -50%);
  border: 0;
  border-radius: 50%;
  background: radial-gradient(#fffaf0, #f3e3b5);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  animation: bt 2.4s infinite;
  transition: opacity 0.6s, transform 0.6s;
  font-size: 0;
  line-height: 0;
  color: transparent;
}
#sl::before {
  content: "";
  position: absolute;
  inset: -1.1cqw;
  border-radius: 50%;
  background: conic-gradient(from var(--a, 0deg), transparent 0 65%, #fff6c0);
  -webkit-mask: radial-gradient(circle, transparent 66%, #000 68%);
  mask: radial-gradient(circle, transparent 66%, #000 68%);
  animation: rot 2.2s linear infinite;
}
.t05-seal-monogram {
  display: block;
  font: 700 clamp(13px, 4.8cqw, 20px)/1 Cinzel, Georgia, serif;
  letter-spacing: 0.12em;
  text-indent: 0.12em;
  color: var(--deep);
  pointer-events: none;
}
.sl-txt {
  display: block;
  font-family: 'Playfair Display', serif;
  font-style: italic;
  font-weight: 500;
  font-size: clamp(14px, min(5.4cqw, 3.6cqh), 22px);
  line-height: 1;
  letter-spacing: 0.06em;
  color: var(--deep);
  transform: translateY(-0.1cqw);
  pointer-events: none;
  text-shadow: 0 0.2cqw 0.4cqw rgba(217, 169, 63, 0.3);
}
@keyframes bt {
  50% { box-shadow: 0 0 0 2.5cqw rgba(255, 210, 100, 0.18), 0 0 6cqw rgba(255, 200, 80, 0.8); }
}
.o #sl {
  opacity: 0;
  transform: translate(-50%, -50%) scale(1.5);
  pointer-events: none;
}
#fx {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 30;
  pointer-events: none;
  mix-blend-mode: screen;
}
.hint {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 7cqh;
  text-align: center;
  z-index: 5;
  font: 4cqw Cinzel, serif;
  color: var(--gold);
  animation: hb 1.6s infinite;
  pointer-events: none;
  transition: opacity 0.5s;
}
@keyframes hb {
  50% { transform: translateY(1.2cqw); }
}

/* ============================================================
   JHUMAR / CHANDELIER MOVEMENT & LIGHTING (Aligned directly on lanterns)
   ============================================================ */
.t05-jhumar-lantern {
  position: absolute;
  pointer-events: none;
  z-index: 21;
  transform: translate(-50%, -50%);
}
.t05-jhumar-lantern.left-top {
  left: 9.1cqw;
  top: 12.2cqh;
}
.t05-jhumar-lantern.left-bot {
  left: 4.2cqw;
  top: 25.5cqh;
}
.t05-jhumar-lantern.right-top {
  left: 90.9cqw;
  top: 12.2cqh;
}
.t05-jhumar-lantern.right-bot {
  left: 95.8cqw;
  top: 25.5cqh;
}
.t05-jhumar-lantern.center-top {
  left: 50cqw;
  top: 4.2cqh;
}

.t05-jhumar-light {
  width: 6.5cqw;
  height: 6.5cqw;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 245, 170, 0.92) 0%, rgba(255, 195, 60, 0.58) 42%, rgba(217, 169, 63, 0.16) 68%, transparent 78%);
  mix-blend-mode: screen;
  transform-origin: top center;
  animation: jhumarSwayL 5.5s ease-in-out infinite alternate, jhumarFlicker 3s ease-in-out infinite alternate;
  filter: drop-shadow(0 0 1.4cqw rgba(255, 215, 100, 0.85));
}
.t05-jhumar-lantern.right-top .t05-jhumar-light,
.t05-jhumar-lantern.right-bot .t05-jhumar-light {
  animation: jhumarSwayR 5.2s ease-in-out infinite alternate, jhumarFlicker 3s ease-in-out infinite alternate;
}
.t05-jhumar-lantern.left-bot .t05-jhumar-light { animation-delay: 0.8s; width: 7.5cqw; height: 7.5cqw; }
.t05-jhumar-lantern.right-top .t05-jhumar-light { animation-delay: 1.5s; }
.t05-jhumar-lantern.right-bot .t05-jhumar-light { animation-delay: 2.2s; width: 7.5cqw; height: 7.5cqw; }
.t05-jhumar-lantern.center-top .t05-jhumar-light {
  width: 9cqw;
  height: 9cqw;
  animation: jhumarBreath 4.8s ease-in-out infinite alternate, jhumarFlicker 3.4s ease-in-out infinite alternate;
}

@keyframes jhumarSwayL {
  0% { transform: rotate(-2.5deg); }
  50% { transform: rotate(2deg); }
  100% { transform: rotate(-2.5deg); }
}
@keyframes jhumarSwayR {
  0% { transform: rotate(2.2deg); }
  50% { transform: rotate(-2.2deg); }
  100% { transform: rotate(2.2deg); }
}
@keyframes jhumarBreath {
  0% { transform: scale(0.94); opacity: 0.84; }
  100% { transform: scale(1.06); opacity: 1; }
}
@keyframes jhumarFlicker {
  0% { opacity: 0.68; }
  50% { opacity: 1; }
  100% { opacity: 0.68; }
}

/* ============================================================
   INNER SCROLL CONTAINER & INVITATION PAGES
   ============================================================ */
.scroll {
  position: absolute;
  inset: 0;
  overflow-y: hidden;
  scroll-snap-type: none;
  scrollbar-width: none;
  touch-action: pan-y;
}
.scroll::-webkit-scrollbar {
  display: none;
}
.scroll.on {
  overflow-y: auto;
}
.pg {
  height: 100%;
  position: relative;
  scroll-snap-align: start;
  background: var(--f2) center/100% 100% no-repeat;
  overflow: hidden;
}
.pg::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  mix-blend-mode: screen;
  background: linear-gradient(110deg, transparent 42%, rgba(255, 236, 170, 0.3) 50%, transparent 58%);
  transform: translateX(-100%);
  animation: sh 7s ease-in-out infinite;
}
@keyframes sh {
  0%, 50% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}
.in {
  position: absolute;
  left: 12cqw;
  right: 12cqw;
  top: 14.5cqh;
  bottom: max(13.5cqh, 78px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: clamp(8px, 1.4cqh, 14px);
  padding-block: clamp(4px, 0.8cqh, 10px);
  padding-inline: clamp(4px, 1.5cqw, 10px);
  text-align: center;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transition: transform 0.25s;
}
.in > * {
  opacity: 0;
  transform: translateY(3cqh) translateZ(0);
}
.vis .in > * {
  opacity: 1;
  transform: none;
  transition: opacity 0.85s, transform 0.95s cubic-bezier(0.2, 0.9, 0.2, 1);
  transition-delay: calc(var(--i, 0) * 0.1s);
}

.t2 {
  font: 600 clamp(13px, min(3.75cqw, 2.5cqh), 21px)/1.22 Cinzel, serif;
  letter-spacing: 0.08em;
  color: var(--deep);
  max-width: 100%;
  padding-inline: clamp(6px, 2cqw, 14px);
  text-wrap: balance;
}
.fam {
  font-family: 'Playfair Display', serif;
  font-style: italic;
  font-weight: 500;
  font-size: clamp(13.5px, min(4cqw, 2.6cqh), 19px);
  line-height: 1.3;
  color: var(--ink);
}
.dv {
  width: 58cqw;
  height: 0.35cqh;
  min-height: 1.5px;
  background: linear-gradient(90deg, transparent, var(--gold), transparent);
  position: relative;
  overflow: hidden;
  flex: none;
}
.dv::after {
  content: "";
  position: absolute;
  inset: 0;
  width: 28%;
  background: linear-gradient(90deg, transparent, #fff, transparent);
  animation: sl 2.8s ease-in-out infinite;
}
@keyframes sl {
  from { transform: translateX(-120%); }
  to { transform: translateX(420%); }
}
.orn {
  font-size: clamp(16px, 4.5cqw, 24px);
  color: var(--gold);
  text-shadow: 0 0 3cqw rgba(255, 200, 80, 0.8);
}
.t05-in-couple {
  justify-content: space-between;
}
.t05-section-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(6px, 1.1cqh, 10px);
  width: 100%;
  flex: none;
}
.t05-couple-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(4px, 0.75cqh, 8px);
  width: 100%;
  flex: none;
  margin-bottom: clamp(16px, 3.4cqh, 28px);
}
.t05-couple-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(3px, 0.65cqh, 7px);
  width: 100%;
  flex: none;
  margin-top: clamp(12px, 2.4cqh, 22px);
  padding-bottom: clamp(2px, 0.5cqh, 6px);
}
.cp {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  width: 100%;
  padding-inline: clamp(4px, 1.5cqw, 10px);
  gap: clamp(10px, 3.2cqw, 18px);
  align-items: start;
  margin-block: auto;
}
.col {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(3px, 0.65cqh, 6px);
}
.rg {
  border-radius: 50%;
  padding: 0.9cqw;
  background: conic-gradient(from var(--a, 0deg), #b8862b, #fff0b0, #b8862b, #8a5f12, #f6dc8a, #b8862b);
  animation: rot 6s linear infinite;
  box-shadow: 0 2cqw 4cqw rgba(0, 0, 0, 0.35), 0 0 4cqw rgba(255, 200, 80, 0.4);
  flex: none;
}
@keyframes rot {
  to { --a: 360deg; }
}
.ph {
  width: clamp(82px, min(25cqw, 16.5cqh), 116px);
  height: clamp(82px, min(25cqw, 16.5cqh), 116px);
  border-radius: 50%;
  background: #f3e3b5 center/cover no-repeat;
  overflow: hidden;
  display: grid;
  place-items: center;
  font: italic 500 9cqw 'Playfair Display', serif;
  color: var(--deep);
}
.t05-photo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  display: block;
  border-radius: 50%;
}
.nm-slot {
  width: 100%;
  min-height: clamp(44px, min(14cqw, 9.5cqh), 68px);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: clamp(9px, 1.8cqh, 16px);
}
.nm {
  font-family: 'Playfair Display', serif;
  font-style: italic;
  font-weight: 500;
  font-size: calc(clamp(15px, min(6.2cqw, 4.1cqh), 26px) * var(--nm-scale, 1));
  line-height: 1.18;
  color: var(--deep);
  white-space: normal;
  text-wrap: balance;
  overflow-wrap: break-word;
  word-break: normal;
  hyphens: none;
  max-width: 100%;
  width: 100%;
  text-align: center;
}
.lb {
  font: 600 clamp(10px, 2.6cqw, 13px) Cinzel, serif;
  letter-spacing: 0.2em;
  margin-top: clamp(2px, 0.4cqh, 4px);
}
.ad {
  font-family: 'Playfair Display', serif;
  font-weight: 500;
  font-size: clamp(10.5px, min(2.9cqw, 1.9cqh), 13.5px);
  line-height: 1.28;
  color: #3d2a06;
  max-width: 100%;
  white-space: normal;
  text-wrap: balance;
  overflow-wrap: break-word;
  word-break: break-word;
  margin-top: clamp(1px, 0.35cqh, 4px);
}

/* ============================================================
   PAGE 2: SCRATCH CARD & MUHURAT - GUARANTEED UNBLUR & REVEAL
   ============================================================ */
.t05-in-dates {
  justify-content: space-between;
  gap: clamp(8px, 1.5cqh, 16px);
}
.t05-dates-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(5px, 0.95cqh, 10px);
  width: 100%;
  padding-inline: clamp(6px, 2.2cqw, 14px);
  margin-bottom: clamp(4px, 0.9cqh, 10px);
  flex: none;
}
.t05-dates-header .sm {
  max-width: 92%;
  line-height: 1.35;
}
.sc {
  position: relative;
  width: min(68cqw, 276px);
  min-height: clamp(98px, min(26.5cqw, 16.5cqh), 124px);
  height: auto;
  padding: clamp(10px, 2.4cqw, 15px) clamp(14px, 3.5cqw, 22px);
  border-radius: 2.2cqw;
  background: linear-gradient(#fffaf0, #f6e6bb);
  border: 0.5cqw solid var(--gold);
  box-shadow: 0 1.5cqw 4cqw rgba(0, 0, 0, 0.25);
  display: grid;
  place-items: center;
  overflow: hidden;
  flex: none;
  cursor: pointer;
}
.sc canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
  transition: opacity 0.8s ease;
  cursor: grab;
}
.sc.rv canvas {
  opacity: 0 !important;
  pointer-events: none !important;
}
.dt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(2px, 0.45cqh, 5px);
  line-height: 1.15;
}
.dt b {
  display: block;
  font: 600 clamp(30px, min(9.8cqw, 5.8cqh), 42px)/0.95 'Playfair Display', Georgia, serif;
  font-variant-numeric: lining-nums tabular-nums;
  color: var(--deep);
  margin: 1px 0;
}
.dt span {
  font: 600 clamp(10.5px, 2.85cqw, 13px)/1.2 Cinzel, serif;
  letter-spacing: 0.16em;
  font-variant-numeric: lining-nums tabular-nums;
}
.dt i {
  display: block;
  font-family: 'Playfair Display', serif;
  font-style: italic;
  font-weight: 500;
  font-size: clamp(11.5px, 3cqw, 14px);
  line-height: 1.2;
  color: #3d2a06;
  font-variant-numeric: lining-nums tabular-nums;
}

/* Locked section - starts blurred, unlocks after scratch */
.lk {
  filter: blur(1.2cqw);
  opacity: 0.45;
  transition: filter 0.8s ease, opacity 0.8s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  flex: 1 1 auto;
  gap: clamp(10px, 2cqh, 18px);
  margin-top: clamp(6px, 1.4cqh, 14px);
  width: 100%;
}
.lk.rvd,
.rvd .lk,
.in.rvd .lk,
.rvd {
  filter: none !important;
  opacity: 1 !important;
}

.cd {
  display: flex;
  justify-content: center;
  gap: clamp(7px, 2.2cqw, 12px);
  width: 100%;
}
.cd div {
  width: clamp(54px, 14.5cqw, 68px);
  padding: clamp(7px, 1.8cqw, 11px) 4px;
  border-radius: 1.6cqw;
  background: linear-gradient(160deg, #14573a, #07241a);
  border: 0.35cqw solid var(--gold);
  color: var(--lt);
  box-shadow: 0 1cqw 2cqw rgba(0, 0, 0, 0.3);
}
.cd b {
  display: block;
  font: 600 clamp(17px, 5cqw, 23px)/1.1 'Playfair Display', Georgia, serif;
  font-variant-numeric: lining-nums tabular-nums;
  margin-bottom: 2px;
}
.cd span {
  font: 600 clamp(8.5px, 2.1cqw, 10px)/1.1 Cinzel, serif;
  letter-spacing: 0.14em;
  color: #e8c878;
}
.cal {
  width: min(66cqw, 265px);
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  row-gap: 1px;
  font: 600 clamp(11px, 2.75cqw, 13px)/1.2 'Playfair Display', Georgia, serif;
  font-variant-numeric: lining-nums tabular-nums;
  color: #2b1c04;
}
.cal .h {
  position: static;
  width: auto;
  height: auto;
  overflow: visible;
  grid-column: 1 / 8;
  font: 600 clamp(11.5px, 3.1cqw, 14.5px)/1.2 Cinzel, serif;
  letter-spacing: 0.16em;
  color: var(--deep);
  margin-bottom: clamp(4px, 0.9cqh, 8px);
  text-align: center;
}
.cal span {
  height: clamp(20px, 4.4cqw, 24px);
  display: grid;
  place-items: center;
}
.cal .on {
  background: radial-gradient(#ffe9a0, #d9a93f);
  border-radius: 50%;
  color: #2b1204;
  font-weight: 700;
  box-shadow: 0 0 3cqw rgba(255, 190, 60, 0.9);
  animation: pu 1.8s infinite;
}
@keyframes pu {
  50% { transform: scale(1.18); }
}
.btn {
  display: inline-block;
  padding: clamp(9px, 2.2cqw, 12px) clamp(24px, 7cqw, 34px);
  border-radius: 9cqw;
  font: 600 clamp(11px, 2.9cqw, 13.5px)/1.1 Cinzel, serif;
  letter-spacing: 0.15em;
  color: var(--lt);
  text-decoration: none;
  background: linear-gradient(160deg, #14573a, #07241a);
  border: 0.4cqw solid var(--gold);
  box-shadow: 0 1cqw 3cqw rgba(0, 0, 0, 0.35), inset 0 0 2cqw rgba(255, 210, 100, 0.3);
  cursor: pointer;
  margin-bottom: clamp(2px, 0.6cqh, 6px);
  transition: transform 0.25s ease;
}
.btn:hover {
  transform: translateY(-2px);
}

/* ============================================================
   PAGE 3: WEDDING PROGRAMME - REDESIGNED WITH LARGE EVENT IMAGES
   ============================================================ */
.t05-event-card {
  display: flex;
  align-items: center;
  gap: 3.5cqw;
  padding: 2cqw 2.8cqw;
  background: linear-gradient(90deg, rgba(255, 248, 225, 0.88), rgba(255, 255, 255, 0.97));
  border-radius: 2.4cqw;
  border: 1px solid rgba(217, 169, 63, 0.55);
  box-shadow: 0 1.2cqw 3cqw rgba(0, 0, 0, 0.12);
  text-align: left;
  width: 100%;
}
.t05-event-photo-wrap {
  flex-shrink: 0;
  width: clamp(52px, 15cqw, 76px);
  height: clamp(52px, 15cqw, 76px);
  border-radius: 50%;
  padding: 0.6cqw;
  background: conic-gradient(from var(--a, 0deg), #b8862b, #fff0b0, #b8862b, #8a5f12, #f6dc8a, #b8862b);
  animation: rot 6s linear infinite;
  box-shadow: 0 1.5cqw 3cqw rgba(0, 0, 0, 0.25);
}
.t05-event-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  overflow: hidden;
  border: 1.5px solid rgba(255, 255, 255, 0.85);
  background-color: #f3e3b5;
}
.t05-event-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.t05-event-details {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4cqw;
}
.t05-event-details b {
  display: block;
  font: 600 clamp(15px, 4.2cqw, 20px)/1.2 Cinzel, serif;
  color: var(--deep);
  letter-spacing: 0.05em;
}
.t05-event-details span {
  font: 500 clamp(12px, 3.3cqw, 15px)/1.28 'Playfair Display', Georgia, serif;
  color: #3d2a06;
}
.t05-event-comment {
  font-family: 'Playfair Display', serif;
  font-style: italic;
  font-weight: 500;
  font-size: clamp(11px, 3cqw, 14px);
  line-height: 1.28;
  color: #4a1c0d;
  padding-top: 0.3cqw;
  border-top: 1px dashed rgba(217, 169, 63, 0.4);
}

/* PAGE 4: BANQUET & SIGNATURE */
.t05-events-list {
  display: flex;
  flex-direction: column;
  gap: clamp(10px, 1.8cqh, 16px);
  width: 100%;
  margin-block: auto;
  padding-block: clamp(4px, 0.9cqh, 10px);
}
.t05-in-venue {
  justify-content: space-between;
}
.t05-venue-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(7px, 1.35cqh, 13px);
  width: 100%;
  margin-block: auto;
}
.t05-venue-hero .t2 {
  margin-top: clamp(4px, 0.8cqh, 8px);
}
.t05-venue-addr {
  max-width: 92%;
  line-height: 1.35;
  text-wrap: balance;
}
.t05-venue-hero .btn {
  margin-top: clamp(4px, 0.8cqh, 8px);
  margin-bottom: 0;
}
.t05-venue-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(5px, 0.95cqh, 9px);
  width: 100%;
  flex: none;
  margin-top: clamp(6px, 1.2cqh, 12px);
}
.t05-venue-footer .prime-ecard-footer--compact {
  padding: clamp(4px, 0.7cqh, 8px) 4px 0;
}
.bq {
  width: clamp(190px, 54cqw, 270px);
  height: clamp(124px, 34cqw, 185px);
  padding: 0.9cqw;
  border-radius: 25cqw 25cqw 2cqw 2cqw;
  background: conic-gradient(from var(--a, 0deg), #b8862b, #fff0b0, #b8862b, #8a5f12, #f6dc8a, #b8862b);
  animation: rot 6s linear infinite;
  box-shadow: 0 2cqw 4cqw rgba(0, 0, 0, 0.35);
  flex: none;
}
.bq-inner {
  width: 100%;
  height: 100%;
  border-radius: 24cqw 24cqw 1.4cqw 1.4cqw;
  background: linear-gradient(160deg, #14573a, #07241a);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.t05-banquet-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.sg {
  font-family: 'Playfair Display', serif;
  font-style: italic;
  font-weight: 500;
  font-size: clamp(17px, min(5.4cqw, 3.5cqh), 26px);
  line-height: 1.25;
  max-width: 92%;
  text-wrap: balance;
  color: var(--deep);
}

/* ============================================================
   FLOATING BUTTON NAVIGATION DOCK
   ============================================================ */
.t05-dock {
  position: absolute;
  left: 50%;
  bottom: max(16px, env(safe-area-inset-bottom, 16px));
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 1.2cqw;
  padding: 8px 16px;
  background: rgba(14, 59, 38, 0.94);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--gold);
  border-radius: 40px;
  box-shadow: 0 6px 25px rgba(0, 0, 0, 0.55), 0 0 15px rgba(217, 169, 63, 0.35);
  transition: opacity 0.4s ease, transform 0.4s ease;
}
.t05-dock.dock-hidden {
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, 20px);
}
body:has(.royal-dock-wrap) .t05-dock,
.royal-dock-wrap ~ * .t05-dock,
.royal-dock-wrap ~ .t05-dock {
  display: none !important;
}
.t05-dock-btn {
  background: none;
  border: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  cursor: pointer;
  color: var(--lt);
  font: 700 9px/1 Cinzel, serif;
  letter-spacing: 0.12em;
  padding: 4px 8px;
  border-radius: 8px;
  transition: transform 0.2s ease, color 0.2s ease;
}
.t05-dock-btn:hover {
  transform: translateY(-2px);
  color: #fff;
}
.t05-dock-icon {
  font-size: 15px;
  line-height: 1;
}

/* ============================================================
   MOBILE OPTIMIZATION (Exact visual parity with Desktop, 100% Full Screen HD)
   ============================================================ */
@media (max-width: 680px) {
  .stage {
    width: 100vw !important;
    height: 100vh !important;
    height: 100dvh !important;
    max-width: 100vw !important;
    max-height: 100vh !important;
    max-height: 100dvh !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
  .pg {
    height: 100vh !important;
    min-height: 100vh !important;
    height: 100dvh !important;
    min-height: 100dvh !important;
  }
  .in {
    top: max(14.5cqh, 58px) !important;
    bottom: calc(max(13.5cqh, 78px) + env(safe-area-inset-bottom, 0px)) !important;
    left: 11cqw !important;
    right: 11cqw !important;
  }
  .in.t05-in-dates {
    bottom: calc(max(15cqh, 92px) + env(safe-area-inset-bottom, 0px)) !important;
  }
  .in.t05-in-venue {
    bottom: calc(max(14.5cqh, 84px) + env(safe-area-inset-bottom, 0px)) !important;
  }
  .t05-dates-header {
    padding-inline: clamp(8px, 3cqw, 16px) !important;
  }
  .t05-event-card {
    padding: 10px 12px !important;
    gap: 12px !important;
  }
  .t05-dock {
    padding: 6px 12px !important;
    gap: 6px !important;
    bottom: max(14px, env(safe-area-inset-bottom, 14px)) !important;
  }
  .t05-dock-btn {
    padding: 3px 6px !important;
    font-size: 8.5px !important;
  }
}

@media (max-width: 480px) {
  .stage {
    width: 100vw !important;
    height: 100vh !important;
    height: 100dvh !important;
  }
  .t05-event-card {
    padding: 8px 10px !important;
  }
}
${PRIME_FOOTER_CSS}
</style>

<div class="t05-wrap" id="t05-root">
  <div class="stage" id="st">

    <!-- Scroll Container for Invitation Pages -->
    <div class="scroll" id="scroller">

      <!-- Screen 1: The Couple & Parents -->
      <section class="t05-screen pg" data-screen="1" id="p1">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern center-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="in t05-in-couple">
          <div class="t05-couple-header">
            <div class="k">TWO HEARTS · ONE DESTINY</div>
            <div class="fam">Together with their Families</div>
            <div class="dv"></div>
            <div class="sm">The Journey of Love &amp; Togetherness</div>
          </div>

          <div class="cp">
            <!-- Bride -->
            <div class="col">
              <div class="rg">
                <div class="ph">
                  <img class="t05-photo-img" src="${escapeHtml(bridePhoto)}" alt="${escapeHtml(brideName)}" loading="eager" decoding="async" onerror="this.onerror=null;this.src='./assets/template-06-bride.webp';" />
                </div>
              </div>
              <div class="nm-slot"><div class="nm" ${getCoupleNameAttrs(brideName)}>${escapeHtml(brideName)}</div></div>
              <div class="lb">D/O</div>
              <div class="pa">${escapeHtml(brideParents || 'Loving Family')}</div>
              ${brideAddress ? `<div class="ad">${escapeHtml(formatCoupleAddr(brideAddress))}</div>` : ''}
            </div>

            <!-- Groom -->
            <div class="col">
              <div class="rg">
                <div class="ph">
                  <img class="t05-photo-img" src="${escapeHtml(groomPhoto)}" alt="${escapeHtml(groomName)}" loading="eager" decoding="async" onerror="this.onerror=null;this.src='./assets/template-06-groom.webp';" />
                </div>
              </div>
              <div class="nm-slot"><div class="nm" ${getCoupleNameAttrs(groomName)}>${escapeHtml(groomName)}</div></div>
              <div class="lb">S/O</div>
              <div class="pa">${escapeHtml(groomParents || 'Loving Family')}</div>
              ${groomAddress ? `<div class="ad">${escapeHtml(formatCoupleAddr(groomAddress))}</div>` : ''}
            </div>
          </div>

          <div class="t05-couple-footer">
            <div class="dv"></div>
            <div class="orn">❖</div>
            <div class="fam" style="white-space: pre-line;">Two hearts, two families,
one beautiful beginning.</div>
          </div>
        </div>
      </section>

      <!-- Screen 2: Save the Date, Scratch Reveal, Countdown & Calendar -->
      <section class="t05-screen pg dates-section" data-screen="2" id="dates-section">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="in t05-in-dates">
          <div class="t05-dates-header">
            <div class="k">AUSPICIOUS WEDDING MUHURAT</div>
            <div class="t2">The Sacred Wedding Date</div>
            <div class="sm">Scratch below to reveal our sacred wedding date, followed by live countdown &amp; calendar</div>
          </div>

          <div class="sc" id="t05-sc" title="Scratch or tap to reveal">
            <div class="dt">
              <span>${escapeHtml(dayOfWeek)}</span>
              <b>${escapeHtml(dayNum)}</b>
              <span>${escapeHtml(monthYear)}</span>
              <i>${escapeHtml(timeFormatted)}</i>
            </div>
            <canvas id="t05-cv-scratch"></canvas>
          </div>

          <div class="lk" id="t05-lk">
            <div class="cd">
              <div><b id="cd-days">00</b><span>DAYS</span></div>
              <div><b id="cd-hours">00</b><span>HOURS</span></div>
              <div><b id="cd-mins">00</b><span>MINS</span></div>
              <div><b id="cd-secs">00</b><span>SECS</span></div>
            </div>

            <div class="cal">
              <div class="h">${escapeHtml(monthYear)}</div>
              <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
              ${generateCalendarDays(dateObj)}
            </div>

            <a class="btn" target="_blank" rel="noopener"
               href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${brideName} & ${groomName} Wedding`)}&dates=${formatGoogleCalendarDates(dateObj)}&location=${encodeURIComponent(venueName + ', ' + venueAddress)}">
              SAVE THE DATE
            </a>
          </div>
        </div>
      </section>

      <!-- Screen 3: Wedding Programme - Redesigned with large event images -->
      <section class="t05-screen pg events-section" data-screen="3" id="t05-events">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="in">
          <div class="t05-section-header">
            <div class="k">WEDDING PROGRAMME</div>
            <div class="dv"></div>
          </div>

          <div class="tl t05-events-list">
            ${normalizedEvents.map(ev => `
              <div class="t05-event-card">
                <div class="t05-event-photo-wrap">
                  <div class="t05-event-img">
                    <img src="${escapeHtml(ev.photo)}" alt="${escapeHtml(ev.name)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/template-06-shubho-bibaho.webp';" />
                  </div>
                </div>
                <div class="t05-event-details">
                  <b>${escapeHtml(ev.name)}</b>
                  <span>🗓 ${escapeHtml(ev.timing)}</span>
                  ${ev.venue ? `<span style="color: #6b4a0e;">📍 ${escapeHtml(ev.venue)}</span>` : ''}
                  ${ev.comment ? `<div class="t05-event-comment">“${escapeHtml(ev.comment)}”</div>` : ''}
                </div>
              </div>
            `).join('')}
          </div>

          <div class="dv"></div>
        </div>
      </section>

      <!-- Screen 4: The Banquet & Family -->
      <section class="t05-screen pg" data-screen="4" id="map-section" data-step="4">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="in t05-in-venue">
          <div class="t05-section-header">
            <div class="k">THE BANQUET</div>
            <div class="dv"></div>
          </div>

          <div class="t05-venue-hero">
            <div class="bq">
              <div class="bq-inner">
                <img class="t05-banquet-img" src="${escapeHtml(venuePhoto)}" alt="${escapeHtml(venueName)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='./assets/template-06-shubho-bibaho.webp';" />
              </div>
            </div>

            <div class="t2">${escapeHtml(venueName)}</div>
            <div class="sm t05-venue-addr">${escapeHtml(venueAddress)}</div>

            <a class="btn" target="_blank" rel="noopener" href="${escapeHtml(mapUrl)}">VIEW LOCATION</a>
          </div>

          <div class="royal-standalone-rsvp-row" style="margin:6px auto 2px;">
            <button type="button" class="royal-rsvp-launch-btn royal-venue-rsvp-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" aria-label="Respond to Invitation RSVP">
              <span class="royal-rsvp-icon" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8.5-5.4-8.5-11.2A4.8 4.8 0 0 1 12 7.1a4.8 4.8 0 0 1 8.5 2.7C20.5 15.6 12 21 12 21z"/></svg></span> Respond · RSVP
            </button>
          </div>

          <div class="t05-venue-footer">
            <div class="dv"></div>
            <div class="fam">With love, affection, and best wishes,</div>
            <div class="sg">The ${escapeHtml(brideName)} &amp; ${escapeHtml(groomName)} Families</div>
            ${renderPrimeFooter({ compact: true, color: '#3b1a1f' })}
          </div>
        </div>
      </section>

    </div>

    <!-- Scroll Hint Arrow -->
    <div class="hint" id="hn" style="opacity: 0;">⌄</div>

    <!-- Screen 0: FRONT COVER - EXACT PARI & PARAM ENVELOPE ON BOTH DESKTOP & MOBILE -->
    <div id="cv" class="t05-screen cover-screen" data-screen="0" role="button" tabindex="0" aria-label="Open invitation" data-open>
      <!-- Living Jhumar Candlelight & Sway -->
      <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern left-bot" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern right-bot" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern center-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

      <!-- Top Flap -->
      <div class="h t">
        <div class="full">
          <div class="ct" style="top: 13.5cqh; height: 26.5cqh; justify-content: center; gap: 0.65cqh;">
            <div class="k" style="margin-bottom: 0.45cqh;">THE WEDDING OF</div>
            <div class="cn" id="c1">${escapeHtml(brideName)}</div>
            <div class="amp">&amp;</div>
            <div class="cn" id="c2">${escapeHtml(groomName)}</div>
          </div>
        </div>
      </div>

      <!-- Bottom Flap -->
      <div class="h b">
        <div class="full">
          <div class="ct" style="top: 63.5cqh; gap: 1.2cqh;">
            <div class="k">CORDIALLY INVITED</div>
            <div class="pa" id="gn" style="font-size: clamp(20px, min(7.6cqw, 4.8cqh), 32px); white-space: nowrap; color: #2b1204;">${escapeHtml(guestName)}</div>
            <div class="sm" id="pp">${escapeHtml(personsLabel)}</div>
            <div class="k" style="margin-top: 3.5cqh; font-size: clamp(10px, min(2.6cqw, 1.8cqh), 13px); color: var(--deep);">TAP THE SEAL TO OPEN</div>
          </div>
        </div>
      </div>

      <!-- Glowing Center Seam -->
      <div class="seam"></div>

      <!-- Wax Seal Button with Monogram Initials Centered & Small -->
      <button id="sl" type="button" aria-label="Open invitation" data-next>Begin Invitation<span class="t05-seal-monogram sl-txt">${bInitial}${gInitial}</span></button>
    </div>

    <!-- Golden Particles Canvas -->
    <canvas id="fx"></canvas>

    <!-- Floating Navigation Dock (Harmonized with host dock) -->
    <nav class="t05-dock dock-hidden" id="t05-dock" aria-label="Invitation navigation">
      <button type="button" class="t05-dock-btn" data-nav="dates" data-prev aria-label="Go to Dates">
        <span class="t05-dock-icon">📅</span>
        <span>DATES</span>
      </button>
      <button type="button" class="t05-dock-btn" data-nav="couple" aria-label="Go to Couple">
        <span class="t05-dock-icon">💌</span>
        <span>COUPLE</span>
      </button>
      <button type="button" class="t05-dock-btn" data-nav="events" aria-label="Go to Events">
        <span class="t05-dock-icon">✨</span>
        <span>EVENTS</span>
      </button>
      <button type="button" class="t05-dock-btn" data-nav="venue" aria-label="Go to Venue">
        <span class="t05-dock-icon">📍</span>
        <span>VENUE</span>
      </button>
      <button type="button" class="t05-dock-btn" data-restart aria-label="Replay invitation">
        <span class="t05-dock-icon">↺</span>
        <span>REPLAY</span>
      </button>
    </nav>

  </div>
</div>
`;
}

function generateCalendarDays(targetDate) {
  const year = targetDate.getFullYear();
  const month = targetDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const targetDay = targetDate.getDate();

  let html = '';
  for (let i = 0; i < firstDay; i++) {
    html += '<span></span>';
  }
  for (let d = 1; d <= daysInMonth; d++) {
    html += `<span class="${d === targetDay ? 'on' : ''}">${d}</span>`;
  }
  return html;
}

function formatGoogleCalendarDates(d) {
  const z = n => String(n).padStart(2, '0');
  const start = d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + 'T' + z(d.getHours()) + z(d.getMinutes()) + '00';
  const endD = new Date(d.getTime() + 4 * 3600 * 1000);
  const end = endD.getFullYear() + z(endD.getMonth() + 1) + z(endD.getDate()) + 'T' + z(endD.getHours()) + z(endD.getMinutes()) + '00';
  return `${start}/${end}`;
}

export function mount(container, { guest = {}, wedding = {}, events = [] } = {}) {
  const root = container ? container.querySelector('#t05-root') || container : document.getElementById('t05-root');
  if (!root) return () => {};

  const st = root.querySelector('#st');
  const scroller = root.querySelector('#scroller');
  const cvr = root.querySelector('#cv');
  const sealBtn = root.querySelector('#sl');
  const hn = root.querySelector('#hn');
  const dock = root.querySelector('#t05-dock');
  const fx = root.querySelector('#fx');

  // Batched text fitting to prevent layout thrashing
  function fit() {
    const els = [...root.querySelectorAll('.cn, #gn')].filter(e => e && e.style);
    for (const e of els) e.style.fontSize = '';
    const updates = [];
    for (const e of els) {
      const mw = e.parentElement ? e.parentElement.clientWidth * 0.9 : 280;
      const sw = e.scrollWidth;
      if (sw > mw && mw > 0) {
        const s = parseFloat(window.getComputedStyle(e).fontSize || '16');
        const next = Math.max(12, s * (mw / sw) * 0.98);
        updates.push({ el: e, mw, next });
      }
    }
    for (const u of updates) u.el.style.fontSize = u.next + 'px';

    fitCoupleNames(root, '.cp .nm', { maxLines: 2, minPx: 14 });

    // Clearance check: Ensure groom name does not overlap the medallion/seam
    const c2 = root.querySelector('#c2');
    const sl = root.querySelector('#sl');
    if (c2 && sl) {
      let s = parseFloat(window.getComputedStyle(c2).fontSize || '16');
      let iterations = 0;
      while (iterations < 10 && c2.getBoundingClientRect().bottom >= (sl.getBoundingClientRect().top - 4) && s > 14) {
        s -= 1.5;
        c2.style.fontSize = s + 'px';
        iterations++;
      }
    }
  }

  // 1. Golden Particles Engine
  let P = [];
  let animId = null;
  const timers = [];
  const c = fx && typeof fx.getContext === 'function' ? fx.getContext('2d') : null;
  let coverDismissed = false;

  function rs() {
    if (!fx || !st) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    fx.width = (st.clientWidth || 360) * dpr;
    fx.height = (st.clientHeight || 540) * dpr;
  }
  rs();
  window.addEventListener('resize', rs, { passive: true });

  function sp(x, y, v = false) {
    if (!fx) return;
    P.push({
      x,
      y,
      r: Math.random() * 2.6 + 0.6,
      vx: (Math.random() - 0.5) * (v ? 3 : 0.3),
      vy: -Math.random() * (v ? 3 : 0.6) - 0.2,
      l: 1,
      d: Math.random() * 0.004 + 0.003
    });
  }

  function kickParticles() {
    if (!animId && c && fx && (!document || !document.hidden) && typeof requestAnimationFrame === 'function') {
      animId = requestAnimationFrame(lp);
    }
  }

  function burst(n) {
    if (!fx) return;
    for (let i = 0; i < n; i++) {
      sp(Math.random() * fx.width, fx.height * (0.45 + Math.random() * 0.1), true);
    }
    kickParticles();
  }

  function lp() {
    animId = null;
    if (!c || !fx || (typeof document !== 'undefined' && document.hidden)) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    c.clearRect(0, 0, fx.width, fx.height);

    if (!coverDismissed && P.length < 45 && Math.random() < 0.3) {
      sp(Math.random() * fx.width, fx.height + 5);
    }

    P = P.filter(p => p.l > 0 && p.y > -10);
    P.forEach(p => {
      p.x += p.vx + Math.sin(p.y / 40) * 0.3;
      p.y += p.vy * dpr;
      p.l -= p.d;

      const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4 * dpr);
      g.addColorStop(0, `rgba(255, 235, 160, ${p.l})`);
      g.addColorStop(1, 'rgba(255, 190, 70, 0)');
      ctxFill(p, g, dpr);
    });

    if (!coverDismissed || P.length > 0) {
      animId = requestAnimationFrame(lp);
    }
  }

  function ctxFill(p, g, dpr = 1) {
    c.fillStyle = g;
    c.beginPath();
    c.arc(p.x, p.y, p.r * 4 * dpr, 0, Math.PI * 2);
    c.fill();
  }
  const onVisParticles = () => {
    if (!document.hidden && (!coverDismissed || P.length > 0)) kickParticles();
  };
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', onVisParticles, { passive: true });
  }
  kickParticles();

  // 2. Open Invitation (Exact Pari & Param 3D split animation)
  let opened = 0;
  function open() {
    if (opened || !cvr) return;
    opened = 1;
    cvr.classList.add('o');
    if (cvr.style) cvr.style.pointerEvents = 'none';
    if (typeof window !== 'undefined') {
      let sessionMuted = false;
      try { sessionMuted = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('guest_music_muted') === 'true'; } catch (_) {}
      const isMuted = sessionMuted
        || (typeof window.__isMusicMutedByUser === 'function' && window.__isMusicMutedByUser());
      if (!isMuted && typeof window.__startWeddingMusic === 'function') {
        try { window.__startWeddingMusic(false); } catch (_) {}
      }
      if (typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
        try { window.dispatchEvent(new CustomEvent('invitation-unveiled')); } catch (_) {}
      }
    }
    burst(90);

    timers.push(setTimeout(() => {
      const p1 = root.querySelector('#p1');
      if (p1) p1.classList.add('vis');
    }, 1100));

    timers.push(setTimeout(() => {
      burst(50);
      root.querySelectorAll('.pg').forEach(el => el.classList.add('vis'));
    }, 1500));

    timers.push(setTimeout(() => {
      coverDismissed = true;
      cvr.style.display = 'none';
      if (scroller) scroller.classList.add('on');
      if (hn) hn.style.opacity = '1';
      if (dock) dock.classList.remove('dock-hidden');
      fit();
      si();
    }, 3300));
  }

  const onCvrKeydown = (e) => {
    if (e && (e.key === 'Enter' || e.key === ' ')) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      open();
    }
  };
  if (cvr) {
    cvr.addEventListener('click', open);
    cvr.addEventListener('touchend', open, { passive: true });
    cvr.addEventListener('keydown', onCvrKeydown);
  }
  if (sealBtn) {
    sealBtn.onclick = open;
  }

  // 3. Scratch Card to reveal sacred date & guaranteed unblur
  const sc = root.querySelector('#t05-sc');
  const cvScratch = root.querySelector('#t05-cv-scratch');
  const m = root.querySelector('#t05-lk');
  let sx, dn = 0, rvl = 0;

  function revealSacredDate() {
    if (rvl) return;
    rvl = 1;
    if (sc) sc.classList.add('rv');
    if (m) {
      m.classList.add('rvd');
      m.style.setProperty('filter', 'none', 'important');
      m.style.setProperty('opacity', '1', 'important');
    }
    const inEl = sc ? sc.closest('.in') : null;
    if (inEl) inEl.classList.add('rvd');
    burst(65);
  }

  const scratchCtrl05 = createSmoothScratchSurface(cvScratch, {
    threshold: 0.64,
    sizeTarget: sc,
    tapTarget: sc,
    hideOnReveal: false,
    paintFoil: (c2d, w, hh) => {
      const g = c2d.createLinearGradient(0, 0, w, hh);
      ['#b8862b', '#fff0b0', '#c9972f', '#f6dc8a', '#9a6d18'].forEach((col, idx) => g.addColorStop(idx / 4, col));
      c2d.fillStyle = g;
      c2d.fillRect(0, 0, w, hh);
      c2d.fillStyle = '#5b3d08';
      c2d.font = `600 ${Math.max(11, w * 0.06)}px Cinzel, serif`;
      c2d.textAlign = 'center';
      c2d.textBaseline = 'middle';
      c2d.fillText('✦ SCRATCH HERE ✦', w / 2, hh / 2);
    },
    onReveal: revealSacredDate
  });

  function si() {
    if (!scratchCtrl05.isDone()) scratchCtrl05.repaint(true);
  }

  // 4. Live Countdown Ticker
  const rawDateStr05 = wedding.event_date || wedding.date || '2027-02-20T19:00:00';
  const parsedDate05 = (() => {
    let d = new Date(rawDateStr05);
    if (!isNaN(d.getTime())) return d.getTime();
    const dm = String(rawDateStr05).match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (dm) {
      d = new Date(Number(dm[3]), Number(dm[2]) - 1, Number(dm[1]), 19, 0, 0);
      if (!isNaN(d.getTime())) return d.getTime();
    }
    return NaN;
  })();
  const hasValidTarget05 = !isNaN(parsedDate05);
  const cDays = root.querySelector('#cd-days');
  const cHours = root.querySelector('#cd-hours');
  const cMins = root.querySelector('#cd-mins');
  const cSecs = root.querySelector('#cd-secs');

  function tick() {
    let s = hasValidTarget05 ? Math.max(0, Math.floor((parsedDate05 - Date.now()) / 1000)) : 0;
    const z = x => String(x).padStart(2, '0');
    if (cDays) cDays.textContent = z(Math.floor(s / 86400));
    if (cHours) cHours.textContent = z(Math.floor((s % 86400) / 3600));
    if (cMins) cMins.textContent = z(Math.floor((s % 3600) / 60));
    if (cSecs) cSecs.textContent = z(s % 60);
  }
  tick();
  const tickInterval = hasValidTarget05 ? setInterval(tick, 1000) : null;

  // 5. Scroll Visibility & Intersection Observer
  if (scroller) {
    scroller.onscroll = () => {
      if (hn) hn.style.opacity = scroller.scrollTop < scroller.clientHeight * 0.2 ? '1' : '0';
    };
  }

  const p2 = root.querySelector('#dates-section');
  const p3 = root.querySelector('#t05-events');
  const p4 = root.querySelector('#map-section');
  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('vis');
        }
      });
    }, { root: scroller, threshold: 0.08 });
    [p2, p3, p4].forEach(x => { if (x) io.observe(x); });
  } else {
    root.querySelectorAll('.pg').forEach(el => el.classList.add('vis'));
  }

  // 6. 3D Tilt Effect on Desktop
  if (st) {
    st.onpointermove = e => {
      if (e.pointerType === 'touch') return;
      const r = st.getBoundingClientRect();
      st.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
      st.style.setProperty('--rx', `${(-((e.clientY - r.top) / r.height - 0.5)) * 6}deg`);
    };
  }

  // 7. Navigation Dock Smooth Scrolling
  function scrollToTarget(el) {
    if (!el || !scroller) return;
    el.classList.add('vis');
    scroller.scrollTo({ top: el.offsetTop, behavior: 'smooth' });
  }

  root.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetKey = btn.getAttribute('data-nav');
      if (targetKey === 'dates') {
        scrollToTarget(p2);
      } else if (targetKey === 'couple') {
        scrollToTarget(root.querySelector('#p1'));
      } else if (targetKey === 'events') {
        scrollToTarget(p3);
      } else if (targetKey === 'venue') {
        scrollToTarget(p4);
      }
    });
  });

  const restartBtn = root.querySelector('[data-restart]');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 8. Initial Text Fit
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { fit(); si(); }).catch(() => {});
  } else {
    timers.push(setTimeout(() => { fit(); si(); }, 200));
  }
  const onFitResize = () => { fit(); si(); };
  window.addEventListener('resize', onFitResize, { passive: true });

  // Cleanup helper on unmount
  return () => {
    scratchCtrl05.destroy();
    if (animId) cancelAnimationFrame(animId);
    timers.forEach(t => clearTimeout(t));
    if (tickInterval) clearInterval(tickInterval);
    if (io) io.disconnect();
    window.removeEventListener('resize', rs);
    window.removeEventListener('resize', onFitResize);
    if (typeof document !== 'undefined' && document.removeEventListener) {
      document.removeEventListener('visibilitychange', onVisParticles);
    }
    if (cvr) {
      cvr.removeEventListener('click', open);
      cvr.removeEventListener('touchend', open);
      cvr.removeEventListener('keydown', onCvrKeydown);
    }
  };
}
