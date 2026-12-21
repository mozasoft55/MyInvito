/* ==========================================================================
   Royal Palace & Eternal Vow — Wedding Invitation (template 08)
   Standalone 3D starry palace door entrance with glowing lamps, phuljhari &
   fireworks, unified Ram-Sita blessing + dual couple portraits, scroll-synced
   ring ceremony, interactive petal-pile Save-the-Date + royal countdown,
   sequential unrolling programme scrolls, venue, RSVP, and Prime eCard footer.

   Contract:
     export default function render({ guest, wedding, events }) -> html string
     export function mount(root, { guest, wedding, events }) -> cleanup()
   ========================================================================== */
import { PRIME_FOOTER_CSS, renderPrimeFooter } from './promo-footer.js';
import { computeNameScale, getCoupleNameAttrs, bindCoupleNameFit } from './couple-layout.js';
import { getEventImage } from '../onboarding-core.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const clean = v => String(v ?? '').trim();
const safeUrl = u => (/^https?:\/\/[^\s'"<>]+$/i.test(clean(u)) ? esc(clean(u)) : '');
const safeAudioUrl = u => {
  const s = clean(u);
  if (!s || /^(javascript|vbscript):/i.test(s)) return '';
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|data:audio\/|music\/|user-music\/|[a-z0-9_.-]+\.(?:mp3|m4a|ogg|wav|aac))/i.test(s)) return esc(s);
  return '';
};
const safeImg = u => {
  const s = clean(u).replace(/['"<>`;\r\n]/g, '');
  if (!s) return '';
  if (/^https?:\/\/[^\s'"<>]+$/i.test(s)) return s;
  if (/^blob:[^\s'"<>]+$/i.test(s)) return s;
  if (/^\.?\/?assets\/[^\s'"<>]+$/i.test(s)) return s;
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,/i.test(s)) return s;
  return '';
};
const getStoredPhoto = k => {
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
      const v = localStorage.getItem(k);
      if (v) return safeImg(v);
    }
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.getItem === 'function') {
      const v = sessionStorage.getItem(k);
      if (v) return safeImg(v);
    }
  } catch { return ''; }
  return '';
};
const lines = s => String(s ?? '').split(/[;\n]/).map(x => x.trim()).filter(Boolean);
const pad = n => String(n).padStart(2, '0');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Great+Vibes&family=Cinzel:wght@500;700&display=swap';

function dparts(v) {
  const raw = clean(v).replace(/^[A-Za-z]+,\s*/, '');
  let m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/), y, mo, d;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = raw.match(/^(\d{1,2})[\s/-]+([A-Za-z]{3,9})[\s/-]+(\d{4})$/))) {
    mo = MONTHS.findIndex(n => n.slice(0, 3).toLowerCase() === m[2].slice(0, 3).toLowerCase()) + 1; [y, d] = [+m[3], +m[1]];
  } else if ((m = raw.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/))) {
    mo = MONTHS.findIndex(n => n.slice(0, 3).toLowerCase() === m[1].slice(0, 3).toLowerCase()) + 1; [y, d] = [+m[3], +m[2]];
  } else if ((m = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/))) [y, mo, d] = [+m[3], +m[2], +m[1]];
  else return null;
  if (!mo) return null;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? { y, mo, d } : null;
}
const weekday = p => DAYS[new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay()];
const longDate = p => `${pad(p.d)} ${MONTHS[p.mo - 1]} ${p.y}`;
const shortDate = p => `${pad(p.d)} ${MONTHS[p.mo - 1].slice(0, 3)} ${p.y}`;

function fmtTime(v) {
  const raw = clean(v);
  if (!raw) return '';
  if (/T/.test(raw)) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).replace(/\b(am|pm)\b/i, s => s.toUpperCase());
  }
  const m = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/);
  if (m) {
    let h = +m[1];
    const mer = m[3] ? m[3].toUpperCase() : (h >= 12 ? 'PM' : 'AM');
    if (!m[3]) h = h % 12 || 12;
    return `${h}:${m[2]} ${mer}`;
  }
  return raw;
}

