/**
 * Template-05: Royal Emerald & Gold Wax-Seal Palace Wedding Invitation
 * Redesigned with authentic heritage luxury, split-envelope entrance, animated jhumars,
 * scratch-to-reveal muhurat, live countdown, calendar, redesigned large event cards with photos,
 * floating bottom navigation dock, and 100% mobile optimization under 200 KB.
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

  // Wax seal monogram initials
  const bInitial = (brideName.trim()[0] || 'P').toUpperCase();
  const gInitial = (groomName.trim()[0] || 'P').toUpperCase();
  const sealMonogram = `${bInitial} &amp; ${gInitial}`;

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
@property --a { syntax: '<angle>'; initial-value: 0deg; inherits: false; }

:root {
  --t05-gold: #d9a93f;
  --t05-gold-bright: #fff0b0;
  --t05-gold-rich: #c9972f;
  --t05-deep: #0e3b26;
  --t05-deep-rich: #06180f;
  --t05-ink: #5b3d08;
  --t05-cover-bg: url('assets/template-05-cover.webp');
  --t05-page-bg: url('assets/template-05-page.webp');
  color-scheme: dark;
}

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
}

.t05-root {
  width: 100%;
  min-height: 100dvh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #03100a;
  overflow: hidden;
  font-family: 'Cormorant Garamond', Georgia, serif;
  color: var(--t05-ink);
  position: relative;
}

.t05-stage {
  position: relative;
  width: min(100vw, 540px);
  height: 100dvh;
  container-type: size;
  overflow: hidden;
  background: #06180f;
  perspective: 150cqw;
}

/* ============================================================
   JHUMAR / CHANDELIER MOVEMENT & LIGHTING ANIMATIONS
   ============================================================ */
.t05-jhumar-lantern {
  position: absolute;
  pointer-events: none;
  z-index: 12;
  transform-origin: top center;
  filter: drop-shadow(0 2px 8px rgba(0,0,0,0.45));
}
.t05-jhumar-lantern.left-top {
  left: 8.7cqw;
  top: 31cqw;
  animation: jhumarSwayL 5.5s ease-in-out infinite alternate;
}
.t05-jhumar-lantern.left-bot {
  left: 4.2cqw;
  top: 68cqw;
  animation: jhumarSwayL 6.2s ease-in-out infinite alternate;
}
.t05-jhumar-lantern.right-top {
  right: 8.7cqw;
  top: 31cqw;
  animation: jhumarSwayR 5.2s ease-in-out infinite alternate;
}
.t05-jhumar-lantern.right-bot {
  right: 4.2cqw;
  top: 68cqw;
  animation: jhumarSwayR 6.5s ease-in-out infinite alternate;
}
.t05-jhumar-lantern.center-top {
  left: 50%;
  top: 15cqw;
  transform: translateX(-50%);
  animation: jhumarBreath 4.8s ease-in-out infinite alternate;
}

/* Golden warm pulsating light aura */
.t05-jhumar-light {
  width: 9cqw;
  height: 9cqw;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 245, 170, 0.95) 0%, rgba(255, 195, 60, 0.65) 40%, rgba(217, 169, 63, 0.25) 65%, transparent 75%);
  mix-blend-mode: screen;
  animation: jhumarFlicker 3s ease-in-out infinite alternate;
  filter: drop-shadow(0 0 1.8cqw rgba(255, 215, 100, 0.85));
}
.t05-jhumar-lantern.left-bot .t05-jhumar-light {
  animation-delay: 0.8s;
}
.t05-jhumar-lantern.right-top .t05-jhumar-light {
  animation-delay: 1.5s;
}
.t05-jhumar-lantern.right-bot .t05-jhumar-light {
  animation-delay: 2.2s;
}
.t05-jhumar-lantern.center-top .t05-jhumar-light {
  width: 14cqw;
  height: 14cqw;
  animation-delay: 0.4s;
}

@keyframes jhumarSwayL {
  0% { transform: rotate(-2.4deg); }
  50% { transform: rotate(1.8deg); }
  100% { transform: rotate(-2.4deg); }
}
@keyframes jhumarSwayR {
  0% { transform: rotate(2.2deg); }
  50% { transform: rotate(-2deg); }
  100% { transform: rotate(2.2deg); }
}
@keyframes jhumarBreath {
  0% { transform: translateX(-50%) scale(0.96); opacity: 0.85; }
  100% { transform: translateX(-50%) scale(1.04); opacity: 1; }
}
@keyframes jhumarFlicker {
  0% { opacity: 0.72; transform: scale(0.92); }
  35% { opacity: 0.95; transform: scale(1.08); }
  60% { opacity: 0.78; transform: scale(0.96); }
  85% { opacity: 1; transform: scale(1.14); }
  100% { opacity: 0.72; transform: scale(0.92); }
}

/* ============================================================
   ENVELOPE COVER & WAX SEAL (Screen 0)
   ============================================================ */
#t05-cv {
  position: absolute;
  inset: 0;
  z-index: 50;
  overflow: hidden;
  transition: opacity 1.2s ease, visibility 1.2s ease;
}
#t05-cv.opened {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

