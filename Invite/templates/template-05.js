/**
 * Template-05: Pari & Param Royal Emerald & Gold Wedding Invitation
 * Faithfully matches original Pari & Param design with exact front page layout,
 * 3D split-envelope opening animation, centered wax seal, jhumar movement & lighting,
 * scratch-to-reveal date with guaranteed countdown & calendar unblurring,
 * non-overlapping couple typography, and 100% full-screen mobile HD optimization under 200 KB.
 */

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
  if (n.includes('mehndi') || n.includes('mehendi') || n.includes('milad') || n.includes('henna')) {
    return 'assets/template-06-milad-sharif.webp';
  }
  if (n.includes('phere') || n.includes('nikah') || n.includes('shaadi') || n.includes('vow') || n.includes('wedding ceremony') || n.includes('ceremony')) {
    return 'assets/template-06-phere.webp';
  }
  if (n.includes('reception') || n.includes('boubhat') || n.includes('walima') || n.includes('party')) {
    return 'assets/template-06-reception.webp';
  }
  return 'assets/template-06-shubho-bibaho.webp';
}

export default function renderT05({ guest = {}, wedding = {}, events = [] } = {}) {
  const brideName = wedding.bride_name || 'Pari';
  const groomName = wedding.groom_name || 'Param';
  const brideParents = wedding.bride_parents || wedding.bride_father || '';
  const groomParents = wedding.groom_parents || wedding.groom_father || '';
  const brideAddress = wedding.bride_address || wedding.address || '';
  const groomAddress = wedding.groom_address || wedding.address || '';
  const bridePhoto = wedding.bride_photo || wedding.bride_photo_url || '';
  const groomPhoto = wedding.groom_photo || wedding.groom_photo_url || '';

  const guestName = guest.name || 'Honoured Guest';
  const isFamily = Boolean(guest.with_family || /family/i.test(guestName) || /family/i.test(guest.category || ''));
  const guestCount = Number(guest.persons || guest.family_members || 2);
  const personsLabel = isFamily ? 'With Family' : `${guestCount} ${guestCount === 1 ? 'Person' : 'Persons'}`;

  const eventDateStr = wedding.event_date || wedding.date || '2027-02-20T19:00:00';
  let dateObj = new Date(eventDateStr);
  if (isNaN(dateObj.getTime())) {
    dateObj = new Date('2027-02-20T19:00:00');
  }

  const daysOfWeek = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const monthNames = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
  ];

  const dayOfWeek = daysOfWeek[dateObj.getDay()];
  const dayNum = String(dateObj.getDate()).padStart(2, '0');
  const monthYear = `${monthNames[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
  const timeFormatted = wedding.time || dateObj.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const venueName = wedding.venue_name || wedding.venue || wedding.banquet_name || 'Royal Palace Banquet';
  const venueAddress = wedding.venue_address || wedding.address || 'Park Street, Kolkata';
  const venuePhoto = wedding.venue_photo || wedding.venue_image || wedding.banquet_photo || '';
  const mapUrl = wedding.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName} ${venueAddress}`)}`;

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
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #03100a;
  overflow: hidden;
  font-family: 'Cormorant Garamond', Georgia, serif;
  color: var(--ink);
  position: relative;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
.stage {
  position: relative;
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
}
.h {
  position: absolute;
  left: 0;
  width: 100%;
  overflow: hidden;
  will-change: transform;
  transition: transform 2.3s cubic-bezier(0.7, 0, 0.2, 1) 0.45s;
}
.h.t {
  top: 0;
  height: 74.7cqw;
  transform-origin: 50% 0;
}
.h.b {
  bottom: 0;
  height: 75.3cqw;
  transform-origin: 50% 100%;
}
.full {
  position: absolute;
  left: 0;
  width: 100cqw;
  height: 150cqw;
  background: var(--f1) center/100% 100% no-repeat;
}
.h.b .full {
  top: -74.7cqw;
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
  font: 600 3cqw Cinzel, serif;
  letter-spacing: 0.22em;
  color: var(--ink);
}

/* COUPLE TYPOGRAPHY - Sized and spaced to avoid any overlap */
.cn {
  font: 400 clamp(22px, 10.5cqw, 38px)/1.05 'Great Vibes', cursive;
  color: var(--deep);
  text-shadow: 0 0.25cqw 0 rgba(255, 255, 255, 0.45);
  white-space: nowrap;
  max-width: 90%;
  overflow: visible;
}
.amp {
  font: 400 clamp(16px, 5.5cqw, 22px)/0.85 'Great Vibes', cursive;
  color: #b8862b;
  margin: -0.3cqw 0;
}
.pa {
  font: 700 4.4cqw 'Cormorant Garamond', serif;
  color: #2b1c04;
}
.sm {
  font: italic 500 3.6cqw 'Cormorant Garamond', serif;
  color: #3d2a06;
}
.seam {
  position: absolute;
  left: 0;
  right: 0;
  top: 74.7cqw;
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

/* WAX SEAL BUTTON - Text Centered & Refined Size */
#sl {
  position: absolute;
  z-index: 25;
  left: 50%;
  top: 74.7cqw;
  width: 19cqw;
  height: 19cqw;
  margin: -9.5cqw 0 0 -9.5cqw;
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
  inset: -1.2cqw;
  border-radius: 50%;
  background: conic-gradient(from var(--a), transparent 0 65%, #fff6c0);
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
  font: 700 8.8cqw/1 'Great Vibes', cursive;
  color: var(--deep);
  transform: translateY(-0.15cqw);
  pointer-events: none;
  text-shadow: 0 0.2cqw 0.4cqw rgba(217, 169, 63, 0.3);
}
@keyframes bt {
  50% { box-shadow: 0 0 0 2.5cqw rgba(255, 210, 100, 0.18), 0 0 6cqw rgba(255, 200, 80, 0.8); }
}
.o #sl {
  opacity: 0;
  transform: scale(1.5);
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
  bottom: 7cqw;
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
   JHUMAR / CHANDELIER MOVEMENT & LIGHTING
   ============================================================ */
.t05-jhumar-lantern {
  position: absolute;
  pointer-events: none;
  z-index: 21;
  transform-origin: top center;
}
.t05-jhumar-lantern.left-top {
  left: 8.5cqw;
  top: 31cqw;
  animation: jhumarSwayL 5.5s ease-in-out infinite alternate;
}
.t05-jhumar-lantern.left-bot {
  left: 4cqw;
  top: 68cqw;
  animation: jhumarSwayL 6.2s ease-in-out infinite alternate;
}
.t05-jhumar-lantern.right-top {
  right: 8.5cqw;
  top: 31cqw;
  animation: jhumarSwayR 5.2s ease-in-out infinite alternate;
}
.t05-jhumar-lantern.right-bot {
  right: 4cqw;
  top: 68cqw;
  animation: jhumarSwayR 6.5s ease-in-out infinite alternate;
}
.t05-jhumar-lantern.center-top {
  left: 50%;
  top: 15cqw;
  transform: translateX(-50%);
  animation: jhumarBreath 4.8s ease-in-out infinite alternate;
}

.t05-jhumar-light {
  width: 7.5cqw;
  height: 7.5cqw;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 245, 170, 0.95) 0%, rgba(255, 195, 60, 0.65) 40%, rgba(217, 169, 63, 0.2) 65%, transparent 75%);
  mix-blend-mode: screen;
  animation: jhumarFlicker 3s ease-in-out infinite alternate;
  filter: drop-shadow(0 0 1.5cqw rgba(255, 215, 100, 0.85));
}
.t05-jhumar-lantern.left-bot .t05-jhumar-light { animation-delay: 0.8s; }
.t05-jhumar-lantern.right-top .t05-jhumar-light { animation-delay: 1.5s; }
.t05-jhumar-lantern.right-bot .t05-jhumar-light { animation-delay: 2.2s; }
.t05-jhumar-lantern.center-top .t05-jhumar-light { width: 12cqw; height: 12cqw; animation-delay: 0.4s; }

@keyframes jhumarSwayL {
  0% { transform: rotate(-2deg); }
  50% { transform: rotate(1.6deg); }
  100% { transform: rotate(-2deg); }
}
@keyframes jhumarSwayR {
  0% { transform: rotate(1.8deg); }
  50% { transform: rotate(-1.7deg); }
  100% { transform: rotate(1.8deg); }
}
@keyframes jhumarBreath {
  0% { transform: translateX(-50%) scale(0.97); opacity: 0.88; }
  100% { transform: translateX(-50%) scale(1.03); opacity: 1; }
}
@keyframes jhumarFlicker {
  0% { opacity: 0.7; transform: scale(0.92); }
  50% { opacity: 1; transform: scale(1.1); }
  100% { opacity: 0.7; transform: scale(0.92); }
}

/* ============================================================
   INNER SCROLL CONTAINER & INVITATION PAGES
   ============================================================ */
.scroll {
  position: absolute;
  inset: 0;
  overflow-y: hidden;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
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
  scroll-snap-stop: always;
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
  left: 14cqw;
  right: 14cqw;
  top: 23cqw;
  bottom: 21cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  text-align: center;
  transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transition: transform 0.25s;
}
.in > * {
  opacity: 0;
  transform: translateY(5cqw) translateZ(0);
}
.vis .in > * {
  opacity: 1;
  transform: none;
  transition: opacity 1s, transform 1.1s cubic-bezier(0.2, 0.9, 0.2, 1);
  transition-delay: calc(var(--i, 0) * 0.14s);
}

.t2 {
  font: 600 4.6cqw Cinzel, serif;
  letter-spacing: 0.12em;
  color: var(--deep);
}
.fam {
  font: italic 500 4.2cqw 'Cormorant Garamond';
  color: var(--ink);
}
.dv {
  width: 58cqw;
  height: 0.4cqw;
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
  font-size: 5cqw;
  color: var(--gold);
  text-shadow: 0 0 3cqw rgba(255, 200, 80, 0.8);
}
.cp {
  display: flex;
  width: 100%;
  justify-content: space-between;
}
.col {
  width: 34cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1cqw;
}
.rg {
  border-radius: 50%;
  padding: 0.9cqw;
  background: conic-gradient(from var(--a), #b8862b, #fff0b0, #b8862b, #8a5f12, #f6dc8a, #b8862b);
  animation: rot 6s linear infinite;
  box-shadow: 0 2cqw 4cqw rgba(0, 0, 0, 0.35), 0 0 4cqw rgba(255, 200, 80, 0.4);
  flex: none;
}
@keyframes rot {
  to { --a: 360deg; }
}
.ph {
  width: 25cqw;
  height: 25cqw;
  border-radius: 50%;
  background: #f3e3b5 center/cover;
  display: grid;
  place-items: center;
  font: 700 10cqw 'Great Vibes';
  color: var(--deep);
}
.nm {
  font: 9cqw 'Great Vibes';
  color: var(--deep);
  white-space: nowrap;
  line-height: 1.1;
  margin-top: 1cqw;
}
.lb {
  font: 600 2.6cqw Cinzel, serif;
  letter-spacing: 0.2em;
}
.ad {
  font: 500 3.3cqw 'Cormorant Garamond';
  color: #3d2a06;
  line-height: 1.15;
}

/* ============================================================
   PAGE 2: SCRATCH CARD & MUHURAT - GUARANTEED UNBLUR & REVEAL
   ============================================================ */
.sc {
  position: relative;
  width: 62cqw;
  height: 22cqw;
  border-radius: 2cqw;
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
.dt b {
  display: block;
  font: 600 11cqw Cinzel, serif;
  color: var(--deep);
  line-height: 1;
}
.dt span {
  font: 600 3.2cqw Cinzel, serif;
  letter-spacing: 0.18em;
}
.dt i {
  display: block;
  font-size: 3.6cqw;
  color: #3d2a06;
  font-style: normal;
}

/* Locked section - starts blurred, unlocks after scratch */
.lk {
  filter: blur(1.2cqw);
  opacity: 0.45;
  transition: filter 0.8s ease, opacity 0.8s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2cqw;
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
  gap: 2.2cqw;
}
.cd div {
  width: 14cqw;
  padding: 1.4cqw 0;
  border-radius: 1.6cqw;
  background: linear-gradient(160deg, #14573a, #07241a);
  border: 0.35cqw solid var(--gold);
  color: var(--lt);
  box-shadow: 0 1cqw 2cqw rgba(0, 0, 0, 0.3);
}
.cd b {
  display: block;
  font: 600 5.4cqw Cinzel, serif;
}
.cd span {
  font: 2.2cqw Cinzel, serif;
  letter-spacing: 0.15em;
  color: #e8c878;
}
.cal {
  width: 58cqw;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  font: 600 2.6cqw 'Cormorant Garamond';
  color: #2b1c04;
}
.cal .h {
  grid-column: 1 / 8;
  font: 600 3.2cqw Cinzel, serif;
  letter-spacing: 0.15em;
  color: var(--deep);
  margin-bottom: 0.6cqw;
}
.cal span {
  height: 3.9cqw;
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
  padding: 2cqw 7cqw;
  border-radius: 9cqw;
  font: 600 3cqw Cinzel, serif;
  letter-spacing: 0.15em;
  color: var(--lt);
  text-decoration: none;
  background: linear-gradient(160deg, #14573a, #07241a);
  border: 0.4cqw solid var(--gold);
  box-shadow: 0 1cqw 3cqw rgba(0, 0, 0, 0.35), inset 0 0 2cqw rgba(255, 210, 100, 0.3);
  cursor: pointer;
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
  background: conic-gradient(from var(--a), #b8862b, #fff0b0, #b8862b, #8a5f12, #f6dc8a, #b8862b);
  animation: rot 6s linear infinite;
  box-shadow: 0 1.5cqw 3cqw rgba(0, 0, 0, 0.25);
}
.t05-event-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  border: 1.5px solid rgba(255, 255, 255, 0.85);
  background-color: #f3e3b5;
}
.t05-event-details {
  flex: 1;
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
  font: 600 clamp(12px, 3.4cqw, 15px)/1.25 'Cormorant Garamond', serif;
  color: #3d2a06;
}
.t05-event-comment {
  font: italic 500 clamp(11px, 3cqw, 14px)/1.25 'Cormorant Garamond', serif;
  color: #4a1c0d;
  padding-top: 0.3cqw;
  border-top: 1px dashed rgba(217, 169, 63, 0.4);
}

/* PAGE 4: BANQUET & SIGNATURE */
.bq {
  width: 50cqw;
  height: 36cqw;
  padding: 0.9cqw;
  border-radius: 25cqw 25cqw 2cqw 2cqw;
  background: conic-gradient(from var(--a), #b8862b, #fff0b0, #b8862b, #8a5f12, #f6dc8a, #b8862b);
  animation: rot 6s linear infinite;
  box-shadow: 0 2cqw 4cqw rgba(0, 0, 0, 0.35);
}
.bq div {
  width: 100%;
  height: 100%;
  border-radius: 24cqw 24cqw 1.4cqw 1.4cqw;
  background: linear-gradient(160deg, #14573a, #07241a) center/cover;
  display: grid;
  place-items: center;
  color: var(--gold);
  font-size: 9cqw;
}
.sg {
  font: 11cqw 'Great Vibes';
  color: var(--deep);
  line-height: 1;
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
   MOBILE OPTIMIZATION (100% Full Screen & Crisp HD Scaling)
   ============================================================ */
@media (max-width: 680px) {
  .stage {
    width: 100vw !important;
    height: 100dvh !important;
    max-width: 100vw !important;
    max-height: 100dvh !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
  .pg {
    height: 100dvh !important;
    min-height: 100dvh !important;
  }
  .in {
    top: max(20cqw, 64px) !important;
    bottom: max(22cqw, 80px) !important;
    left: 10cqw !important;
    right: 10cqw !important;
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
    height: 100dvh !important;
  }
  .t05-event-card {
    padding: 8px 10px !important;
  }
}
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

        <div class="in">
          <div class="k">TWO HEARTS · ONE DESTINY</div>
          <div class="fam">Together with their Families</div>
          <div class="dv"></div>
          <div class="sm">The Journey of Love &amp; Togetherness</div>

          <div class="cp">
            <!-- Bride -->
            <div class="col">
              <div class="rg">
                <div class="ph" style="${bridePhoto ? `background-image: url('${escapeHtml(bridePhoto)}'); color: transparent;` : ''}">
                  ${bridePhoto ? '' : escapeHtml(brideName[0] || 'P')}
                </div>
              </div>
              <div class="nm">${escapeHtml(brideName)}</div>
              <div class="lb">D/O</div>
              <div class="pa">${escapeHtml(brideParents || 'Loving Family')}</div>
              <div class="ad">${escapeHtml(brideAddress || '')}</div>
            </div>

            <!-- Groom -->
            <div class="col">
              <div class="rg">
                <div class="ph" style="${groomPhoto ? `background-image: url('${escapeHtml(groomPhoto)}'); color: transparent;` : ''}">
                  ${groomPhoto ? '' : escapeHtml(groomName[0] || 'P')}
                </div>
              </div>
              <div class="nm">${escapeHtml(groomName)}</div>
              <div class="lb">S/O</div>
              <div class="pa">${escapeHtml(groomParents || 'Loving Family')}</div>
              <div class="ad">${escapeHtml(groomAddress || '')}</div>
            </div>
          </div>

          <div class="dv"></div>
          <div class="orn">❖</div>
          <div class="fam" style="white-space: pre-line;">Two hearts, two families,
one beautiful beginning.</div>
        </div>
      </section>

      <!-- Screen 2: Save the Date, Scratch Reveal, Countdown & Calendar -->
      <section class="t05-screen pg" data-screen="2" id="p2">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="in">
          <div class="k">AUSPICIOUS WEDDING MUHURAT</div>
          <div class="t2">The Sacred Wedding Date</div>
          <div class="sm" style="width: 62cqw;">Scratch below to reveal our sacred wedding date, followed by live countdown &amp; calendar</div>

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
      <section class="t05-screen pg" data-screen="3" id="p3">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="in">
          <div class="k">WEDDING PROGRAMME</div>
          <div class="dv"></div>

          <div class="tl" style="display: flex; flex-direction: column; gap: 2.2cqw; width: 100%;">
            ${normalizedEvents.map(ev => `
              <div class="t05-event-card">
                <div class="t05-event-photo-wrap">
                  <div class="t05-event-img" style="background-image: url('${escapeHtml(ev.photo)}');"></div>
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
      <section class="t05-screen pg" data-screen="4" id="p4" data-step="4">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="in">
          <div class="k">THE BANQUET</div>
          <div class="dv"></div>

          <div class="bq">
            <div style="${venuePhoto ? `background-image: url('${escapeHtml(venuePhoto)}');` : ''}">
              ${venuePhoto ? '' : '✦'}
            </div>
          </div>

          <div class="t2" style="font-size: 4.4cqw;">${escapeHtml(venueName)}</div>
          <div class="sm">${escapeHtml(venueAddress)}</div>

          <a class="btn" target="_blank" rel="noopener" href="${escapeHtml(mapUrl)}">VIEW LOCATION</a>

          <div class="dv"></div>
          <div class="fam">With love, affection, and best wishes,</div>
          <div class="sg" style="font-size: 8cqw;">The ${escapeHtml(brideName)} &amp; ${escapeHtml(groomName)} Families</div>
        </div>
      </section>

    </div>

    <!-- Scroll Hint Arrow -->
    <div class="hint" id="hn" style="opacity: 0;">⌄</div>

    <!-- Screen 0: FRONT COVER - EXACT ORIGINAL PARI & PARAM ENVELOPE -->
    <div id="cv" class="t05-screen cover-screen" data-screen="0">
      <!-- Living Jhumar Candlelight & Sway -->
      <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern left-bot" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern right-bot" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern center-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

      <!-- Top Flap -->
      <div class="h t">
        <div class="full">
          <div class="ct" style="top: 20cqw; height: 42cqw; justify-content: center; gap: 0.3cqw;">
            <div class="k" style="font-size: 3cqw; margin-bottom: 0.2cqw;">THE WEDDING OF</div>
            <div class="cn" id="c1">${escapeHtml(brideName)}</div>
            <div class="amp">&amp;</div>
            <div class="cn" id="c2">${escapeHtml(groomName)}</div>
          </div>
        </div>
      </div>

      <!-- Bottom Flap -->
      <div class="h b">
        <div class="full">
          <div class="ct" style="top: 97cqw; gap: 1.6cqw;">
            <div class="k">CORDIALLY INVITED</div>
            <div class="pa" id="gn" style="font-size: 8cqw; white-space: nowrap; color: #2b1204;">${escapeHtml(guestName)}</div>
            <div class="sm" id="pp">${escapeHtml(personsLabel)}</div>
            <div class="k" style="margin-top: 7cqw; font-size: 2.6cqw; color: var(--deep);">TAP THE SEAL TO OPEN</div>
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
      <button type="button" class="t05-dock-btn" id="t05-dock-music" aria-label="Toggle Wedding Music">
        <span class="t05-dock-icon" id="t05-music-icon">🎵</span>
        <span id="t05-music-label">MUSIC</span>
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
  if (!root) return;

  const st = root.querySelector('#st');
  const scroller = root.querySelector('#scroller');
  const cvr = root.querySelector('#cv');
  const sealBtn = root.querySelector('#sl');
  const hn = root.querySelector('#hn');
  const dock = root.querySelector('#t05-dock');
  const fx = root.querySelector('#fx');

  // Text fitting to prevent clipping & overlaps
  function fit() {
    root.querySelectorAll('.nm, .cn, #gn').forEach(e => {
      e.style.fontSize = '';
      let s = parseFloat(window.getComputedStyle(e).fontSize);
      const mw = e.parentElement ? e.parentElement.clientWidth * 0.9 : 280;
      while (e.scrollWidth > mw && s > 12) {
        s -= 1;
        e.style.fontSize = s + 'px';
      }
    });

    // Clearance check: Ensure groom name does not overlap the medallion/seam
    const c2 = root.querySelector('#c2');
    const sl = root.querySelector('#sl');
    if (c2 && sl) {
      let s = parseFloat(window.getComputedStyle(c2).fontSize);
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
  const c = fx ? fx.getContext('2d') : null;

  function rs() {
    if (!fx || !st) return;
    const dpr = window.devicePixelRatio || 1;
    fx.width = st.clientWidth * dpr;
    fx.height = st.clientHeight * dpr;
  }
  rs();
  window.addEventListener('resize', rs);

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

  function burst(n) {
    if (!fx) return;
    for (let i = 0; i < n; i++) {
      sp(Math.random() * fx.width, fx.height * (0.45 + Math.random() * 0.1), true);
    }
  }

  function lp() {
    if (!c || !fx) return;
    const dpr = window.devicePixelRatio || 1;
    c.clearRect(0, 0, fx.width, fx.height);

    if (P.length < 45 && Math.random() < 0.3) {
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
      ctxFill(p, g);
    });

    animId = requestAnimationFrame(lp);
  }

  function ctxFill(p, g) {
    const dpr = window.devicePixelRatio || 1;
    c.fillStyle = g;
    c.beginPath();
    c.arc(p.x, p.y, p.r * 4 * dpr, 0, Math.PI * 2);
    c.fill();
  }
  lp();

  // 2. Open Invitation (Exact Pari & Param 3D split animation)
  let opened = 0;
  function open() {
    if (opened || !cvr) return;
    opened = 1;
    cvr.classList.add('o');
    burst(90);

    setTimeout(() => {
      const p1 = root.querySelector('#p1');
      if (p1) p1.classList.add('vis');
    }, 1100);

    setTimeout(() => burst(50), 1500);

    setTimeout(() => {
      cvr.style.display = 'none';
      if (scroller) scroller.classList.add('on');
      if (hn) hn.style.opacity = '1';
      if (dock) dock.classList.remove('dock-hidden');
      fit();
      si();
    }, 3300);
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

  function si() {
    if (!sc || !cvScratch) return;
    const r = sc.getBoundingClientRect();
    const d = window.devicePixelRatio || 1;
    cvScratch.width = r.width * d;
    cvScratch.height = r.height * d;
    sx = cvScratch.getContext('2d');
    if (!sx) return;
    sx.scale(d, d);

    const w = r.width, hh = r.height;
    const g = sx.createLinearGradient(0, 0, w, hh);
    ['#b8862b', '#fff0b0', '#c9972f', '#f6dc8a', '#9a6d18'].forEach((col, idx) => g.addColorStop(idx / 4, col));
    sx.fillStyle = g;
    sx.fillRect(0, 0, w, hh);

    sx.fillStyle = '#5b3d08';
    sx.font = `600 ${w * 0.06}px Cinzel, serif`;
    sx.textAlign = 'center';
    sx.textBaseline = 'middle';
    sx.fillText('✦ SCRATCH HERE ✦', w / 2, hh / 2);
  }

  function sw(e) {
    if (!dn || rvl || !sx || !cvScratch) return;
    const r = cvScratch.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);

    sx.globalCompositeOperation = 'destination-out';
    sx.beginPath();
    sx.arc(clientX - r.left, clientY - r.top, r.width * 0.065, 0, Math.PI * 2);
    sx.fill();
    chk();
  }

  let ct = 0;
  function chk() {
    if (rvl || !sx || !cvScratch) return;
    if (++ct % 4 !== 0) return;
    try {
      const d = sx.getImageData(0, 0, cvScratch.width, cvScratch.height).data;
      let cCount = 0, nCount = 0;
      for (let i = 3; i < d.length; i += 160) {
        nCount++;
        if (!d[i]) cCount++;
      }
      if (cCount / nCount > 0.25) {
        revealSacredDate();
      }
    } catch (_) {}
  }

  if (cvScratch) {
    cvScratch.onpointerdown = e => {
      dn = 1;
      try { cvScratch.setPointerCapture(e.pointerId); } catch (_) {}
      sw(e);
    };
    cvScratch.onpointermove = sw;
    cvScratch.onpointerup = () => { dn = 0; };
  }

  // Direct tap / click on scratch box to reveal easily on mobile
  if (sc) {
    sc.addEventListener('click', () => {
      revealSacredDate();
    });
  }

  // 4. Live Countdown Ticker
  const targetT = new Date(wedding.event_date || wedding.date || '2027-02-20T19:00:00').getTime();
  const cDays = root.querySelector('#cd-days');
  const cHours = root.querySelector('#cd-hours');
  const cMins = root.querySelector('#cd-mins');
  const cSecs = root.querySelector('#cd-secs');

  function tick() {
    let s = Math.max(0, Math.floor((targetT - Date.now()) / 1000));
    const z = x => String(x).padStart(2, '0');
    if (cDays) cDays.textContent = z(Math.floor(s / 86400));
    if (cHours) cHours.textContent = z(Math.floor((s % 86400) / 3600));
    if (cMins) cMins.textContent = z(Math.floor((s % 3600) / 60));
    if (cSecs) cSecs.textContent = z(s % 60);
  }
  tick();
  const tickInterval = setInterval(tick, 1000);

  // 5. Scroll Visibility & Intersection Observer
  if (scroller) {
    scroller.onscroll = () => {
      if (hn) hn.style.opacity = scroller.scrollTop < scroller.clientHeight * 0.2 ? '1' : '0';
    };
  }

  const p2 = root.querySelector('#p2');
  const p3 = root.querySelector('#p3');
  const p4 = root.querySelector('#p4');
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (e.isIntersecting && opened) {
        e.target.classList.add('vis');
      }
    });
  }, { root: scroller, threshold: 0.3 });
  [p2, p3, p4].forEach(x => { if (x) io.observe(x); });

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

  // 8. Music Toggle
  const dockMusic = root.querySelector('#t05-dock-music');
  if (dockMusic) {
    dockMusic.addEventListener('click', () => {
      const globalMusicBtn = document.getElementById('royalDockMusic');
      if (globalMusicBtn) {
        globalMusicBtn.click();
      } else if (window.__AudioController && typeof window.__AudioController.togglePlay === 'function') {
        window.__AudioController.togglePlay();
      }
    });
  }

  // 9. Initial Text Fit
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { fit(); si(); });
  } else {
    setTimeout(() => { fit(); si(); }, 200);
  }
  window.addEventListener('resize', () => { fit(); si(); });

  // Cleanup helper on unmount
  return () => {
    if (animId) cancelAnimationFrame(animId);
    clearInterval(tickInterval);
    io.disconnect();
    window.removeEventListener('resize', rs);
  };
}