function parseWhen(dv, tv, offset = '+05:30') {
  const d = dparts(dv);
  if (!d) return null;
  const rt = clean(tv);
  const t = rt.match(/^(\d{1,2})(?::([0-5]\d))?(?::[0-5]\d)?\s*([AaPp][Mm])?$/);
  if (rt && !t) return null;
  let h = t ? +t[1] : 0;
  const mi = t ? +(t[2] || 0) : 0;
  const mer = t && t[3] ? t[3].toUpperCase() : '';
  if (mer === 'PM' && h !== 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  if (h > 23) return null;
  const ts = Date.parse(`${d.y}-${pad(d.mo)}-${pad(d.d)}T${pad(h)}:${pad(mi)}:00${offset}`);
  return Number.isNaN(ts) ? null : ts;
}

function buildCalendarHtml(day) {
  if (!day) return '';
  const heads = 'SMTWTFS'.split('').map(d => `<span class="t8-ch">${d}</span>`).join('');
  const firstDow = new Date(Date.UTC(day.y, day.mo - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(day.y, day.mo, 0)).getUTCDate();
  let cells = heads + '<span></span>'.repeat(firstDow);
  for (let i = 1; i <= daysInMonth; i++) {
    cells += i === day.d
      ? `<span class="t8-con"><svg aria-hidden="true"><use href="#t8-fl"/></svg>${i}</span>`
      : `<span>${i}</span>`;
  }
  return cells;
}

function getEventThumb(ev) {
  const custom = safeImg(ev?.photo || ev?.photo_url || ev?.event_photo || ev?.image || ev?.image_url);
  if (custom) return custom;
  const fn = getEventImage(clean(ev?.event_name || ev?.name || ''));
  return `./assets/${fn || 'reception.webp'}`;
}

const PRESETS = {
  maroon: { wine: '#5d002b', wineD: '#2a0508', red: '#a80f25', gold: '#d4a347' },
  royal: { wine: '#5d002b', wineD: '#2a0508', red: '#a80f25', gold: '#d4a347' },
  emerald: { wine: '#0b3828', wineD: '#051a13', red: '#145a41', gold: '#d4af37' },
  navy: { wine: '#0c1d45', wineD: '#050c20', red: '#1a356e', gold: '#dfb85f' },
  rose: { wine: '#5c1430', wineD: '#250714', red: '#8f244c', gold: '#e4b67a' }
};

const safeCssColor = v => (/^#[0-9a-f]{3,8}$|^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(clean(v)) ? clean(v) : '');
function themeVars(w) {
  const k = String(w?.theme || w?.theme_name || 'maroon').toLowerCase();
  const p = PRESETS[k] || PRESETS.maroon;
  const tc = w?.theme_colors && typeof w.theme_colors === 'object' ? w.theme_colors : {};
  return `--t8-wine:${safeCssColor(tc.primary) || p.wine};--t8-wined:${safeCssColor(tc.primary_dark) || p.wineD};--t8-red:${p.red};--t8-gold:${safeCssColor(tc.accent) || p.gold}`;
}

const MARIGOLD_GARLAND = `url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2246%22 height=%2246%22 viewBox=%220 0 46 46%22%3E%3Cpath d=%22M0 4Q23 16 46 4%22 stroke=%22%237a4d10%22 stroke-width=%221.5%22 fill=%22none%22/%3E%3Cg transform=%22translate(23 22)%22%3E%3Cellipse cy=%22-9%22 rx=%224%22 ry=%227%22 fill=%22%23e8891a%22/%3E%3Cellipse cy=%22-9%22 rx=%224%22 ry=%227%22 fill=%22%23e8891a%22 transform=%22rotate(45)%22/%3E%3Cellipse cy=%22-9%22 rx=%224%22 ry=%227%22 fill=%22%23e8891a%22 transform=%22rotate(90)%22/%3E%3Cellipse cy=%22-9%22 rx=%224%22 ry=%227%22 fill=%22%23e8891a%22 transform=%22rotate(135)%22/%3E%3Cellipse cy=%22-9%22 rx=%224%22 ry=%227%22 fill=%22%23e8891a%22 transform=%22rotate(180)%22/%3E%3Cellipse cy=%22-9%22 rx=%224%22 ry=%227%22 fill=%22%23e8891a%22 transform=%22rotate(225)%22/%3E%3Cellipse cy=%22-9%22 rx=%224%22 ry=%227%22 fill=%22%23e8891a%22 transform=%22rotate(270)%22/%3E%3Cellipse cy=%22-9%22 rx=%224%22 ry=%227%22 fill=%22%23e8891a%22 transform=%22rotate(315)%22/%3E%3Ccircle r=%225%22 fill=%22%23f7b733%22/%3E%3Ccircle r=%222.5%22 fill=%22%23b8460f%22/%3E%3C/g%3E%3C/svg%3E")`;

const STYLE = `
.t8{--t8-wine:#5d002b;--t8-wined:#2a0508;--t8-red:#a80f25;--t8-gold:#d4a347;--t8-ivory:#fbf0dc;--t8-ink:#2a0a0e;--t8-cream:#f6e7c8;
  position:relative;width:100%;max-width:100%;overflow-x:clip;background:var(--t8-wine);color:var(--t8-ivory);
  font:500 17px/1.45 'Cormorant Garamond',Georgia,serif;-webkit-font-smoothing:antialiased;padding-bottom:calc(88px + env(safe-area-inset-bottom,0px))}
.t8 *,.t8 *:before,.t8 *:after{box-sizing:border-box}
.t8 h1,.t8 h2,.t8 h3,.t8 p{margin:0}
.t8 h1,.t8 h2,.t8 h3{font-weight:700;line-height:1.15}
.t8.t8-locked{height:100vh;height:100dvh;max-height:100dvh;overflow:hidden}
.t8-wrap{max-width:760px;margin:0 auto;padding:0 16px}
.t8-cv{background-size:cover;background-position:center}

/* 1. Template-13 3D Palace Door Entrance (Starry Night, Lamps, Phuljhari & Welcome Board) */
.t8-gate{position:fixed;inset:0;z-index:9999;display:flex;justify-content:center;padding-bottom:env(safe-area-inset-bottom,0px);background:#050a1c;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;touch-action:none;transition:background 2.2s ease}
.t8-gate.t8-frame-out{background:rgba(5,10,28,0)}
.t8-cover-loader{position:absolute;inset:0;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 35%,#3a040d 0%,#120104 100%);transition:opacity .38s ease,visibility .38s;pointer-events:none}
.t8-gate.t8-ready .t8-cover-loader{opacity:0;visibility:hidden}
.t8-cover-ring{width:54px;height:54px;border-radius:50%;border:1.5px solid rgba(212,175,55,.22);border-top-color:#d4af37;border-bottom-color:#ecc880;animation:t8Spin 1.1s linear infinite}
.t8-cover-txt{margin-top:16px;font:700 10.5px/1.3 'Cinzel',serif;letter-spacing:.26em;text-transform:uppercase;color:#f0cf78}
@keyframes t8Spin{to{transform:rotate(360deg)}}
.t8-intro-box,.t8-intro-box *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.t8-intro-box{position:relative;width:100%;max-width:480px;height:100%;height:100dvh;overflow:hidden;container-type:size;font-family:'Cormorant Garamond',Georgia,serif}
.t8-scene,.t8-frame-wrap,.t8-door-gate,.t8-txt{position:absolute;inset:0}
.t8-scene{opacity:0;transition:opacity .4s ease}
.t8-gate.t8-ready .t8-scene{opacity:1}
.t8-layer{position:absolute;inset:0;background:url('./assets/t8-cover.webp') center/100% 100% no-repeat}
.t8-gate.t8-frame-out .t8-frame-wrap{opacity:0;transition:opacity 3.6s ease-in-out}
.t8-door-gate{perspective:120cqw;perspective-origin:50% 50%}
.t8-leaf{will-change:transform}.t8-leaf-l{transform-origin:21.4% 50%}.t8-leaf-r{transform-origin:79.4% 50%}
.t8-gate.t8-doors-open .t8-leaf-l{animation:t8SwL 7s cubic-bezier(.42,.05,.4,1) forwards}
.t8-gate.t8-doors-open .t8-leaf-r{animation:t8SwR 7s cubic-bezier(.42,.05,.4,1) forwards}
@keyframes t8SwL{from{transform:rotateY(0);filter:brightness(1)}to{transform:rotateY(100deg);filter:brightness(.45)}}
@keyframes t8SwR{from{transform:rotateY(0);filter:brightness(1)}to{transform:rotateY(-100deg);filter:brightness(.45)}}
.t8-gate.t8-leaf-out .t8-leaf{opacity:0;transition:opacity 1.2s ease}
.t8-glow{position:absolute;border-radius:50%;pointer-events:none;mix-blend-mode:screen;opacity:0;background:radial-gradient(circle,rgba(255,244,196,1) 0%,rgba(255,206,96,.78) 20%,rgba(255,160,50,.36) 46%,rgba(255,130,30,0) 70%);transition:opacity 1.3s ease}
.t8-glow.on{opacity:1;animation:t8Flick 2.3s ease-in-out infinite alternate}
@keyframes t8Flick{0%{opacity:.82;transform:translate(-50%,-50%) scale(.97)}45%{opacity:1;transform:translate(-50%,-50%) scale(1.04)}100%{opacity:.9;transform:translate(-50%,-50%) scale(1)}}
.t8-txt{transition:opacity .8s ease;pointer-events:none}
.t8-gate.t8-t-out .t8-txt{opacity:0}
.t8-gold-txt{background:linear-gradient(180deg,#fffbe8 0%,#ffe9a6 52%,#f0c35c 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 .3cqw .3cqw rgba(30,0,0,.8))}
.t8-plate{position:absolute;display:flex;align-items:center;justify-content:center;white-space:nowrap;font:700 3cqw 'Cinzel',serif;letter-spacing:.16em;text-indent:.16em}
.t8-board{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:.35cqw}
.t8-board>*{width:100%;display:flex;align-items:center;justify-content:center;white-space:nowrap}
.t8-l-sm{font-family:'Cinzel',serif;font-weight:800;font-size:2.65cqw;letter-spacing:.15em;text-indent:.15em;color:#5a3806;margin:.3cqw 0}
.t8-l-nm{font-family:'Great Vibes',cursive;font-size:9.6cqw;font-weight:700;line-height:1.14;padding-top:.25cqw;color:#7a1220;text-shadow:0 .25cqw 0 rgba(255,238,196,.95)}
.t8-l-gst{font-family:'Cormorant Garamond',serif;font-weight:800;font-size:7.3cqw;line-height:1.08;color:#2b1204;margin-top:.35cqw;text-shadow:0 .15em .35em rgba(255,245,210,.95),0 0 .8em rgba(255,220,140,.8),0 .05em .1em rgba(40,15,0,.4)}
.t8-l-prs{width:auto!important;display:inline-flex;font-family:'Cinzel',serif;font-weight:700;font-size:clamp(11px,3.1cqw,13.5px);line-height:1.15;letter-spacing:.08em;color:#5c101b;max-width:92%;margin:.7cqw auto 0;padding:.55cqw 2.4cqw;border-radius:999px;background:linear-gradient(135deg,rgba(122,18,32,.09),rgba(212,163,71,.24));border:.22cqw solid rgba(138,90,20,.45);overflow:hidden;text-overflow:ellipsis}
.t8-obtn{pointer-events:auto;cursor:pointer;outline:none;margin-top:1.5cqw;width:auto!important;padding:1.45cqw 7.4cqw;border-radius:5cqw;font:700 3.7cqw 'Cinzel',serif;letter-spacing:.3em;text-indent:.3em;color:#ffe9a6;border:.32cqw solid #e9c46a;background:linear-gradient(180deg,#a02236 0%,#6e0f20 55%,#4d0a16 100%);animation:t8Pulse 1.9s ease-in-out infinite}
.t8-skip-btn{pointer-events:auto;cursor:pointer;margin-top:.75cqw;background:transparent;border:0;font:700 2.35cqw 'Cinzel',serif;letter-spacing:.2em;color:#7a1220;text-decoration:underline;text-shadow:0 .2cqw .4cqw rgba(255,255,255,.7);width:auto!important}
.t8-tap{pointer-events:auto;cursor:pointer;position:absolute;outline:none;border-radius:6cqw;border:.4cqw solid #e9c46a;font:italic 700 3.1cqw 'Cormorant Garamond',serif;letter-spacing:.03em;color:#ffe9a6;background:linear-gradient(180deg,#8f1a2c,#4d0a16);animation:t8Pulse2 2.6s ease-in-out infinite;white-space:nowrap;display:flex;align-items:center;justify-content:center}
@keyframes t8Pulse{0%,100%{box-shadow:0 .5cqw 1cqw rgba(60,0,0,.5),0 0 1.4cqw .2cqw rgba(255,200,90,.45)}50%{box-shadow:0 .5cqw 1cqw rgba(60,0,0,.5),0 0 4.6cqw 1.3cqw rgba(255,214,110,.95)}}
@keyframes t8Pulse2{0%,100%{box-shadow:0 0 1.2cqw rgba(255,214,110,.3)}50%{box-shadow:0 0 3.8cqw .7cqw rgba(255,226,140,.8)}}
.t8-gate.t8-go .t8-tap,.t8-gate.t8-go .t8-obtn,.t8-gate.t8-go .t8-skip-btn{pointer-events:none;animation:none}
.t8-gate.t8-go .t8-tap{opacity:0;transition:opacity .4s}
.t8-spark{position:absolute;inset:0;width:100%;height:100%;z-index:80;pointer-events:none;mix-blend-mode:screen}
@keyframes t8-bob{50%{transform:translateY(-6px)}}

/* 2. Unified Divine Blessing (Ram-Sita) + Couple Portraits & Details */
.t8-story{background:var(--t8-cream);color:var(--t8-ink)}
.t8-bless{padding:clamp(22px,4.5vh,40px) 12px clamp(24px,4.5vh,36px);display:flex;flex-direction:column;align-items:center}
.t8-bless-card{position:relative;width:min(94vw,460px);border-radius:16px;overflow:hidden;background:linear-gradient(180deg,#f7e5c3,#f4dcb4);border:2px solid rgba(212,163,71,.78);box-shadow:0 16px 36px rgba(42,10,14,.2)}
.t8-bless-art{position:relative;width:100%;aspect-ratio:100/77;background-color:#ebd4a8;background-size:100% auto;background-position:center top;background-repeat:no-repeat}
.t8-bless-card.t8-img-on .t8-bless-art{background-image:url('./assets/t8-bless.webp')}
.t8-bless-art::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:24%;background:linear-gradient(to bottom,rgba(247,229,195,0),#f7e5c3);pointer-events:none}
.t8-bless-card canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.t8-bless-body{position:relative;z-index:2;padding:4px clamp(10px,3.2vw,20px) clamp(18px,3.8vw,26px);text-align:center}
.t8-cap{text-align:center;padding:6px 12px 0;color:var(--t8-ink)}
.t8-cap h2{font-size:clamp(1.35rem,4.6vw,2rem);color:var(--t8-red)}.t8-cap p{font-size:1rem;margin-top:3px;opacity:.92}

/* Couple Columns directly under Ram-Sita Blessing */
.t8-kicker{font:700 clamp(9.5px,2.4vw,11.5px)/1.2 'Cinzel',serif;letter-spacing:.22em;color:var(--t8-gold);text-transform:uppercase;margin-top:10px}
.t8-bless .t8-kicker{color:#8c530c}
.t8-subhead{font:italic 500 clamp(.95rem,3.1vw,1.15rem)/1.28 'Cormorant Garamond',serif;color:#5a242c;margin-top:2px}
.t8-couple-grid{display:grid;grid-template-columns:minmax(0,1fr) clamp(16px,4vw,28px) minmax(0,1fr);align-items:start;gap:clamp(4px,1.5vw,10px);width:100%;margin:clamp(14px,3vh,22px) auto 0}
.t8-person{display:flex;flex-direction:column;align-items:center;min-width:0;width:100%}
.t8-portrait{width:clamp(80px,22vw,118px);height:clamp(80px,22vw,118px);border-radius:50%;padding:3.5px;background:conic-gradient(from 20deg,#f7de8e,#b8872a,#fff1b8,#9b6a18,#f7de8e);box-shadow:0 6px 18px rgba(42,10,14,.28)}
.t8-portrait-in{width:100%;height:100%;border-radius:50%;overflow:hidden;background:radial-gradient(#530a18,#26030a);border:2px solid #fff8ea;display:grid;place-items:center;font:400 2rem 'Great Vibes',cursive;color:var(--t8-gold)}
.t8-portrait-in img{width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block}
.t8-role-lbl{font:700 clamp(9px,2.3vw,11px)/1.2 'Cinzel',serif;letter-spacing:.18em;color:#8a520a;text-transform:uppercase;margin-top:8px}
.t8-nm-slot{width:100%;min-height:clamp(38px,9vw,52px);display:flex;align-items:center;justify-content:center;margin-top:3px}
.t8-p-name{font:400 calc(clamp(18px,5.6vw,30px) * var(--nm-scale,1))/1.18 'Great Vibes',cursive;color:#7a091b;white-space:normal;text-wrap:balance;overflow-wrap:break-word;word-break:normal;max-width:100%;width:100%;text-align:center}
.t8-rel-lbl{font:italic 700 clamp(9.5px,2.2vw,11px)/1.2 'Cinzel',serif;color:#7d4a08;text-transform:lowercase;margin-top:3px}
.t8-parent-nm{font:600 clamp(12.5px,3.1vw,15px)/1.22 'Cormorant Garamond',serif;color:#2a0a0e;max-width:100%;text-wrap:balance;overflow-wrap:break-word;word-break:normal;margin-top:2px}
.t8-person-addr{font:500 clamp(11px,2.7vw,13.5px)/1.25 'Cormorant Garamond',serif;color:#4a1c22;max-width:100%;white-space:normal;text-wrap:balance;overflow-wrap:break-word;word-break:break-word;margin-top:3px}
.t8-amp{font:400 clamp(22px,5.5vw,30px)/1 'Great Vibes',cursive;color:#a80f25;padding-top:clamp(26px,7.5vw,42px)}
.t8-couple-quote{margin-top:clamp(14px,3vh,20px);padding-top:10px;border-top:1px solid rgba(168,15,37,.22);max-width:92%;margin-inline:auto}
.t8-couple-quote p{font:italic 500 clamp(.95rem,3vw,1.1rem)/1.3 'Cormorant Garamond',serif;color:#4a1c22}

/* 3. Ring Hands Centered Scroll Stage (No blank gap, no sticky clipping) */
.t8-ring{position:relative;overflow:hidden;padding:clamp(26px,5.5vh,46px) 16px clamp(30px,6vh,50px);display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--t8-cream);color:var(--t8-ink)}
.t8-wash{position:absolute;inset:0;background:linear-gradient(180deg,var(--t8-wine),var(--t8-wined));opacity:0;transition:opacity .4s ease;pointer-events:none;z-index:0}
.t8-hands-stage{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;max-width:480px;margin:0 auto}
.t8-hands{position:relative;width:min(86vw,380px);aspect-ratio:992/1013;margin:0 auto}
.t8-hands>*{position:absolute;inset:0;width:100%;height:100%;background-size:100% 100%;will-change:transform}
.t8-gh{-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%);mask-image:linear-gradient(90deg,transparent,#000 9%)}
.t8-bh{-webkit-mask-image:linear-gradient(270deg,transparent,#000 6%);mask-image:linear-gradient(270deg,transparent,#000 6%)}
.t8-ring.t8-img-on .t8-gh{background-image:url('./assets/t8-gh.webp')}
.t8-ring.t8-img-on .t8-bh{background-image:url('./assets/t8-bh.webp')}
.t8-ring.t8-img-on .t8-tip{background-image:url('./assets/t8-tip.webp')}
.t8-ring .t8-cap{padding-top:10px;transition:color .35s ease}
.t8-ring.t8-joined .t8-wash{opacity:1}
.t8-ring.t8-joined .t8-cap{color:var(--t8-ivory)}
.t8-ring.t8-joined .t8-cap h2{color:var(--t8-gold)}

/* 4. Calendar + Date + Interactive Petal Pile */
.t8-date-sec{max-width:760px;margin:0 auto;padding:12px 16px 28px;text-align:center;color:var(--t8-ivory)}
.t8-gar{height:42px;background:${MARIGOLD_GARLAND} repeat-x center top/42px 42px;margin:0 -16px}
.t8-gar.t8-gar-b{transform:scaleY(-1);margin-top:20px}
.t8-pilebox{position:relative;min-height:230px;padding:14px 12px 20px;margin-top:8px;border-radius:14px;background:rgba(42,5,8,.42);border:1px solid rgba(212,163,71,.4);touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
.t8-pilebox.t8-blown{touch-action:pan-y}
.t8-pilebox:not(.t8-ready)>:not(canvas):not(.t8-pile-hint){visibility:hidden}
.t8-pilebox canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}
.t8-pile-hint{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:3;display:inline-block;max-width:calc(100% - 24px);padding:8px 16px;border-radius:999px;background:rgba(42,5,8,.9);border:1.5px solid var(--t8-gold);color:#ffe49e;font:700 .78rem/1.3 'Cinzel',serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.6)}
.t8-pilebox.t8-blown .t8-pile-hint{display:none}
.t8-date-sec h2{font-size:clamp(1.35rem,4.6vw,2rem);color:var(--t8-gold);margin-top:8px}
.t8-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;max-width:320px;margin:12px auto 16px;font-size:.98rem}
.t8-cal span{padding:6px 0;position:relative}
.t8-cal .t8-ch{color:var(--t8-gold);font-size:.82rem;font-weight:700}
.t8-cal .t8-con{color:#fff;font-weight:700;z-index:0}
.t8-cal .t8-con svg{position:absolute;left:50%;top:50%;width:34px;height:34px;transform:translate(-50%,-50%);z-index:-1}
.t8-big{font-size:clamp(2rem,9.5vw,3.8rem);font-weight:700;color:#fff;margin:4px 0}
.t8-cd-wrap{max-width:390px;margin:18px auto 6px;padding:15px 12px 16px;border-radius:18px;background:linear-gradient(165deg,rgba(78,8,22,.82),rgba(29,3,7,.92));border:1.5px solid rgba(212,163,71,.72);box-shadow:inset 0 0 0 3px rgba(38,4,9,.65),inset 0 0 0 4px rgba(212,163,71,.28),0 14px 30px rgba(0,0,0,.38);position:relative;overflow:hidden}
.t8-cd-wrap::before{content:'';position:absolute;inset:0;background:radial-gradient(circle at 50% 0%,rgba(245,216,140,.14),transparent 65%);pointer-events:none}
.t8-cd-hdr{font:700 clamp(9.5px,2.5vw,11px)/1.25 'Cinzel',serif;letter-spacing:.2em;color:#f5d88c;text-transform:uppercase;margin:0 0 12px;text-shadow:0 1px 4px rgba(0,0,0,.5)}
.t8-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(6px,2vw,10px);position:relative;z-index:1}
.t8-cd-tile{padding:11px 4px 9px;border:1px solid rgba(212,163,71,.68);border-radius:13px 13px 9px 9px;background:radial-gradient(circle at 50% 22%,rgba(128,16,36,.85),rgba(32,3,8,.96));box-shadow:inset 0 1px 0 rgba(255,240,185,.42),0 6px 14px rgba(0,0,0,.32);display:flex;flex-direction:column;align-items:center}
.t8-cd b{display:block;font:700 clamp(1.4rem,5.6vw,2rem)/1.05 'Cinzel',serif;font-variant-numeric:tabular-nums;color:#fff0bc;text-shadow:0 2px 10px rgba(212,163,71,.35)}
.t8-cd-sep{width:54%;height:1px;background:linear-gradient(90deg,transparent,rgba(212,163,71,.75),transparent);margin:5px 0 4px}
.t8-cd small{font:700 clamp(8.5px,2.2vw,10px)/1 'Cinzel',serif;letter-spacing:.12em;text-transform:uppercase;color:#edd088}
.t8-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;margin-top:14px;padding:11px 24px;background:linear-gradient(135deg,#f0cf78,var(--t8-gold));color:var(--t8-wined);font:700 .9rem 'Cinzel',serif;letter-spacing:.1em;text-transform:uppercase;border:0;border-radius:999px;text-decoration:none;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.t8-btn-ghost{background:transparent;color:#ffe6a3;border:1px solid rgba(212,163,71,.75)}

/* 6. Dynamic Programme Scrolls (1-by-1 Scroll-Synced Unroll with Tassel) */
.t8-prog{position:relative;overflow:hidden;padding:clamp(38px,7vh,64px) 16px;background:linear-gradient(180deg,var(--t8-wined),var(--t8-wine))}
.t8-prog>h2{text-align:center;font-size:clamp(1.7rem,5.5vw,2.6rem);color:var(--t8-gold);margin-bottom:clamp(24px,5vh,42px);position:relative;z-index:1}
.t8-mand{position:absolute;width:min(76vw,420px);aspect-ratio:1211/1299;background-size:contain;background-repeat:no-repeat;opacity:.22;pointer-events:none;will-change:transform}
.t8-prog.t8-img-on .t8-mand{background-image:url('./assets/t8-mandala.webp')}
.t8-mand-l{left:-38vw}.t8-mand-r{right:-38vw}
@media(min-width:900px){.t8-mand-l{left:calc(50% - 540px)}.t8-mand-r{right:calc(50% - 540px)}}
.t8-sc{position:relative;z-index:1;width:min(440px,88vw);margin:0 auto clamp(34px,6vh,50px);--u:0}
.t8-roll{position:relative;height:20px;border-radius:10px;background:linear-gradient(#7a4d10,#f0cf78 45%,#7a4d10);box-shadow:0 4px 10px rgba(0,0,0,.4)}
.t8-roll::before,.t8-roll::after{content:'';position:absolute;top:2px;width:9px;height:16px;border-radius:4px;background:linear-gradient(#9b6a18,#fff1b8 50%,#7a4d10);border:1px solid #6b4308}
.t8-roll::before{left:-4px}.t8-roll::after{right:-4px}
.t8-sc .t8-roll-b{z-index:2;transform:translateY(calc((1 - var(--u,0)) * var(--ph,220px) * -1));will-change:transform}
.t8-roll-tassel{position:absolute;left:50%;top:100%;transform:translateX(-50%);width:22px;height:28px;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}
.t8-par{background:#f7e6bf;color:var(--t8-ink);margin:0 10px;text-align:center;clip-path:inset(0 0 calc((1 - var(--u,0)) * var(--ph,220px)) 0);will-change:clip-path}
.t8-par-img{width:100%;aspect-ratio:16/10;overflow:hidden;background:#ebd5a7}
.t8-par-img img{width:100%;height:100%;object-fit:cover;display:block}
.t8-par h3{font-size:clamp(1.3rem,4.5vw,1.65rem);color:var(--t8-red);padding:12px 12px 2px;overflow-wrap:break-word;word-break:break-word}
.t8-par-dt{font:700 .92rem 'Cinzel',serif;color:#6e430f;padding:2px 12px;overflow-wrap:break-word}
.t8-par-loc{font-size:.95rem;color:#3d161b;padding:4px 12px 2px;overflow-wrap:break-word;word-break:break-word}
.t8-par-note{font-style:italic;font-size:.92rem;color:#5a242c;padding:2px 14px 14px;overflow-wrap:break-word;word-break:break-word}

/* 7. Banquet & Venue */
.t8-venue{text-align:center;color:var(--t8-ivory);padding:clamp(38px,7vh,60px) 16px;max-width:680px;margin:0 auto}
.t8-venue h2{color:var(--t8-gold);font-size:clamp(1.65rem,5.4vw,2.4rem);margin-top:4px;overflow-wrap:break-word;word-break:break-word}
.t8-venue-addr{font-size:1.05rem;color:#f6e2bb;margin-top:6px;white-space:normal;overflow-wrap:break-word;word-break:break-word}
.t8-venue-img{position:relative;max-width:480px;aspect-ratio:16/10;margin:16px auto;border:2px solid var(--t8-gold);border-radius:12px;overflow:hidden;background:#2a0508}
.t8-venue-img img{width:100%;height:100%;object-fit:cover;display:block}
.t8-pin{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-size:2.4rem;animation:t8-bob 1.6s ease-in-out infinite;filter:drop-shadow(0 6px 6px rgba(0,0,0,.6))}
.t8-vbtns{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:8px}

/* 8. Finale Reveal + Unified RSVP + Footer */
.t8-line{padding:clamp(42px,8vh,74px) 16px 24px;text-align:center}
.t8-line p{font:italic 600 clamp(1.3rem,5vw,2.1rem)/1.35 'Cormorant Garamond',serif;color:var(--t8-ivory);max-width:640px;margin:0 auto}
.t8-line span{opacity:.25;transition:opacity .3s ease}
.t8-rsvp-sec{padding:26px 16px 32px;text-align:center}
.t8-rsvp-sec h2{font-size:clamp(1.7rem,5vw,2.3rem);color:var(--t8-gold);margin-top:4px}
.t8-contacts{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:16px}
.t8-contact{color:#ffe6a3;text-decoration:none;border:1px solid rgba(212,163,71,.5);border-radius:999px;padding:6px 14px;font-size:.95rem}
.t8-end{background:var(--t8-wined);color:var(--t8-gold);text-align:center;padding:28px 16px 18px;font-size:1.05rem;line-height:1.55}
@media(prefers-reduced-motion:reduce){.t8 *,.t8 *:before,.t8 *:after{transition-duration:.01s!important;transition-delay:0s!important;animation:none!important}.t8-sc .t8-par{clip-path:none!important}.t8-sc .t8-roll:last-child{transform:none!important}.t8-line span{opacity:1!important}}
`;

export default function render({ guest, wedding, events = [] } = {}) {
  const w = wedding || {};
  const orderRef = clean(w.order_reference) || clean(w.ref) || '';
  const isT08Match = !w.template_id || w.template_id === 'template-08' || w.template_id === '08';

  const rawBride = clean(w.bride_name) || 'Bride';
  const rawGroom = clean(w.groom_name) || 'Groom';
  const brideFirst = clean(w.name_order) === 'bride_first';
  const [rawFirst, rawSecond] = brideFirst ? [rawBride, rawGroom] : [rawGroom, rawBride];
  const first = esc(rawFirst), second = esc(rawSecond);

  const brideParents = clean(w.bride_parents || w.bride_father || '');
  const groomParents = clean(w.groom_parents || w.groom_father || '');
  const brideAddr = clean(w.bride_address || w.bride_city || '');
  const groomAddr = clean(w.groom_address || w.groom_city || '');

  const bridePhoto = safeImg(
    w.bride_photo || w.bride_photo_url || w.bride_image || w.photo_bride || w.image2
    || (isT08Match && orderRef ? getStoredPhoto(`wedding_bride_photo_${orderRef}`) : '')
  ) || './assets/template-06-bride.webp';
  const groomPhoto = safeImg(
    w.groom_photo || w.groom_photo_url || w.groom_image || w.photo_groom || w.image1
    || (isT08Match && orderRef ? getStoredPhoto(`wedding_groom_photo_${orderRef}`) : '')
  ) || './assets/template-06-groom.webp';
  const venuePhoto = safeImg(
    w.venue_photo || w.venue_photo_url || w.venue_image || w.banquet_photo || w.banquet_image || w.photo_venue || w.image4
    || (isT08Match && orderRef ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : '')
  ) || './assets/t8-bless.webp';

  const guestRaw = clean(guest?.name || guest?.guest_name) || 'Respected Guest';
  const guestEsc = esc(guestRaw);
  const isFamily = Boolean(guest?.with_family) || String(guest?.category || '').toLowerCase() === 'family';
  const personsCount = Math.max(1, parseInt(guest?.persons || guest?.family_members || 1, 10) || 1);
  const guestLine = (isFamily && !/family/i.test(guestRaw)) ? `${guestEsc} &amp; Family` : guestEsc;
  const inviteBadgeText = isFamily
    ? 'Family Invitation'
    : `${personsCount} ${personsCount === 1 ? 'Person' : 'Persons'} · Personal Invite`;

  const invocation = esc(clean(w.invocation) || '॥ श्री गणेशाय नमः ॥');
  const venue = esc(clean(w.venue_title || w.venue_name || w.venue || w.banquet_name) || 'Wedding Celebration Venue');
  const address = esc(clean(w.venue_address || w.address || w.location));
  const city = esc(clean(w.city));
  const whereShort = [venue, address || city].filter(Boolean).join(', ');
  const venueNote = clean(w.venue_comment || w.venue_note || w.comment || '');
  const signature = esc(clean(w.footer_text) || clean(w.families) || `The ${rawFirst} & ${rawSecond} Families`);
  const poem = esc(clean(w.poem) || 'Two hearts, two families, one beautiful beginning, and you are part of it.');
  const contacts = lines(w.rsvp_contacts);

  const evs = Array.isArray(events) ? events : [];
  const offset = clean(w.timezone_offset) || '+05:30';
  const rawDate = clean(w.date || w.event_date) || clean(evs.find(e => clean(e?.event_date || e?.date))?.event_date || evs[0]?.date);
  const day = dparts(rawDate);
  const dateLong = day ? longDate(day) : 'Date to be announced';
  const dateNums = day ? `${pad(day.d)} · ${pad(day.mo)} · ${day.y}` : 'To be announced';
  const dayName = day ? weekday(day) : '';
  const timeText = fmtTime(w.time || w.ceremony_time);
  const whenTs = parseWhen(rawDate, w.time || w.ceremony_time, offset);
  const cdWhen = whenTs ?? parseWhen(rawDate, '', offset);

  const mapUrl = safeUrl(w.map_url) || (clean(w.venue || w.address)
    ? esc(`https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: [w.venue || w.venue_name, w.address || w.venue_address].filter(Boolean).join(', ') })}`) : '');
  const iso = t => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const calUrl = (whenTs && clean(w.time || w.ceremony_time))
    ? esc(`https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: `Wedding of ${rawFirst} & ${rawSecond}`, dates: `${iso(whenTs)}/${iso(whenTs + 4 * 3600e3)}`, location: [w.venue, w.address, w.city].map(clean).filter(Boolean).join(', ') })}`) : '';

  const sortedEvs = [...evs].sort((a, b) => (
    (parseWhen(a.event_date, a.event_time, offset) ?? Infinity) - (parseWhen(b.event_date, b.event_time, offset) ?? Infinity)
  ));

  const brideCol = { role: 'Bride', name: rawBride, photo: bridePhoto, rel: 'd/o', parents: brideParents, addr: brideAddr, init: rawBride.charAt(0).toUpperCase() || 'B' };
  const groomCol = { role: 'Groom', name: rawGroom, photo: groomPhoto, rel: 's/o', parents: groomParents, addr: groomAddr, init: rawGroom.charAt(0).toUpperCase() || 'G' };
  const coupleCols = brideFirst ? [brideCol, groomCol] : [groomCol, brideCol];

  return `
<link href="${FONT_HREF}" rel="stylesheet" media="print" onload="this.media='all'" data-t8-fonts>
<style>${STYLE}${PRIME_FOOTER_CSS}</style>
<noscript><style>.t8-gate{display:none!important}.t8.t8-locked{height:auto!important;max-height:none!important;overflow:visible!important}.t8-bless-art{background-image:url('./assets/t8-bless.webp')!important}.t8-gh{background-image:url('./assets/t8-gh.webp')!important}.t8-bh{background-image:url('./assets/t8-bh.webp')!important}.t8-tip{background-image:url('./assets/t8-tip.webp')!important}.t8-mand{background-image:url('./assets/t8-mandala.webp')!important}.t8-sc .t8-par{clip-path:none!important}.t8-sc .t8-roll:last-child{transform:none!important}.t8-pilebox>*{visibility:visible!important}</style></noscript>

<div class="t8 t8-js t8-locked" data-template="template-08" style="${themeVars(w)}" data-when="${esc(String(whenTs ?? parseWhen(rawDate, '', offset) ?? ''))}" data-music="${safeAudioUrl(w.music_url)}" data-names="${esc(`${rawFirst} & ${rawSecond}`)}" data-venue="${venue}">
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <symbol id="t8-fl" viewBox="-20 -20 40 40">
      <circle r="13" fill="#e8891a"/><circle r="8.5" fill="#f7b733"/><circle r="4" fill="#b8460f"/>
    </symbol>
  </svg>

  <!-- 1. 3D Palace Door Entrance (Copied Exactly from Template 13 Front Page) -->
  <div class="t8-gate" id="t8-intro" role="button" tabindex="0" data-open aria-label="Open invitation">
    <div class="t8-cover-loader" aria-hidden="true">
      <div class="t8-cover-ring"></div>
      <div class="t8-cover-txt">Opening Palace Gates</div>
    </div>
    <div class="t8-intro-box">
      <div class="t8-scene">
        <div class="t8-frame-wrap" id="t8-frame-wrap">
          <div class="t8-layer t8-frame" id="t8-frame"></div>
          <div class="t8-glow" style="left:8.78%;top:76.37%;width:34.85%;height:23.24%;transform:translate(-50%,-50%);animation-delay:0s;animation-duration:2s"></div>
          <div class="t8-glow" style="left:91.65%;top:76.37%;width:34.85%;height:23.24%;transform:translate(-50%,-50%);animation-delay:-0.61s;animation-duration:2.27s"></div>
        </div>
        <div class="t8-door-gate" id="t8-door-gate">
          <div class="t8-layer t8-leaf t8-leaf-l" id="t8-leaf-l"></div>
          <div class="t8-layer t8-leaf t8-leaf-r" id="t8-leaf-r"></div>
        </div>
        <div class="t8-txt" id="t8-txt">
          <div class="t8-plate t8-gold-txt" style="left:38.95%;top:23.24%;width:21.67%;height:2.93%">WELCOME</div>
          <div class="t8-board" id="t8-board" style="left:20.5%;top:38.5%;width:59%;height:33.8%">
            <div class="t8-l-sm" data-fit>A CELEBRATION OF LOVE</div>
            <div class="t8-l-nm" data-fit>${first}</div>
            <div class="t8-l-nm" data-fit>&amp; ${second}</div>
            <div class="t8-l-sm" data-fit>CORDIALLY INVITED</div>
            <div class="t8-l-gst" data-fit>${guestLine}</div>
            <div class="t8-l-prs">${esc(inviteBadgeText)}</div>
            <button type="button" class="t8-obtn" id="t8-hit-open" data-open aria-label="Open invitation">OPEN</button>
            <button type="button" class="t8-skip-btn" id="t8-skip-btn" aria-label="Skip Intro">SKIP INTRO</button>
          </div>
          <button type="button" class="t8-tap" id="t8-hit-tap" data-open style="left:21%;top:93.2%;width:58%;min-height:36px;height:auto;padding:1cqw 3cqw" aria-label="Tap to open the invitation">✦ Tap to open the invitation ✦</button>
        </div>
      </div>
      <canvas class="t8-spark" id="t8-spark" aria-hidden="true"></canvas>
    </div>
  </div>

  <!-- 2. Unified Divine Blessing (Ram-Sita) + Couple Portraits & Details -->
  <section class="t8-story t8-bless" id="t8-bless" data-sec="story">
    <div class="t8-bless-card">
      <div class="t8-bless-art" role="img" aria-label="Lord Ram and Goddess Sita showering divine floral blessings"></div>
      <canvas id="t8-pet" aria-hidden="true"></canvas>
      <div class="t8-bless-body">
        <div class="t8-cap">
          <h2>With Divine Blessings</h2>
          <p>Celebrating a sacred bond of love &amp; togetherness</p>
        </div>

        <div class="t8-kicker">Two Hearts · One Destiny</div>
        <h3 style="font-size:clamp(1.35rem,4.4vw,1.9rem);color:#7a091b;margin-top:3px">Together with their Families</h3>
        <p class="t8-subhead">The Journey of Love &amp; Togetherness</p>

        <div class="t8-couple-grid">
          <div class="t8-person">
            <div class="t8-portrait"><div class="t8-portrait-in"><img src="${esc(coupleCols[0].photo)}" alt="${esc(coupleCols[0].name)}" loading="lazy" decoding="async" onerror="this.style.display='none';this.parentElement.textContent='${esc(coupleCols[0].init)}'"></div></div>
            <div class="t8-role-lbl">${coupleCols[0].role}</div>
            <div class="t8-nm-slot"><div class="t8-p-name" ${getCoupleNameAttrs(coupleCols[0].name)}>${esc(coupleCols[0].name)}</div></div>
            ${coupleCols[0].parents ? `<div class="t8-rel-lbl">${coupleCols[0].rel}</div><div class="t8-parent-nm">${esc(coupleCols[0].parents)}</div>` : ''}
            ${coupleCols[0].addr ? `<div class="t8-person-addr">📍 ${esc(coupleCols[0].addr)}</div>` : ''}
          </div>
          <div class="t8-amp">&amp;</div>
          <div class="t8-person">
            <div class="t8-portrait"><div class="t8-portrait-in"><img src="${esc(coupleCols[1].photo)}" alt="${esc(coupleCols[1].name)}" loading="lazy" decoding="async" onerror="this.style.display='none';this.parentElement.textContent='${esc(coupleCols[1].init)}'"></div></div>
            <div class="t8-role-lbl">${coupleCols[1].role}</div>
            <div class="t8-nm-slot"><div class="t8-p-name" ${getCoupleNameAttrs(coupleCols[1].name)}>${esc(coupleCols[1].name)}</div></div>
            ${coupleCols[1].parents ? `<div class="t8-rel-lbl">${coupleCols[1].rel}</div><div class="t8-parent-nm">${esc(coupleCols[1].parents)}</div>` : ''}
            ${coupleCols[1].addr ? `<div class="t8-person-addr">📍 ${esc(coupleCols[1].addr)}</div>` : ''}
          </div>
        </div>

        <div class="t8-couple-quote">
          <div style="color:#a80f25;font-size:1rem;margin-bottom:3px">❖</div>
          <p>Two hearts, two families, one beautiful beginning.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- 3. Centered & Scroll-Synced Ring Ceremony Hands -->
  <section class="t8-story t8-ring" id="t8-ring">
    <div class="t8-wash" aria-hidden="true"></div>
    <div class="t8-hands-stage">
      <div class="t8-hands" role="img" aria-label="Groom slides engagement ring onto the bride's hand">
        <div class="t8-gh t8-g"></div>
        <svg viewBox="0 0 992 1013" class="t8-rg" aria-hidden="true">
          <g transform="translate(553 524) rotate(-39)" fill="none" stroke-linecap="round"><path d="M0-24A11 24 0 0 0 0 24" stroke="#a5721d" stroke-width="12"/></g>
        </svg>
        <div class="t8-bh t8-b"></div>
        <div class="t8-tip t8-g"></div>
        <svg viewBox="0 0 992 1013" class="t8-rg" aria-hidden="true">
          <g transform="translate(553 524) rotate(-39)" fill="none" stroke-linecap="round">
            <path d="M0-24A11 24 0 0 1 0 24" stroke="#6b4308" stroke-width="15"/>
            <path d="M0-24A11 24 0 0 1 0 24" stroke="#f2c14e" stroke-width="11"/>
            <path d="M0-24A11 24 0 0 1 0 24" stroke="#fff3b8" stroke-width="3"/>
            <g transform="translate(5 -27) scale(.82)">
              <circle r="20" fill="#e0ac3c" stroke="#6b4308" stroke-width="2.5"/>
              <circle r="15" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="4 3.85"/>
              <circle r="11" fill="#dff3ff" stroke="#5f8fae" stroke-width="1.5"/>
              <path d="M0-11L3-3L11 0L3 3L0 11L-3 3L-11 0L-3-3Z" fill="#fff"/>
            </g>
          </g>
        </svg>
      </div>
      <div class="t8-cap">
        <h2>One Promise, Forever</h2>
        <p>${esc(rawGroom)} &amp; ${esc(rawBride)} exchange eternal vows</p>
      </div>
    </div>
  </section>

  <!-- 5. Save the Date + Interactive Rose Petal Pile + Countdown -->
  <section class="t8-date-sec" id="dates-section" data-sec="date">
    <div class="t8-gar" aria-hidden="true"></div>
    <div class="t8-pilebox" id="t8-pile">
      ${day ? `<h2>${esc(MONTHS[day.mo - 1])} ${day.y}</h2><div class="t8-cal">${buildCalendarHtml(day)}</div>` : ''}
      <h2>The Sacred Wedding Date</h2>
      <div class="t8-big">${esc(dateNums)}</div>
      <p>${dayName ? `${esc(dayName)} · ` : ''}${venue}${timeText ? ` · ${esc(timeText)}` : ''}</p>
      <canvas aria-hidden="true"></canvas>
      <button type="button" class="t8-pile-hint" id="t8-pile-btn">✨ Brush petals or tap to reveal date</button>
    </div>
    <div class="t8-cd-wrap">
      <div class="t8-cd-hdr">${cdWhen ? '✦ Counting Down to Our Forever ✦' : '✦ Save Our Wedding Date ✦'}</div>
      <div class="t8-cd" role="timer" aria-label="Wedding countdown">
        <div class="t8-cd-tile"><b data-u="d">00</b><span class="t8-cd-sep" aria-hidden="true"></span><small>Days</small></div>
        <div class="t8-cd-tile"><b data-u="h">00</b><span class="t8-cd-sep" aria-hidden="true"></span><small>Hours</small></div>
        <div class="t8-cd-tile"><b data-u="m">00</b><span class="t8-cd-sep" aria-hidden="true"></span><small>Mins</small></div>
        <div class="t8-cd-tile"><b data-u="s">00</b><span class="t8-cd-sep" aria-hidden="true"></span><small>Secs</small></div>
      </div>
    </div>
    ${calUrl ? `<a class="t8-btn" target="_blank" rel="noopener noreferrer" href="${calUrl}">📅 Save the Date</a>` : ''}
    <div class="t8-gar t8-gar-b" aria-hidden="true"></div>
  </section>

  <!-- 6. Dynamic Wedding Programme (Scroll Cards from Onboarding) -->
  <section class="t8-prog" id="t8-prog" data-sec="events">
    <div class="t8-mand t8-mand-l" style="top:4%" aria-hidden="true"></div>
    <div class="t8-mand t8-mand-r" style="top:52%" aria-hidden="true"></div>
    <h2>Wedding Programme</h2>
    ${sortedEvs.length ? sortedEvs.map((ev, i) => {
      const evName = clean(ev.event_name || ev.name) || `Ceremony ${i + 1}`;
      const rawEvDate = clean(ev.event_date || ev.date || rawDate);
      const evP = dparts(rawEvDate);
      const evDate = evP ? `${weekday(evP).slice(0, 3)}, ${longDate(evP)}` : rawEvDate;
      const evTime = fmtTime(ev.event_time || ev.time) || timeText;
      const evLoc = clean(ev.venue || ev.location || ev.place || ev.address) || clean(w.venue_title || w.venue_name || w.venue || '');
      const evNote = clean(ev.note || ev.comment || ev.description || ev.event_comment || ev.remarks || ev.subtitle) || venueNote;
      return `<div class="t8-sc">
        <div class="t8-roll" aria-hidden="true"></div>
        <div class="t8-par">
          <div class="t8-par-img"><img src="${esc(getEventThumb(ev))}" alt="${esc(evName)}" loading="lazy" decoding="async" onerror="this.src='./assets/reception.webp'"></div>
          <h3>${esc(evName)}</h3>
          ${evDate ? `<p class="t8-par-dt">📅 ${esc(evDate)}</p>` : ''}
          ${evTime ? `<p class="t8-par-dt">⏰ ${esc(evTime)}</p>` : ''}
          ${evLoc ? `<p class="t8-par-loc">📍 ${esc(evLoc)}</p>` : ''}
          ${evNote ? `<p class="t8-par-note">💬 ${esc(evNote)}</p>` : ''}
        </div>
        <div class="t8-roll t8-roll-b" aria-hidden="true"><svg class="t8-roll-tassel" viewBox="0 0 24 30"><line x1="12" y1="0" x2="12" y2="9" stroke="#e8c36a" stroke-width="2.5"/><circle cx="12" cy="11" r="3.5" fill="#d4a347" stroke="#6b4308"/><path d="M8 14h8l3 14H5z" fill="#b80f2a" stroke="#d4a347"/></svg></div>
      </div>`;
    }).join('') : `<div class="t8-sc">
      <div class="t8-roll" aria-hidden="true"></div>
      <div class="t8-par">
        <h3>Sacred Wedding Celebration</h3>
        ${rawDate ? `<p class="t8-par-dt">📅 ${esc(dayName ? `${dayName.slice(0, 3)}, ${dateLong}` : dateLong)}</p>` : ''}
        ${timeText ? `<p class="t8-par-dt">⏰ ${esc(timeText)}</p>` : ''}
        ${venue ? `<p class="t8-par-loc">📍 ${venue}</p>` : ''}
        <p class="t8-par-note">💬 ${esc(venueNote || 'Your blessings mean the world to us')}</p>
      </div>
      <div class="t8-roll t8-roll-b" aria-hidden="true"><svg class="t8-roll-tassel" viewBox="0 0 24 30"><line x1="12" y1="0" x2="12" y2="9" stroke="#e8c36a" stroke-width="2.5"/><circle cx="12" cy="11" r="3.5" fill="#d4a347" stroke="#6b4308"/><path d="M8 14h8l3 14H5z" fill="#b80f2a" stroke="#d4a347"/></svg></div>
    </div>`}
  </section>

  <!-- 7. Banquet & Venue -->
  <section class="t8-venue" id="map-section" data-sec="venue">
    <div class="t8-kicker">The Wedding Destination</div>
    <h2>${venue}</h2>
    <p class="t8-venue-addr">${address || city || ''}${dayName ? `<br>${esc(dayName)}, ${esc(dateLong)}${timeText ? ` · ${esc(timeText)}` : ''}` : ''}</p>
    ${venueNote ? `<p style="font-style:italic;color:#f5deb0;margin-top:6px">💬 ${esc(venueNote)}</p>` : ''}
    <div class="t8-venue-img">
      <img src="${esc(venuePhoto)}" alt="${venue}" loading="lazy" decoding="async" onerror="this.src='./assets/t8-bless.webp'">
      <span class="t8-pin" aria-hidden="true">📍</span>
    </div>
    <div class="t8-vbtns">
      ${mapUrl ? `<a class="t8-btn" target="_blank" rel="noopener noreferrer" href="${mapUrl}">⌖ Get Directions</a>` : ''}
      ${calUrl ? `<a class="t8-btn t8-btn-ghost" target="_blank" rel="noopener noreferrer" href="${calUrl}">📅 Calendar</a>` : ''}
    </div>
  </section>

  <!-- 8. Final Quote, Unified RSVP & Prime eCard Footer -->
  <section class="t8-line"><p id="t8-lp">${poem}</p></section>

  <section class="royal-unified-rsvp-sec t8-rsvp-sec" data-sec="rsvp">
    <div class="t8-kicker">YOUR PRESENCE IS OUR PRESENT</div>
    <h2>Kindly RSVP</h2>
    <div style="display:flex;justify-content:center;margin-top:18px">
      <button type="button" class="royal-rsvp-launch-btn royal-venue-rsvp-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" aria-label="Respond to Invitation RSVP">
        <span class="royal-rsvp-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="#f2d27a"><path d="M12 21s-8.5-5.4-8.5-11.2A4.8 4.8 0 0 1 12 7.1a4.8 4.8 0 0 1 8.5 2.7C20.5 15.6 12 21 12 21z"/></svg></span>
        <span class="royal-rsvp-title">RESPOND · RSVP</span>
      </button>
    </div>
    ${contacts.length ? `<div class="t8-contacts">${contacts.map(c => `<a class="t8-contact" href="tel:${esc(c.replace(/[^\d+]/g, ''))}">📞 ${esc(c)}</a>`).join('')}</div>` : ''}
  </section>

  <footer class="t8-end">
    <p style="font-size:1.25rem;color:#ffe6a3">With love &amp; warmest regards</p>
    <p>${signature}</p>
    <p style="opacity:.9;font-size:.95rem;margin-top:4px">${esc(dateNums)}${city ? ` · ${city}` : ''}</p>
    ${renderPrimeFooter({ variant: 'dark', dockSafe: true, color: '#fbf0dc' })}
  </footer>
</div>`;
}

export function mount(root) {
  const host = root?.classList?.contains('t8') ? root : root?.querySelector?.('.t8');
  if (!host) return () => {};
  if (typeof host._t8Cleanup === 'function') host._t8Cleanup();

  const doc = host.ownerDocument || document;
  const win = doc.defaultView || window;
  if (doc.head && !doc.querySelector('link[data-t8-fonts]')) {
    const l = doc.createElement('link');
    l.rel = 'stylesheet'; l.href = FONT_HREF; l.setAttribute('data-t8-fonts', '');
    doc.head.appendChild(l);
  }

  const $ = s => host.querySelector(s);
  const $$ = s => [...host.querySelectorAll(s)];
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = typeof win.matchMedia === 'function' ? win.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  const undo = [];
  const timers = [];
  const on = (t, e, f, o) => { if (t) { t.addEventListener(e, f, o); undo.push(() => t.removeEventListener(e, f, o)); } };
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  let dead = false;

  const html = doc.documentElement, body = doc.body;
  let locked = false;
  const lock = () => { if (locked) return; locked = true; html.style.overflow = 'hidden'; body.style.overflow = 'hidden'; };
  const unlock = () => { if (!locked) return; locked = false; html.style.overflow = ''; body.style.overflow = ''; };
  lock();

  /* 1. Template-13 3D Palace Door Intro, Glowing Lamps, Phuljhari Fireworks & Sound */
  const gate = $('.t8-gate'), introBox = $('.t8-intro-box');
  const markGateReady = () => { if (!dead && gate?.classList) gate.classList.add('t8-ready'); };
  if (typeof win.Image === 'function') {
    const cImg = new win.Image();
    try { cImg.fetchPriority = 'high'; } catch {}
    cImg.onload = markGateReady;
    cImg.onerror = markGateReady;
    cImg.src = './assets/t8-cover.webp';
    if (cImg.complete) markGateReady();
    else if (typeof cImg.decode === 'function') cImg.decode().then(markGateReady, () => {});
    later(markGateReady, 2200);
  } else {
    markGateReady();
  }
  const leafL = $('#t8-leaf-l'), leafR = $('#t8-leaf-r'), frame = $('#t8-frame');
  const sparkCanvas = $('#t8-spark'), skipBtn = $('#t8-skip-btn'), glows = $$('.t8-glow');
  const DOOR_POLY = [[344, 282], [290, 284], [225, 295], [180, 315], [152, 345], [146, 380], [146, 942], [344, 942]];
  const pct = (v, t) => `${(v / t * 100).toFixed(2)}%`;
  const polyStr = pts => pts.map(p => `${pct(p[0], 683)} ${pct(p[1], 1024)}`).join(',');
  const shrink = (pts, k) => {
    let cx = 0, cy = 0; pts.forEach(p => { cx += p[0]; cy += p[1]; });
    cx /= pts.length; cy /= pts.length;
    return pts.map(p => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
  };
  const dLeft = DOOR_POLY, dRight = DOOR_POLY.map(p => [688 - p[0], p[1]]).reverse();
  const hl = shrink(dLeft, 0.992), hr = shrink(dRight, 0.992);
  if (leafL?.style) leafL.style.clipPath = `polygon(${polyStr(dLeft)})`;
  if (leafR?.style) leafR.style.clipPath = `polygon(${polyStr(dRight)})`;
  if (frame?.style) frame.style.clipPath = `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${polyStr(hl)},${polyStr([hl[0]])},0 0,${polyStr(hr)},${polyStr([hr[0]])},0 0)`;

  const fitBoard = () => {
    if (typeof win.getComputedStyle !== 'function') return;
    const list = $$('[data-fit]').filter(e => e?.style && e.parentNode);
    for (const e of list) e.style.fontSize = '';
    const upd = [];
    for (const e of list) {
      const mx = (e.parentNode.clientWidth || 0) - 4, sw = e.scrollWidth || 0;
      if (sw > mx && mx > 0) upd.push({ e, next: Math.max(7, parseFloat(win.getComputedStyle(e).fontSize || '16') * (mx / sw) * 0.98) });
    }
    for (const u of upd) u.e.style.fontSize = `${u.next}px`;
  };
  fitBoard();
  if (doc.fonts?.ready) doc.fonts.ready.then(fitBoard).catch(() => {});
  on(win, 'resize', fitBoard, { passive: true });

  const isMutedNow = () => (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('guest_music_muted') === 'true')
    || (typeof win.__isMusicMutedByUser === 'function' && win.__isMusicMutedByUser());
  let audioCtx = null, sparkRaf = 0, sRun = false, opened = false;

  function playSparklerAudio() {
    if (isMutedNow()) return;
    try {
      const AC = win.AudioContext || win.webkitAudioContext; if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const bs = audioCtx.sampleRate * 2.2, buf = audioCtx.createBuffer(1, bs, audioCtx.sampleRate), out = buf.getChannelData(0);
      for (let i = 0; i < bs; i++) { const w0 = Math.random() * 2 - 1; out[i] = Math.random() < 0.08 ? w0 * 0.45 : w0 * 0.04; }
      const n = audioCtx.createBufferSource(); n.buffer = buf;
      const flt = audioCtx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 3200; flt.Q.value = 1.2;
      const g = audioCtx.createGain(); g.gain.setValueAtTime(0.01, audioCtx.currentTime);
      g.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime + 0.4); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2.1);
      n.connect(flt); flt.connect(g); g.connect(audioCtx.destination); n.start();
      const osc = audioCtx.createOscillator(), og = audioCtx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(659.25, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.9);
      og.gain.setValueAtTime(0.001, audioCtx.currentTime); og.gain.linearRampToValueAtTime(0.15, audioCtx.currentTime + 0.1); og.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.8);
      osc.connect(og); og.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 1.9);
    } catch {}
  }

  function stopSparkler() {
    sRun = false;
    if (sparkRaf && typeof win.cancelAnimationFrame === 'function') win.cancelAnimationFrame(sparkRaf);
    sparkRaf = 0;
    if (sparkCanvas?.style) sparkCanvas.style.display = 'none';
    const sc = sparkCanvas?.getContext ? sparkCanvas.getContext('2d') : null;
    if (sc && sc.clearRect) sc.clearRect(0, 0, sparkCanvas.width || 0, sparkCanvas.height || 0);
  }

  function startSparkler() {
    const sc = sparkCanvas?.getContext ? sparkCanvas.getContext('2d') : null;
    if (!sc || reduce) return;
    if (sparkCanvas?.style) sparkCanvas.style.display = '';
    const dpr = Math.min(win.devicePixelRatio || 1, 2);
    const W = introBox?.clientWidth || win.innerWidth || 400, H = introBox?.clientHeight || win.innerHeight || 700;
    sparkCanvas.width = Math.round(W * dpr); sparkCanvas.height = Math.round(H * dpr);
    const CW = sparkCanvas.width, CH = sparkCanvas.height, u = W / 100 * dpr;
    const parts = [], shells = [], pts = [0.2, 0.35, 0.5, 0.65, 0.8];
    const pal = ['255,246,214', '255,226,140', '255,196,84', '255,160,50', '255,255,255'];
    const bursts = [[255, 214, 110], [255, 96, 96], [255, 150, 210], [150, 214, 255], [255, 255, 255], [190, 255, 170], [255, 170, 70]];
    const t0 = win.performance?.now ? win.performance.now() : Date.now();
    let last = t0, nextShell = 0;
    sRun = true;
    const emit = (dt, k) => pts.forEach(px => {
      const n = Math.round(260 * dt * k + Math.random());
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.25, sp = (26 + Math.random() * 44) * u;
        parts.push({ x: px * CW + (Math.random() - 0.5) * u * 0.8, y: 0.88 * CH, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 60 * u, d: 0.992, l: 0, L: 0.45 + Math.random() * 0.85, c: pal[(Math.random() * pal.length) | 0], w: (0.28 + Math.random() * 0.5) * u * 0.55 });
      }
    });
    const launch = () => {
      const x = CW * (0.14 + Math.random() * 0.72), ty = CH * (0.1 + Math.random() * 0.32), dur = 0.85 + Math.random() * 0.45;
      shells.push({ x, y: CH * 0.9, vx: (Math.random() - 0.5) * u * 5, vy: -(CH * 0.9 - ty) / dur, ty, c: bursts[(Math.random() * bursts.length) | 0] });
    };
    const burst = s => {
      const n = 70 + ((Math.random() * 50) | 0), sp0 = (15 + Math.random() * 13) * u, two = Math.random() < 0.4, c2 = bursts[(Math.random() * bursts.length) | 0];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, sp = sp0 * (Math.sqrt(Math.random()) * 0.55 + 0.45), cc = (two && i % 2) ? c2 : s.c;
        parts.push({ x: s.x, y: s.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 15 * u, d: 0.975, l: 0, L: 1.1 + Math.random() * 0.9, c: cc.join(','), w: (0.35 + Math.random() * 0.4) * u * 0.5, tw: Math.random() < 0.35 });
      }
      parts.push({ flash: 1, x: s.x, y: s.y, l: 0, L: 0.35, c: s.c.join(','), r: u * 7 });
    };
    const frameLoop = now => {
      if (!sRun || dead) return;
      const dt = Math.min(0.05, (now - last) / 1000), el = now - t0; last = now;
      if (el > 4100) { stopSparkler(); return; }
      sc.globalCompositeOperation = 'destination-out'; sc.fillStyle = 'rgba(0,0,0,0.22)'; sc.fillRect?.(0, 0, CW, CH);
      sc.globalCompositeOperation = 'lighter'; sc.lineCap = 'round';
      const k = el < 2600 ? 1 : Math.max(0, 1 - (el - 2600) / 900);
      if (k > 0) emit(dt, k);
      if (el < 2800 && el >= nextShell) { launch(); nextShell = el + 420 + Math.random() * 520; }
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i], px = s.x, py = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
        sc.strokeStyle = 'rgba(255,236,180,0.9)'; sc.lineWidth = u * 0.5;
        sc.beginPath?.(); sc.moveTo?.(px, py); sc.lineTo?.(s.x, s.y); sc.stroke?.();
        if (s.y <= s.ty) { burst(s); shells.splice(i, 1); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.l += dt; if (p.l > p.L) { parts.splice(i, 1); continue; }
        const f = 1 - p.l / p.L;
        if (p.flash) {
          if (sc.createRadialGradient) {
            const gr = sc.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (1 + p.l * 3));
            gr.addColorStop(0, `rgba(255,255,255,${(f * 0.45).toFixed(3)})`); gr.addColorStop(1, `rgba(${p.c},0)`);
            sc.fillStyle = gr; sc.beginPath?.(); sc.arc?.(p.x, p.y, p.r * (1 + p.l * 3), 0, 6.3); sc.fill?.();
          }
          continue;
        }
        const ox = p.x, oy = p.y; p.vy += p.g * dt; p.vx *= p.d; if (p.g <= 20 * u) p.vy *= p.d; p.x += p.vx * dt; p.y += p.vy * dt;
        let al = f * 0.95; if (p.tw) al *= 0.55 + 0.45 * Math.sin(p.l * 38 + i);
        sc.strokeStyle = `rgba(${p.c},${al.toFixed(3)})`; sc.lineWidth = p.w * (0.5 + f);
        sc.beginPath?.(); sc.moveTo?.(ox, oy); sc.lineTo?.(p.x, p.y); sc.stroke?.();
      }
      if (parts.length > 2200) parts.splice(0, parts.length - 2200);
      if (!doc.hidden && typeof win.requestAnimationFrame === 'function') sparkRaf = win.requestAnimationFrame(frameLoop); else sparkRaf = 0;
    };
    if (!doc.hidden && typeof win.requestAnimationFrame === 'function') sparkRaf = win.requestAnimationFrame(frameLoop);
  }

  const fireUnveil = () => {
    try {
      if (!isMutedNow() && typeof win.__startWeddingMusic === 'function') win.__startWeddingMusic(false);
      if (typeof win.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') win.dispatchEvent(new CustomEvent('invitation-unveiled'));
    } catch {}
  };

  const finishIntro = () => {
    stopSparkler();
    host.classList.remove('t8-locked');
    unlock();
    if (gate) { gate.style.display = 'none'; gate.style.pointerEvents = 'none'; }
    if (!blessShowered) startBlessRain();
    measureScrolls();
  };

  const openGate = (e) => {
    if (e?.target?.closest?.('#t8-skip-btn, .t8-skip-btn')) return;
    if (opened) return;
    opened = true;
    markGateReady();
    $('.t8-bless-card')?.classList?.add('t8-img-on');
    loadPetImgs();
    fireUnveil();
    if (gate) { gate.classList.add('t8-open', 't8-go'); gate.style.pointerEvents = 'none'; }
    if (reduce) { later(finishIntro, 40); return; }
    glows.forEach((g, i) => later(() => g?.classList?.add('on'), i * 420));
    later(() => {
      playSparklerAudio();
      startSparkler();
    }, 500);
    later(() => {
      if (gate) gate.classList.add('t8-doors-open', 't8-t-out');
    }, 2200);
    later(stopSparkler, 4600);
    later(() => { if (gate) gate.classList.add('t8-frame-out'); }, 4800);
    later(() => {
      if (gate) gate.classList.add('t8-leaf-out');
      if (!blessShowered) startBlessRain();
    }, 7600);
    later(finishIntro, 9200);
  };

  const skipIntro = (e) => {
    e?.preventDefault?.(); e?.stopPropagation?.();
    markGateReady();
    $('.t8-bless-card')?.classList?.add('t8-img-on');
    if (!opened) { opened = true; fireUnveil(); }
    if (gate) gate.classList.add('t8-open', 't8-go');
    finishIntro();
  };

  if (skipBtn) on(skipBtn, 'click', skipIntro);
  $$('[data-open]').forEach(el => {
    on(el, 'click', openGate);
    on(el, 'touchend', (e) => { e?.preventDefault?.(); openGate(e); }, { passive: false });
    on(el, 'keydown', (e) => {
      if (e && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault?.(); openGate(e); }
    });
  });

  /* 2. Blessing Petals Canvas (rich 3-second multi-color flower shower strictly from Ram-Sita hands over Bride & Groom) */
  const P_SRCS = ['./assets/t8-petal-0.webp', './assets/t8-petal-1.webp', './assets/t8-petal-2.webp', './assets/t8-petal-3.webp'];
  const pImgs = P_SRCS.map(() => (typeof win.Image === 'function' ? new win.Image() : {}));
  let petImgsLoaded = false;
  const loadPetImgs = () => {
    if (!petImgsLoaded) {
      petImgsLoaded = true;
      pImgs.forEach((im, idx) => { im.src = P_SRCS[idx]; });
    }
    return Promise.all(pImgs.map(i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
  };

  const blessSec = $('#t8-bless'), petCv = $('#t8-pet');
  const pc = petCv?.getContext ? petCv.getContext('2d') : null;
  let pets = [], petRaf = 0, spawnUntil = 0, blessShowered = false;
  function sizePet() {
    if (!petCv || !pc) return;
    const r = petCv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const d = Math.min(win.devicePixelRatio || 1, 2);
    petCv.width = r.width * d; petCv.height = r.height * d;
    pc.setTransform(d, 0, 0, d, 0, 0);
    petCv._w = r.width; petCv._h = r.height;
  }
  function fallPet(now) {
    petRaf = 0;
    if (dead || !pc || doc.hidden) return;
    if (!petCv._w || !petCv._h) sizePet();
    const W = petCv._w || 320, H = petCv._h || 620;
    const artH = W * 0.77;
    const tNow = now ?? (win.performance?.now ? win.performance.now() : Date.now());
    pc.clearRect(0, 0, W, H);
    if (tNow < spawnUntil) {
      for (let i = 0; i < 3; i++) {
        const s = Math.random() < .5;
        pets.push({
          x: W * (s ? .455 + Math.random() * .045 : .58 + Math.random() * .045),
          y: artH * (s ? .555 + Math.random() * .03 : .605 + Math.random() * .03),
          vx: (s ? -0.95 + Math.random() * 0.9 : -0.15 + Math.random() * 0.95),
          vy: 2.1 + Math.random() * 1.6,
          sz: W * (.042 + Math.random() * .026),
          a: Math.random() * 6.3, va: (Math.random() - .5) * .1,
          ph: Math.random() * 6.3,
          land: H * (0.74 + Math.random() * 0.24),
          t: 0, k: (Math.random() * 4) | 0
        });
      }
    }
    const fbCols = ['#c40e29', '#eab308', '#f472b6', '#e11d48'];
    for (let i = pets.length - 1; i >= 0; i--) {
      const p = pets[i];
      if (p.y < p.land) {
        p.ph += .05; p.x += p.vx + Math.sin(p.ph) * .65 * (W / 500); p.y += p.vy * (H / 560); p.a += p.va;
      } else if (++p.t > 90) {
        pets.splice(i, 1); continue;
      }
      pc.save();
      pc.globalAlpha = p.t ? Math.max(0, 1 - p.t / 90) : 0.95;
      pc.translate(p.x, p.y); pc.rotate(p.a);
      pc.scale(1, .65 + .35 * Math.abs(Math.sin(p.ph)));
      const im = pImgs[p.k];
      if (im?.width) {
        pc.drawImage(im, -p.sz / 2, -p.sz / 2, p.sz, p.sz * im.height / im.width);
      } else {
        pc.fillStyle = fbCols[p.k]; pc.beginPath(); pc.ellipse(0, 0, p.sz * .22, p.sz * .32, 0, 0, 6.3); pc.fill();
      }
      pc.restore();
    }
    if ((tNow < spawnUntil || pets.length) && !dead) petRaf = win.requestAnimationFrame(fallPet);
  }
  const startBlessRain = () => {
    if (reduce || !pc || !opened) return;
    blessShowered = true;
    loadPetImgs();
    sizePet();
    const tNow = win.performance?.now ? win.performance.now() : Date.now();
    spawnUntil = tNow + 3000;
    if (!petRaf) petRaf = win.requestAnimationFrame(fallPet);
  };

  /* 3. Scrolls height + Blessing Rain observer */
  const scrolls = $$('.t8-sc');
  const scrollState = scrolls.map(() => 0);
  const measureScrolls = () => {
    scrolls.forEach(s => {
      const par = s.querySelector('.t8-par');
      const h = par?.offsetHeight || 220;
      if (s._ph !== h) { s._ph = h; s.style.setProperty('--ph', `${h}px`); }
    });
  };
  measureScrolls();
  on(win, 'resize', measureScrolls, { passive: true });
  on(win, 'load', measureScrolls, { passive: true });

  const blessCard = $('.t8-bless-card'), lazyRing = $('#t8-ring'), lazyProg = $('#t8-prog');
  if (typeof win.IntersectionObserver === 'function') {
    if (blessSec) {
      const io = new win.IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting && e.target === blessSec && opened && !blessShowered) startBlessRain();
      }), { threshold: .22 });
      io.observe(blessSec);
      undo.push(() => io.disconnect());
    }
    const bgTargets = [blessCard, lazyRing, lazyProg].filter(Boolean);
    if (bgTargets.length) {
      const bgIo = new win.IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('t8-img-on');
        bgIo.unobserve(e.target);
      }), { rootMargin: '550px 0px', threshold: 0.01 });
      bgTargets.forEach(el => bgIo.observe(el));
      undo.push(() => bgIo.disconnect());
    }
  } else {
    [blessCard, lazyRing, lazyProg].forEach(el => el?.classList?.add('t8-img-on'));
  }
  if (reduce) scrolls.forEach(s => s.style.setProperty('--u', '1'));

  /* 4. Countdown Timer (Always keeps 4 luxury tiles visible cleanly) */
  const when = Number(host.dataset.when);
  const cdWrap = $('.t8-cd-wrap'), cdBox = $('.t8-cd'), cdHdr = $('.t8-cd-hdr');
  if (when && cdBox) {
    const setCd = (k, v) => { const e = cdBox.querySelector(`[data-u="${k}"]`); if (e) e.textContent = pad(v); };
    let cdId;
    const step = () => {
      const left = when - Date.now();
      if (left <= 0) {
        setCd('d', 0); setCd('h', 0); setCd('m', 0); setCd('s', 0);
        if (cdHdr) cdHdr.textContent = '✦ The Celebration Has Begun ✦';
        if (cdWrap) cdWrap.dataset.complete = '1';
        clearInterval(cdId);
        return;
      }
      const s = Math.floor(left / 1000);
      setCd('d', Math.floor(s / 86400)); setCd('h', Math.floor(s % 86400 / 3600));
      setCd('m', Math.floor(s % 3600 / 60)); setCd('s', s % 60);
    };
    step();
    cdId = setInterval(step, 1000);
    timers.push(cdId);
  }

  /* 5. Scroll Effects: Engagement Hands + Mandalas + Poetic Word Reveal */
  const ring = $('#t8-ring'), handsEl = ring ? ring.querySelector('.t8-hands') : null, lp = $('#t8-lp'), mands = $$('.t8-mand'), prog = $('#t8-prog');
  if (lp && lp.textContent) {
    lp.innerHTML = lp.textContent.split(' ').map(word => `<span>${esc(word)}</span>`).join(' ');
  }
  const lpSpans = lp ? [...lp.querySelectorAll('span')] : [];
  const G = ring ? [...ring.querySelectorAll('.t8-g'), ...ring.querySelectorAll('.t8-rg')] : [];
  const B = ring ? ring.querySelector('.t8-b') : null;
  let shown = 0, sRaf = 0;
  const ez = t => t * t * (3 - 2 * t);
  const mv = (el, x, y) => { el.style.transform = `translate(${(x / 9.92).toFixed(2)}%,${(y / 10.13).toFixed(2)}%)`; };

  function updateScrollFx() {
    sRaf = 0;
    if (dead) return;
    const VH = win.innerHeight || 700, sy = win.scrollY || 0;
    let needMore = false;
    if (ring && G.length && B) {
      if (reduce) {
        G.forEach(e => mv(e, -58, 53));
        mv(B, 0, 0);
        ring.classList.add('t8-joined');
      } else {
        const r = ring.getBoundingClientRect();
        const hr = handsEl ? handsEl.getBoundingClientRect() : r;
        const handCenterY = hr.height ? (hr.top + hr.height * 0.5) : (r.top + r.height * 0.42);
        const to = cl((VH * 0.92 - handCenterY) / Math.max(120, VH * 0.44));
        shown += (to - shown) * 0.38;
        if (Math.abs(to - shown) < 0.004) shown = to; else needMore = true;
        const a = ez(cl(shown / 0.66)), b = ez(cl((shown - 0.66) / 0.30));
        const gx = -520 + 382 * a + 80 * b, gy = 108 - 55 * b;
        G.forEach(e => mv(e, gx, gy));
        mv(B, 500 * (1 - a), 0);
        ring.classList.toggle('t8-joined', shown >= 0.86);
      }
    }
    if (lp && lpSpans.length) {
      const lr = lp.getBoundingClientRect();
      const p = cl((VH * .9 - lr.top) / (VH * .5));
      lpSpans.forEach((sp, i) => { sp.style.opacity = String((.22 + .78 * cl(p * lpSpans.length - i)).toFixed(2)); });
    }
    if (scrolls.length && !reduce) {
      let prevTarget = 1;
      scrolls.forEach((s, i) => {
        const par = s.querySelector('.t8-par');
        const h = par?.offsetHeight || 220;
        if (s._ph !== h) { s._ph = h; s.style.setProperty('--ph', `${h}px`); }
        const sr = s.getBoundingClientRect();
        const rawU = cl((VH * 0.76 - sr.top) / Math.max(180, VH * 0.44));
        const gateFactor = i === 0 ? 1 : (prevTarget < 0.72 ? 0 : cl((prevTarget - 0.72) / 0.28));
        const targetU = rawU * gateFactor;
        prevTarget = targetU;
        let cur = scrollState[i];
        cur += (targetU - cur) * 0.24;
        if (Math.abs(targetU - cur) < 0.004) cur = targetU; else needMore = true;
        scrollState[i] = cur;
        s.style.setProperty('--u', cur.toFixed(3));
      });
    }
    if (!reduce && prog && mands.length) {
      const pb = prog.getBoundingClientRect();
      if (pb.top < VH && pb.bottom > 0) mands.forEach((m, i) => { m.style.transform = `rotate(${((i % 2 ? -1 : 1) * sy * .06).toFixed(1)}deg)`; });
    }
    if (needMore && !dead) sRaf = win.requestAnimationFrame(updateScrollFx);
  }
  const kickScroll = () => { if (!sRaf && !dead) sRaf = win.requestAnimationFrame(updateScrollFx); };
  on(win, 'scroll', kickScroll, { passive: true });
  on(win, 'resize', kickScroll, { passive: true });
  updateScrollFx();

  /* 6. Interactive Save-the-Date Petal Pile */
  const pile = $('#t8-pile'), pCv = pile?.querySelector?.('canvas'), pcCtx = pCv?.getContext ? pCv.getContext('2d') : null;
  const pHint = $('#t8-pile-btn');
  if (pile && pCv && pcCtx) {
    let parts = [], W = 0, H = 0, pRaf = 0, blown = false, inView = false;
    const rnd = (a, b) => a + Math.random() * (b - a);

    const buildPile = () => {
      if (blown || dead) return;
      const d = Math.min(win.devicePixelRatio || 1, 2);
      W = pCv.clientWidth || pile.clientWidth || 300;
      H = pCv.clientHeight || pile.clientHeight || 280;
      pCv.width = W * d; pCv.height = H * d;
      pcCtx.setTransform(d, 0, 0, d, 0, 0);
      parts = [];
      const w = Math.min(W, 480), x0 = (W - w) / 2;
      for (let y = 12; y < H - 8; y += 22) {
        for (let x = x0 + 16; x < x0 + w - 10; x += 24) {
          parts.push({ x: x + rnd(-7, 7), y: y + rnd(-7, 7), a: rnd(0, 6.3), s: rnd(32, 42), k: (Math.random() * 4) | 0, vx: 0, vy: 0 });
        }
      }
      pile.classList.add('t8-ready');
      drawPile();
    };

    const drawPile = () => {
      pRaf = 0;
      if (dead) return;
      pcCtx.clearRect(0, 0, W, H);
      for (const p of parts) {
        if (blown) { p.x += p.vx; p.y += p.vy; p.vx *= 1.04; p.a += .14; }
        const im = pImgs[p.k];
        if (im?.width) {
          pcCtx.save(); pcCtx.translate(p.x, p.y); pcCtx.rotate(p.a);
          pcCtx.drawImage(im, -p.s / 2, -p.s / 2, p.s, p.s * im.height / im.width);
          pcCtx.restore();
        }
      }
      if (blown) {
        parts = parts.filter(p => p.x > -50 && p.x < W + 50 && p.y > -50 && p.y < H + 50);
        if (parts.length && inView && !reduce) pRaf = win.requestAnimationFrame(drawPile);
      }
    };

    const finishReveal = () => {
      if (blown) return;
      blown = true;
      pile.classList.add('t8-blown');
      if (reduce) { parts = []; drawPile(); return; }
      parts.forEach(p => {
        const side = p.x < W / 2 ? -1 : 1;
        p.vx = side * rnd(5, 11);
        p.vy = rnd(-3.5, 2.5);
      });
      if (!pRaf) pRaf = win.requestAnimationFrame(drawPile);
    };

    const brush = e => {
      if (blown || !parts.length) return;
      const r = pCv.getBoundingClientRect();
      const pt = e.touches?.[0] || e;
      const x = pt.clientX - r.left, y = pt.clientY - r.top;
      let cleared = 0;
      for (const p of parts) {
        const dx = p.x - x, dy = p.y - y, dist = Math.hypot(dx, dy) || 1;
        if (dist < 42) {
          p.x = x + dx / dist * 52; p.y = y + dy / dist * 52; p.a += .65;
        }
        if (p.x < 12 || p.x > W - 12 || p.y < 12 || p.y > H - 12 || Math.hypot(p.x - W / 2, p.y - H / 2) > W * .35) cleared++;
      }
      drawPile();
      if (cleared / parts.length > 0.34) finishReveal();
    };

    on(pile, 'pointerdown', brush);
    on(pile, 'pointermove', brush);
    on(pHint, 'click', finishReveal);
    let pileBooted = false;
    const bootPile = () => {
      if (pileBooted || dead) return;
      pileBooted = true;
      loadPetImgs().then(buildPile);
    };
    if (typeof win.IntersectionObserver === 'function') {
      const pio = new win.IntersectionObserver(([e]) => {
        inView = Boolean(e?.isIntersecting);
        if (inView) bootPile();
        if (inView && blown && parts.length && !pRaf) pRaf = win.requestAnimationFrame(drawPile);
      }, { rootMargin: '480px 0px', threshold: 0.01 });
      pio.observe(pile);
      undo.push(() => pio.disconnect());
    } else {
      bootPile();
    }
    undo.push(() => { if (pRaf) win.cancelAnimationFrame(pRaf); });
  } else if (pile) {
    pile.classList.add('t8-ready', 't8-blown');
  }

  /* 7. Unified RSVP Button & Couple Name Fit */
  const openRsvpBtn = $('#open-rsvp-modal-btn');
  if (openRsvpBtn) {
    on(openRsvpBtn, 'click', (e) => {
      e?.preventDefault?.(); e?.stopPropagation?.();
      if (typeof win.__openRoyalRsvpModal === 'function') win.__openRoyalRsvpModal();
      else doc.getElementById('royalDockRsvp')?.click?.();
    });
  }
  undo.push(bindCoupleNameFit(host, '.t8-p-name', { maxLines: 2, minPx: 14 }));

  const cleanup = () => {
    dead = true;
    stopSparkler();
    if (petRaf) win.cancelAnimationFrame(petRaf);
    if (sRaf) win.cancelAnimationFrame(sRaf);
    timers.forEach(t => { clearTimeout(t); clearInterval(t); });
    undo.forEach(f => f());
    if (audioCtx && audioCtx.state !== 'closed') { try { audioCtx.close(); } catch {} }
    unlock();
    host.classList.remove('t8-locked');
    delete host._t8Cleanup;
  };
  host._t8Cleanup = cleanup;
  return cleanup;
}