.t05-h {
  position: absolute;
  left: 0;
  right: 0;
  overflow: hidden;
  transition: transform 1.8s cubic-bezier(0.77, 0, 0.175, 1);
  will-change: transform;
}
.t05-h.top-flap {
  top: 0;
  height: 50%;
  transform-origin: top center;
  box-shadow: 0 4px 25px rgba(0,0,0,0.65);
}
.t05-h.bot-flap {
  bottom: 0;
  height: 50%;
  transform-origin: bottom center;
}
#t05-cv.opened .t05-h.top-flap {
  transform: translateY(-102%) scaleY(0.95);
}
#t05-cv.opened .t05-h.bot-flap {
  transform: translateY(102%) scaleY(0.95);
}

.t05-full-bg {
  position: absolute;
  left: 0;
  width: 100cqw;
  height: 150cqw;
  background: var(--t05-cover-bg) center/100% 100% no-repeat;
}
.t05-h.bot-flap .t05-full-bg {
  top: -75cqw;
}

.t05-cover-content {
  position: absolute;
  left: 10cqw;
  right: 10cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.t05-h.top-flap .t05-cover-content {
  top: 25cqw;
  height: 42cqw;
  justify-content: center;
  gap: 1.2cqw;
}
.t05-h.bot-flap .t05-cover-content {
  top: 20cqw;
  gap: 1.6cqw;
}

.t05-seam {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 3px;
  background: linear-gradient(90deg, transparent, rgba(217,169,63,0.8) 20%, #fff 50%, rgba(217,169,63,0.8) 80%, transparent);
  box-shadow: 0 0 10px rgba(255,215,100,0.8);
  z-index: 55;
  transform: translateY(-50%);
  transition: opacity 0.5s ease;
}
#t05-cv.opened .t05-seam {
  opacity: 0;
}

/* WAX SEAL BUTTON - TEXT CENTERED & SMALL IN SIZE */
#t05-sl {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 21cqw;
  height: 21cqw;
  max-width: 110px;
  max-height: 110px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-size: 0;
  line-height: 0;
  color: transparent;
  background: radial-gradient(circle at 35% 35%, #e8a838 0%, #b87214 45%, #683b04 90%);
  box-shadow:
    inset 0 0 0 2px rgba(255, 230, 150, 0.6),
    inset 0 0 12px rgba(0, 0, 0, 0.5),
    0 4px 18px rgba(0, 0, 0, 0.65),
    0 0 28px rgba(217, 169, 63, 0.6);
  transition: transform 0.35s ease, box-shadow 0.35s ease;
  animation: waxPulse 2.6s ease-in-out infinite;
}
.t05-seal-monogram {
  display: block;
  color: var(--t05-gold-bright);
  font: 700 clamp(13px, 4.8cqw, 20px)/1 Cinzel, Georgia, serif;
  letter-spacing: 0.12em;
  text-indent: 0.12em;
  pointer-events: none;
}
#t05-sl:hover, #t05-sl:focus-visible {
  transform: translate(-50%, -50%) scale(1.08);
  box-shadow:
    inset 0 0 0 2.5px rgba(255, 240, 180, 0.8),
    inset 0 0 14px rgba(0, 0, 0, 0.6),
    0 6px 24px rgba(0, 0, 0, 0.8),
    0 0 40px rgba(255, 215, 100, 0.95);
}
@keyframes waxPulse {
  0%, 100% {
    box-shadow:
      inset 0 0 0 2px rgba(255, 230, 150, 0.6),
      0 4px 18px rgba(0, 0, 0, 0.65),
      0 0 24px rgba(217, 169, 63, 0.5);
  }
  50% {
    box-shadow:
      inset 0 0 0 2px rgba(255, 245, 190, 0.8),
      0 6px 24px rgba(0, 0, 0, 0.75),
      0 0 38px rgba(255, 220, 110, 0.9);
  }
}

/* Particles Canvas */
#t05-fx {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 52;
}

/* ============================================================
   INNER SCROLL CONTAINER & PAGES
   ============================================================ */
.t05-scroll {
  position: absolute;
  inset: 0;
  overflow-y: hidden;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
  -ms-overflow-style: none;
  scroll-behavior: smooth;
}
.t05-scroll::-webkit-scrollbar {
  display: none;
}
.t05-scroll.unlocked {
  overflow-y: auto;
}

.t05-page {
  min-height: 100%;
  position: relative;
  scroll-snap-align: start;
  scroll-snap-stop: always;
  background: var(--t05-page-bg) center/100% 100% no-repeat;
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 16cqw 10cqw 20cqw;
}
.t05-page::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  mix-blend-mode: screen;
  background: linear-gradient(110deg, transparent 42%, rgba(255, 236, 170, 0.28) 50%, transparent 58%);
  transform: translateX(-100%);
  animation: pageShimmer 7s ease-in-out infinite;
}
@keyframes pageShimmer {
  0%, 50% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

.t05-inner {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  text-align: center;
  gap: 1.8cqw;
  z-index: 10;
  transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transition: transform 0.25s ease-out;
}
.t05-inner > * {
  opacity: 0;
  transform: translateY(4cqw);
  transition: opacity 0.9s cubic-bezier(0.2, 0.9, 0.2, 1), transform 0.9s cubic-bezier(0.2, 0.9, 0.2, 1);
}
.t05-page.revealed .t05-inner > * {
  opacity: 1;
  transform: none;
}

/* TYPOGRAPHY & MOTIFS */
.t05-k {
  font: 700 clamp(11px, 2.9cqw, 14px)/1.2 Cinzel, Georgia, serif;
  letter-spacing: 0.24em;
  color: var(--t05-ink);
  text-transform: uppercase;
}
.t05-t2 {
  font: 700 clamp(18px, 4.8cqw, 24px)/1.2 Cinzel, Georgia, serif;
  letter-spacing: 0.12em;
  color: var(--t05-deep);
}
.t05-fam {
  font: italic 500 clamp(14px, 4.2cqw, 20px)/1.3 'Cormorant Garamond', Georgia, serif;
  color: var(--t05-ink);
}
.t05-sm {
  font: italic 500 clamp(12px, 3.5cqw, 16px)/1.35 'Cormorant Garamond', Georgia, serif;
  color: #3d2a06;
}
.t05-dv {
  width: 70cqw;
  max-width: 360px;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--t05-gold), transparent);
  position: relative;
  overflow: hidden;
  flex: none;
  margin: 0.6cqw 0;
}
.t05-dv::after {
  content: "";
  position: absolute;
  inset: 0;
  width: 30%;
  background: linear-gradient(90deg, transparent, #fff, transparent);
  animation: dividerShine 3s ease-in-out infinite;
}
@keyframes dividerShine {
  from { transform: translateX(-120%); }
  to { transform: translateX(450%); }
}

.t05-orn {
  font-size: clamp(16px, 4.6cqw, 24px);
  color: var(--t05-gold);
  text-shadow: 0 0 10px rgba(255,200,80,0.8);
  line-height: 1;
}

/* PAGE 1: COUPLE & PARENTS */
.t05-couple-row {
  display: flex;
  width: 100%;
  justify-content: space-around;
  align-items: flex-start;
  gap: 2cqw;
  margin: 1.2cqw 0;
}
.t05-person-col {
  width: 44cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.8cqw;
}

.t05-ring {
  border-radius: 50%;
  padding: 0.9cqw;
  background: conic-gradient(from var(--a), #b8862b, #fff0b0, #b8862b, #8a5f12, #f6dc8a, #b8862b);
  animation: ringRotate 6s linear infinite;
  box-shadow: 0 2cqw 4cqw rgba(0,0,0,0.35), 0 0 3cqw rgba(255,200,80,0.45);
  flex: none;
}
@keyframes ringRotate {
  to { --a: 360deg; }
}

.t05-photo {
  width: clamp(74px, 22cqw, 106px);
  height: clamp(74px, 22cqw, 106px);
  border-radius: 50%;
  background: #f3e3b5 center/cover no-repeat;
  display: grid;
  place-items: center;
  font: 700 clamp(28px, 9cqw, 42px)/1 'Great Vibes', cursive;
  color: var(--t05-deep);
  border: 2px solid rgba(255,245,210,0.8);
}
.t05-name {
  font: 400 clamp(24px, 7.8cqw, 36px)/1.15 'Great Vibes', cursive;
  color: var(--t05-deep);
  white-space: nowrap;
  max-width: 100%;
  filter: drop-shadow(0 1px 2px rgba(217, 169, 63, 0.45));
}
.t05-role-lbl {
  font: 700 clamp(10px, 2.5cqw, 13px)/1 Cinzel, Georgia, serif;
  letter-spacing: 0.2em;
  color: #8c5d19;
  text-transform: uppercase;
}
.t05-parents {
  font: 700 clamp(13px, 3.8cqw, 17px)/1.25 'Cormorant Garamond', Georgia, serif;
  color: #2b1204;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.t05-address {
  font: 600 clamp(11.5px, 3.1cqw, 14.5px)/1.25 'Cormorant Garamond', Georgia, serif;
  color: #4a1c0d;
  max-width: 100%;
  overflow-wrap: anywhere;
}

/* PAGE 2: AUSPICIOUS DATE & SCRATCH CARD */
.t05-sc-box {
  position: relative;
  width: 72cqw;
  max-width: 380px;
  height: 25cqw;
  max-height: 130px;
  border-radius: 2.2cqw;
  background: linear-gradient(#fffaf0, #f6e6bb);
  border: 1.5px solid var(--t05-gold);
  box-shadow: 0 1.5cqw 4cqw rgba(0,0,0,0.25);
  display: grid;
  place-items: center;
  overflow: hidden;
  flex: none;
  margin: 1.2cqw 0;
}
.t05-sc-box canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
  transition: opacity 1s ease;
  cursor: grab;
}
.t05-sc-box.revealed canvas {
  opacity: 0;
  pointer-events: none;
}
.t05-date-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3cqw;
}
.t05-date-info b {
  display: block;
  font: 700 clamp(28px, 9.5cqw, 46px)/1 Cinzel, Georgia, serif;
  color: var(--t05-deep);
}
.t05-date-info span {
  font: 700 clamp(11px, 3cqw, 14px)/1 Cinzel, Georgia, serif;
  letter-spacing: 0.18em;
  color: var(--t05-ink);
}
.t05-date-info i {
  display: block;
  font-style: normal;
  font: 600 clamp(12px, 3.4cqw, 16px)/1.2 'Cormorant Garamond', Georgia, serif;
  color: #3d2a06;
}

.t05-locked-section {
  filter: blur(1cqw);
  opacity: 0.45;
  transition: all 1.2s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.6cqw;
  width: 100%;
}
.t05-locked-section.revealed {
  filter: none;
  opacity: 1;
}

/* Countdown */
.t05-cd-row {
  display: flex;
  justify-content: center;
  gap: 2.2cqw;
}
.t05-cd-card {
  width: 14.5cqw;
  max-width: 72px;
  padding: 1.4cqw 0;
  border-radius: 1.6cqw;
  background: linear-gradient(160deg, #14573a, #07241a);
  border: 1px solid var(--t05-gold);
  color: var(--t05-gold-bright);
  box-shadow: 0 1cqw 2cqw rgba(0,0,0,0.3);
  text-align: center;
}
.t05-cd-card b {
  display: block;
  font: 700 clamp(16px, 4.8cqw, 24px)/1.1 Cinzel, Georgia, serif;
}
.t05-cd-card span {
  font: 600 clamp(9px, 2.2cqw, 11px)/1 Cinzel, Georgia, serif;
  letter-spacing: 0.14em;
  color: #e8c878;
}

/* Calendar */
.t05-cal {
  width: 68cqw;
  max-width: 340px;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  font: 600 clamp(11px, 2.8cqw, 14px) 'Cormorant Garamond', Georgia, serif;
  color: #2b1c04;
  text-align: center;
}
.t05-cal .cal-month {
  grid-column: 1 / 8;
  font: 700 clamp(12px, 3.2cqw, 15px)/1.3 Cinzel, Georgia, serif;
  letter-spacing: 0.16em;
  color: var(--t05-deep);
  margin-bottom: 0.6cqw;
}
.t05-cal span {
  height: clamp(18px, 4cqw, 24px);
  display: grid;
  place-items: center;
}
.t05-cal .cal-active {
  background: radial-gradient(#ffe9a0, #d9a93f);
  border-radius: 50%;
  color: #2b1204;
  font-weight: 700;
  box-shadow: 0 0 2cqw rgba(255, 190, 60, 0.9);
  animation: calGlow 2s ease-in-out infinite;
}
@keyframes calGlow {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.t05-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.8cqw;
  padding: 1.8cqw 5cqw;
  background: linear-gradient(135deg, #d9a93f, #9a6d18);
  border: 1px solid var(--t05-gold-bright);
  border-radius: 5cqw;
  color: #231201;
  font: 700 clamp(11px, 2.8cqw, 14px)/1 Cinzel, Georgia, serif;
  letter-spacing: 0.18em;
  text-decoration: none;
  cursor: pointer;
  box-shadow: 0 1.2cqw 3cqw rgba(0,0,0,0.3);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  margin-top: 0.8cqw;
}
.t05-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 1.8cqw 4cqw rgba(217, 169, 63, 0.5);
}

/* ============================================================
   PAGE 3: WEDDING PROGRAMME - REDESIGNED LARGE CARDS WITH IMAGES
   ============================================================ */
.t05-events-list {
  display: flex;
  flex-direction: column;
  gap: 2.2cqw;
  width: 100%;
  max-width: 440px;
  margin: 1cqw 0;
}

.t05-event-card {
  display: flex;
  align-items: center;
  gap: 3.2cqw;
  padding: 2.2cqw 3.2cqw;
  background: linear-gradient(90deg, rgba(255, 248, 225, 0.82), rgba(255, 255, 255, 0.96));
  border-radius: 2.4cqw;
  border: 1px solid rgba(217, 169, 63, 0.55);
  box-shadow: 0 1.2cqw 3cqw rgba(0,0,0,0.12), inset 0 0 12px rgba(255,245,210,0.5);
  text-align: left;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}
.t05-event-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 2cqw 4cqw rgba(0,0,0,0.18), inset 0 0 16px rgba(255,245,210,0.7);
}

/* Large Event Photo */
.t05-event-photo-wrap {
  flex-shrink: 0;
  width: clamp(58px, 16cqw, 82px);
  height: clamp(58px, 16cqw, 82px);
  border-radius: 50%;
  padding: 0.7cqw;
  background: conic-gradient(from var(--a), #b8862b, #fff0b0, #b8862b, #8a5f12, #f6dc8a, #b8862b);
  animation: ringRotate 6s linear infinite;
  box-shadow: 0 1.5cqw 3cqw rgba(0,0,0,0.25);
}
.t05-event-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  border: 1.5px solid rgba(255,255,255,0.85);
  display: grid;
  place-items: center;
  font: 700 clamp(16px, 4.5cqw, 24px) 'Great Vibes', cursive;
  color: var(--t05-deep);
  background-color: #f3e3b5;
}

.t05-event-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.6cqw;
}
.t05-event-title {
  font: 700 clamp(15px, 4.2cqw, 20px)/1.2 Cinzel, Georgia, serif;
  color: var(--t05-deep);
  letter-spacing: 0.06em;
}
.t05-event-time {
  font: 600 clamp(12px, 3.4cqw, 15px)/1.25 'Cormorant Garamond', Georgia, serif;
  color: #3d2a06;
  display: flex;
  align-items: center;
  gap: 1.2cqw;
}
.t05-event-venue {
  font: 600 clamp(11.5px, 3.2cqw, 14.5px)/1.25 'Cormorant Garamond', Georgia, serif;
  color: #6b4a0e;
}
.t05-event-comment {
  font: italic 500 clamp(11px, 3cqw, 14px)/1.25 'Cormorant Garamond', Georgia, serif;
  color: #4a1c0d;
  padding-top: 0.4cqw;
  border-top: 1px dashed rgba(217, 169, 63, 0.45);
}

/* PAGE 4: THE BANQUET & VENUE */
.t05-banquet-img-box {
  width: 72cqw;
  max-width: 380px;
  height: 28cqw;
  max-height: 150px;
  border-radius: 2.2cqw;
  background: #f3e3b5 center/cover no-repeat;
  border: 1.5px solid var(--t05-gold);
  box-shadow: 0 1.5cqw 4cqw rgba(0,0,0,0.3);
  display: grid;
  place-items: center;
  font-size: clamp(28px, 8cqw, 42px);
  color: var(--t05-gold);
  overflow: hidden;
  margin: 1cqw 0;
}
.t05-signature {
  font: 400 clamp(26px, 8cqw, 38px)/1.2 'Great Vibes', cursive;
  color: var(--t05-deep);
  filter: drop-shadow(0 1px 2px rgba(217, 169, 63, 0.45));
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
  border: 1px solid var(--t05-gold);
  border-radius: 40px;
  box-shadow: 0 6px 25px rgba(0, 0, 0, 0.55), 0 0 15px rgba(217, 169, 63, 0.35);
  transition: opacity 0.4s ease, transform 0.4s ease;
}
.t05-dock.dock-hidden {
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, 20px);
}

/* Suppress internal dock when host royal-dock-wrap is present */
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
  color: var(--t05-gold-bright);
  font: 700 9px/1 Cinzel, Georgia, serif;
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

/* Accessibility utility */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

/* Mobile responsive adjustments */
@media (max-width: 480px) {
  .t05-page {
    padding: 14cqw 7cqw 24cqw;
  }
  .t05-event-card {
    padding: 10px 12px;
    gap: 12px;
  }
  .t05-dock {
    padding: 6px 12px;
    gap: 6px;
  }
  .t05-dock-btn {
    padding: 3px 6px;
    font-size: 8.5px;
  }
}
</style>

<div class="t05-root" id="t05-root">
  <div class="t05-stage" id="t05-stage">

    <!-- Screen 0: Envelope Cover with Animated Jhumars & Gold Wax Seal -->
    <div id="t05-cv" class="t05-screen cover-screen" data-screen="0">
      <!-- Hanging Jhumars on Left, Right & Top Center -->
      <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern left-bot" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern right-bot" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
      <div class="t05-jhumar-lantern center-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

      <!-- Top Flap -->
      <div class="t05-h top-flap">
        <div class="t05-full-bg">
          <div class="t05-cover-content">
            <div class="t05-k">THE WEDDING OF</div>
            <div class="t05-name">${escapeHtml(brideName)}</div>
            <div class="t05-orn" style="font-size: 4cqw;">&amp;</div>
            <div class="t05-name">${escapeHtml(groomName)}</div>
          </div>
        </div>
      </div>

      <!-- Bottom Flap -->
      <div class="t05-h bot-flap">
        <div class="t05-full-bg">
          <div class="t05-cover-content">
            <div class="t05-k">CORDIALLY INVITED</div>
            <div class="t05-name" style="font-size: clamp(20px, 6.5cqw, 32px); color: #2b1204;">${escapeHtml(guestName)}</div>
            <div class="t05-sm">${escapeHtml(personsLabel)}</div>
            <div class="t05-k" style="margin-top: 4cqw; font-size: clamp(10px, 2.6cqw, 13px); color: var(--t05-deep);">TAP THE SEAL TO OPEN</div>
          </div>
        </div>
      </div>

      <div class="t05-seam"></div>

      <!-- Wax Seal Button with Monogram Initials centered and small in size -->
      <button id="t05-sl" type="button" aria-label="Open invitation" data-next>Begin Invitation<span class="t05-seal-monogram">${sealMonogram}</span></button>

      <!-- Golden Particle Canvas -->
      <canvas id="t05-fx"></canvas>
    </div>

    <!-- Scroller Container for Inner Pages -->
    <div class="t05-scroll" id="scroller">

      <!-- Screen 1: The Couple & Parents -->
      <section class="t05-screen t05-page" data-screen="1" id="p1">
        <!-- Living Jhumar Lights -->
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern center-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="t05-inner">
          <div class="t05-k">TWO HEARTS · ONE DESTINY</div>
          <div class="t05-fam">Together with their Families</div>
          <div class="t05-dv"></div>
          <div class="t05-sm">The Journey of Love &amp; Togetherness</div>

          <div class="t05-couple-row">
            <!-- Bride Column -->
            <div class="t05-person-col">
              <div class="t05-ring">
                <div class="t05-photo" style="${bridePhoto ? `background-image: url('${escapeHtml(bridePhoto)}'); color: transparent;` : ''}">
                  ${bridePhoto ? '' : escapeHtml(brideName[0] || 'B')}
                </div>
              </div>
              <div class="t05-name">${escapeHtml(brideName)}</div>
              <div class="t05-role-lbl">D/O</div>
              <div class="t05-parents">${escapeHtml(brideParents || 'Loving Family')}</div>
              <div class="t05-address">${escapeHtml(brideAddress || '')}</div>
            </div>

            <!-- Groom Column -->
            <div class="t05-person-col">
              <div class="t05-ring">
                <div class="t05-photo" style="${groomPhoto ? `background-image: url('${escapeHtml(groomPhoto)}'); color: transparent;` : ''}">
                  ${groomPhoto ? '' : escapeHtml(groomName[0] || 'G')}
                </div>
              </div>
              <div class="t05-name">${escapeHtml(groomName)}</div>
              <div class="t05-role-lbl">S/O</div>
              <div class="t05-parents">${escapeHtml(groomParents || 'Loving Family')}</div>
              <div class="t05-address">${escapeHtml(groomAddress || '')}</div>
            </div>
          </div>

          <div class="t05-dv"></div>
          <div class="t05-orn">❖</div>
          <div class="t05-fam" style="white-space: pre-line;">Two hearts, two families,
one beautiful beginning.</div>
        </div>
      </section>

      <!-- Screen 2: Save the Date, Scratch Reveal, Countdown & Calendar -->
      <section class="t05-screen t05-page" data-screen="2" id="p2">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="t05-inner">
          <div class="t05-k">AUSPICIOUS WEDDING MUHURAT</div>
          <div class="t05-t2">The Sacred Wedding Date</div>
          <div class="t05-sm" style="max-width: 320px;">Scratch below to reveal our sacred wedding date, followed by live countdown &amp; calendar</div>

          <!-- Scratch Card -->
          <div class="t05-sc-box" id="t05-sc-box">
            <div class="t05-date-info">
              <span>${escapeHtml(dayOfWeek)}</span>
              <b>${escapeHtml(dayNum)}</b>
              <span>${escapeHtml(monthYear)}</span>
              <i>${escapeHtml(timeFormatted)}</i>
            </div>
            <canvas id="t05-sc-canvas"></canvas>
          </div>

          <!-- Locked section revealed after scratching -->
          <div class="t05-locked-section" id="t05-locked">
            <!-- Countdown -->
            <div class="t05-cd-row" id="t05-countdown">
              <div class="t05-cd-card"><b id="t05-cd-days">00</b><span>DAYS</span></div>
              <div class="t05-cd-card"><b id="t05-cd-hours">00</b><span>HOURS</span></div>
              <div class="t05-cd-card"><b id="t05-cd-mins">00</b><span>MINS</span></div>
              <div class="t05-cd-card"><b id="t05-cd-secs">00</b><span>SECS</span></div>
            </div>

            <!-- Calendar -->
            <div class="t05-cal" id="t05-calendar">
              <div class="cal-month">${escapeHtml(monthYear)}</div>
              <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
              ${generateCalendarDays(dateObj)}
            </div>

            <!-- Add to Google Calendar -->
            <a class="t05-btn" target="_blank" rel="noopener"
               href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${brideName} & ${groomName} Wedding`)}&dates=${formatGoogleCalendarDates(dateObj)}&location=${encodeURIComponent(venueName + ', ' + venueAddress)}">
              ✦ SAVE THE DATE ✦
            </a>
          </div>
        </div>
      </section>

      <!-- Screen 3: Wedding Programme - Redesigned with large event images -->
      <section class="t05-screen t05-page" data-screen="3" id="p3">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="t05-inner">
          <div class="t05-k">WEDDING PROGRAMME</div>
          <div class="t05-fam">Sacred Ceremonies &amp; Celebrations</div>
          <div class="t05-dv"></div>

          <div class="t05-events-list">
            ${normalizedEvents.map(ev => `
              <div class="t05-event-card">
                <div class="t05-event-photo-wrap">
                  <div class="t05-event-img" style="background-image: url('${escapeHtml(ev.photo)}');"></div>
                </div>
                <div class="t05-event-details">
                  <div class="t05-event-title">${escapeHtml(ev.name)}</div>
                  <div class="t05-event-time">🗓 ${escapeHtml(ev.timing)}</div>
                  ${ev.venue ? `<div class="t05-event-venue">📍 ${escapeHtml(ev.venue)}</div>` : ''}
                  ${ev.comment ? `<div class="t05-event-comment">“${escapeHtml(ev.comment)}”</div>` : ''}
                </div>
              </div>
            `).join('')}
          </div>

          <div class="t05-dv"></div>
        </div>
      </section>

      <!-- Screen 4: The Banquet & Family -->
      <section class="t05-screen t05-page" data-screen="4" id="p4" data-step="4">
        <div class="t05-jhumar-lantern left-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>
        <div class="t05-jhumar-lantern right-top" aria-hidden="true"><div class="t05-jhumar-light"></div></div>

        <div class="t05-inner">
          <div class="t05-k">THE BANQUET</div>
          <div class="t05-dv"></div>

          <div class="t05-banquet-img-box" style="${venuePhoto ? `background-image: url('${escapeHtml(venuePhoto)}'); color: transparent;` : ''}">
            ${venuePhoto ? '' : '✦ 🏰 ✦'}
          </div>

          <div class="t05-t2" style="font-size: clamp(16px, 4.4cqw, 22px);">${escapeHtml(venueName)}</div>
          <div class="t05-sm">${escapeHtml(venueAddress)}</div>

          <a class="t05-btn" target="_blank" rel="noopener" href="${escapeHtml(mapUrl)}">
            📍 VIEW LOCATION
          </a>

          <div class="t05-dv"></div>
          <div class="t05-fam">With love, affection, and best wishes,</div>
          <div class="t05-signature">The ${escapeHtml(brideName)} &amp; ${escapeHtml(groomName)} Families</div>
        </div>
      </section>

    </div>

    <!-- Floating Button Navigation Dock (Visible when opened & outside host dock) -->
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
    html += `<span class="${d === targetDay ? 'cal-active' : ''}">${d}</span>`;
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

  const stage = root.querySelector('#t05-stage');
  const scroller = root.querySelector('#scroller');
  const cover = root.querySelector('#t05-cv');
  const sealBtn = root.querySelector('#t05-sl');
  const dock = root.querySelector('#t05-dock');
  const fx = root.querySelector('#t05-fx');

  // 1. Golden Particles Engine
  let particles = [];
  let animId = null;
  const ctx = fx ? fx.getContext('2d') : null;

  function resizeFx() {
    if (!fx || !stage) return;
    const dpr = window.devicePixelRatio || 1;
    fx.width = stage.clientWidth * dpr;
    fx.height = stage.clientHeight * dpr;
  }
  resizeFx();
  window.addEventListener('resize', resizeFx);

  function spawnParticle(x, y, isBurst = false) {
    if (!fx) return;
    particles.push({
      x,
      y,
      r: Math.random() * 2.5 + 0.6,
      vx: (Math.random() - 0.5) * (isBurst ? 4.5 : 0.4),
      vy: -Math.random() * (isBurst ? 4.5 : 0.8) - 0.2,
      life: 1,
      decay: Math.random() * 0.005 + 0.003
    });
  }

  function burst(count = 70) {
    if (!fx) return;
    for (let i = 0; i < count; i++) {
      spawnParticle(Math.random() * fx.width, fx.height * (0.45 + Math.random() * 0.15), true);
    }
  }

  function loopParticles() {
    if (!ctx || !fx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, fx.width, fx.height);

    if (particles.length < 40 && Math.random() < 0.3) {
      spawnParticle(Math.random() * fx.width, fx.height + 5);
    }

    particles = particles.filter(p => p.life > 0 && p.y > -10);
    particles.forEach(p => {
      p.x += p.vx + Math.sin(p.y / 40) * 0.3;
      p.y += p.vy * dpr;
      p.life -= p.decay;

      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4 * dpr);
      g.addColorStop(0, `rgba(255, 235, 160, ${p.life})`);
      g.addColorStop(1, 'rgba(255, 190, 70, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 4 * dpr, 0, Math.PI * 2);
      ctx.fill();
    });

    animId = requestAnimationFrame(loopParticles);
  }
  loopParticles();

  // 2. Open Invitation Wax Seal Handler
  let isOpened = false;
  function openEnvelope() {
    if (isOpened || !cover) return;
    isOpened = true;
    cover.classList.add('opened');
    burst(90);

    setTimeout(() => {
      const p1 = root.querySelector('#p1');
      if (p1) p1.classList.add('revealed');
    }, 900);

    setTimeout(() => {
      burst(60);
    }, 1400);

    setTimeout(() => {
      if (scroller) scroller.classList.add('unlocked');
      if (dock) dock.classList.remove('dock-hidden');
      initScratchCard();
    }, 2200);
  }

  if (sealBtn) {
    sealBtn.addEventListener('click', openEnvelope);
  }

  // 3. Scratch to Reveal Sacred Wedding Date
  const scBox = root.querySelector('#t05-sc-box');
  const scCanvas = root.querySelector('#t05-sc-canvas');
  const lockedSec = root.querySelector('#t05-locked');
  let scratchInited = false;

  function initScratchCard() {
    if (scratchInited || !scCanvas || !scBox) return;
    scratchInited = true;

    const r = scBox.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    scCanvas.width = r.width * dpr;
    scCanvas.height = r.height * dpr;

    const sCtx = scCanvas.getContext('2d');
    if (!sCtx) return;
    sCtx.scale(dpr, dpr);

    const w = r.width;
    const h = r.height;
    const g = sCtx.createLinearGradient(0, 0, w, h);
    ['#b8862b', '#fff0b0', '#c9972f', '#f6dc8a', '#9a6d18'].forEach((c, idx) => g.addColorStop(idx / 4, c));
    sCtx.fillStyle = g;
    sCtx.fillRect(0, 0, w, h);

    sCtx.fillStyle = '#5b3d08';
    sCtx.font = `700 ${Math.round(w * 0.055)}px Cinzel, serif`;
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText('✦ SCRATCH HERE ✦', w / 2, h / 2);

    let isScratching = false;
    let isRevealed = false;
    let scratchCount = 0;

    function scratch(e) {
      if (!isScratching || isRevealed) return;
      const rect = scCanvas.getBoundingClientRect();
      const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
      const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);

      sCtx.globalCompositeOperation = 'destination-out';
      sCtx.beginPath();
      sCtx.arc(clientX - rect.left, clientY - rect.top, rect.width * 0.075, 0, Math.PI * 2);
      sCtx.fill();

      if (++scratchCount % 5 === 0) {
        checkReveal();
      }
    }

    function checkReveal() {
      if (isRevealed) return;
      try {
        const imgData = sCtx.getImageData(0, 0, scCanvas.width, scCanvas.height).data;
        let cleared = 0;
        let total = 0;
        for (let i = 3; i < imgData.length; i += 160) {
          total++;
          if (!imgData[i]) cleared++;
        }
        if (cleared / total > 0.38) {
          isRevealed = true;
          scBox.classList.add('revealed');
          if (lockedSec) lockedSec.classList.add('revealed');
          burst(75);
        }
      } catch (_) {}
    }

    scCanvas.addEventListener('pointerdown', e => {
      isScratching = true;
      try { scCanvas.setPointerCapture(e.pointerId); } catch (_) {}
      scratch(e);
    });
    scCanvas.addEventListener('pointermove', scratch);
    scCanvas.addEventListener('pointerup', () => { isScratching = false; });
  }

  // 4. Live Countdown Ticker
  const targetTime = new Date(wedding.event_date || wedding.date || '2027-02-20T19:00:00').getTime();
  const daysEl = root.querySelector('#t05-cd-days');
  const hoursEl = root.querySelector('#t05-cd-hours');
  const minsEl = root.querySelector('#t05-cd-mins');
  const secsEl = root.querySelector('#t05-cd-secs');

  function updateCountdown() {
    const now = Date.now();
    let diff = Math.max(0, Math.floor((targetTime - now) / 1000));
    const d = Math.floor(diff / 86400);
    diff %= 86400;
    const hr = Math.floor(diff / 3600);
    diff %= 3600;
    const m = Math.floor(diff / 60);
    const s = diff % 60;

    const pad = n => String(n).padStart(2, '0');
    if (daysEl) daysEl.textContent = pad(d);
    if (hoursEl) hoursEl.textContent = pad(hr);
    if (minsEl) minsEl.textContent = pad(m);
    if (secsEl) secsEl.textContent = pad(s);
  }
  updateCountdown();
  const cdInterval = setInterval(updateCountdown, 1000);

  // 5. Scroll Observer for inner pages
  const pages = root.querySelectorAll('.t05-page');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
      }
    });
  }, { threshold: 0.35 });
  pages.forEach(p => observer.observe(p));

  // 6. Navigation Dock Smooth Scroll
  function scrollToTarget(el) {
    if (!el || !scroller) return;
    scroller.scrollTo({ top: el.offsetTop, behavior: 'smooth' });
  }

  root.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetKey = btn.getAttribute('data-nav');
      if (targetKey === 'dates') {
        scrollToTarget(root.querySelector('#p2'));
      } else if (targetKey === 'couple') {
        scrollToTarget(root.querySelector('#p1'));
      } else if (targetKey === 'events') {
        scrollToTarget(root.querySelector('#p3'));
      } else if (targetKey === 'venue') {
        scrollToTarget(root.querySelector('#p4'));
      }
    });
  });

  const restartBtn = root.querySelector('[data-restart]');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 7. Music Toggle Integration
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

  // 8. Dynamic 3D Stage Tilt
  if (stage) {
    stage.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const rect = stage.getBoundingClientRect();
      const xRatio = (e.clientX - rect.left) / rect.width - 0.5;
      const yRatio = (e.clientY - rect.top) / rect.height - 0.5;
      stage.style.setProperty('--ry', `${xRatio * 7}deg`);
      stage.style.setProperty('--rx', `${-yRatio * 5}deg`);
    });
  }

  // Cleanup helper on unmount
  return () => {
    if (animId) cancelAnimationFrame(animId);
    clearInterval(cdInterval);
    observer.disconnect();
    window.removeEventListener('resize', resizeFx);
  };
}
