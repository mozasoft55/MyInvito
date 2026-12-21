/* ==========================================================================
   SHUBH VIVAAH — Royal Crimson Velvet & Illuminated Farman Suite (Template 10)
   Interactive Heritage Invitation Combining:
   - Act I: Front 3D Velvet Book Cover (.t10-gate / #cov):
     - Full-bleed illustrated arched gate scene (`./assets/template-10-cover.webp`) with
       fetchpriority="high", swaying jhumkas (.jh), twinkling stars (.tw), hinged 3D
       crimson-gold hardcover (.flip > .cv + .lin), turning vellum leaves (.l1, .l2),
       glowing symbol medallion (.under), and radiating golden reveal burst (.glow).
     - Click/tap/Enter/Space anywhere on cover flips the hardcover, launches phuljhari
       canvas sparklers, syncs music & global royal dock (`invitation-unveiled`).
   - Section 1 (`#p1`): Architectural Palace Arch (`./assets/template-10-arch.webp`) housing
     the arched gold-crested Bride & Groom portrait shields (`.duo > .person > .frame`),
     couple names, optional parents/addresses (no fake defaults), and closing invite.
   - Section 2 (`#sd`): Interactive Pull-Tassel Royal Farman Scroll (`#ts` / `#sp`) with
     popping wax seal, corner rose bouquets, live countdown tiles, & Google Calendar sync.
   - Section 3 (`Festivities`): 3D perspective swipeable event cards with blurred glyph
     watermark, ceremony emoji, timing, venue, event note/comment, & dress code pill.
   - Section 4 (`Story`): 3D perspective Polaroid photograph carousel (`#c2`).
 *    - Section 5 (`Location`): Embedded interactive Google Maps preview, Google Maps
 *      directions, Copy Address, clickable RSVP contacts, & unified RSVP modal launcher.
   - Section 6 (`Footer`): Sacred medallion halo & family closing signature.
   Contract:
     export default function render({ guest, wedding, events }) -> html string
     export function mount(root, { guest, wedding, events }) -> cleanup()
   ========================================================================== */
import { PRIME_FOOTER_CSS, renderPrimeFooter } from './promo-footer.js';
import { getCoupleNameAttrs, fitCoupleNames } from './couple-layout.js';

/* ---------- Sanitization & Formatting Helpers ---------- */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const clean = v => String(v ?? '').trim();
const safeUrl = u => (/^https?:\/\//i.test(clean(u)) ? esc(clean(u)) : '');
/** Resolve an interactive Google Maps embed URL from a custom link or venue details. */
function buildEmbedUrl(customMapUrl, venueName, venueAddr) {
  const urlStr = clean(customMapUrl);
  if (/^https?:\/\//i.test(urlStr)) {
    if (urlStr.includes('/embed') || urlStr.includes('output=embed')) return urlStr;
    try {
      const parsed = new URL(urlStr);
      const q = parsed.searchParams.get('q') || parsed.searchParams.get('query') || parsed.searchParams.get('ll');
      if (q) return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
      const atCoords = urlStr.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
      if (atCoords) return `https://maps.google.com/maps?q=${encodeURIComponent(`${atCoords[1]},${atCoords[2]}`)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
    } catch {}
  }
  const query = [venueName, venueAddr].filter(Boolean).join(', ');
  return query ? `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=15&ie=UTF8&iwloc=&output=embed` : '';
}
const safeAudioUrl = u => {
  const s = clean(u);
  if (!s || /^(javascript|vbscript):/i.test(s)) return '';
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|data:audio\/|music\/|user-music\/|[a-z0-9_.-]+\.(?:mp3|m4a|ogg|wav|aac))/i.test(s)) return s;
  return '';
};
const safeImg = u => {
  const s = clean(u);
  if (!s) return '';
  if (/^https?:\/\/[^\s'"<>]+$/i.test(s) || /^blob:[^\s'"<>]+$/i.test(s) || /^\.?\/?assets\/[^\s'"<>]+$/i.test(s)) return s;
  if (/^[a-z0-9_-]+\.(jpg|jpeg|png|webp|avif|svg)$/i.test(s)) return `./assets/${s}`;
  if (s.startsWith('data:image/') && s.includes(';base64,') && !/[\s'"<>]/.test(s.slice(0, 50))) return s;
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
const lines = s => String(s ?? '').split(/[;\n]/).map(x => x.trim()).filter(Boolean);
const pad = n => String(n).padStart(2, '0');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@700&family=Montserrat:wght@400;500&family=Playfair+Display:ital,wght@0,500;0,600;1,500&display=swap';

/** Parse date inputs in ISO, DD-Mon-YYYY, or DD/MM/YYYY format into calendar parts. */
function dparts(v) {
  const raw = clean(v);
  let m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/);
  let y; let mo; let d;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = raw.match(/^(\d{1,2})[\s/-]+([A-Za-z]{3,9})[\s/-]+(\d{4})$/))) {
    mo = MONTHS.findIndex(n => n.slice(0, 3).toLowerCase() === m[2].slice(0, 3).toLowerCase()) + 1;
    [y, d] = [+m[3], +m[1]];
  } else if ((m = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/))) {
    [y, mo, d] = [+m[3], +m[2], +m[1]];
  } else return null;
  if (!mo) return null;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? { y, mo, d } : null;
}

const weekday = p => DAYS[new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay()];
const longDate = p => `${pad(p.d)} ${MONTHS[p.mo - 1]} ${p.y}`;
const shortDate = p => `${pad(p.d)} ${MONTHS[p.mo - 1].slice(0, 3)} ${p.y}`;

/** Format time string into uppercase 12-hour clock display. */
function fmtTime(v) {
  const raw = clean(v);
  if (!raw) return '';
  if (/T/.test(raw)) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata'
      }).replace(/\b(am|pm)\b/i, s => s.toUpperCase());
    }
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

/** Combine date, time, and timezone offset into epoch milliseconds. */
function parseWhen(dv, tv, offset = '+05:30') {
  const d = dparts(dv);
  if (!d) return null;
  const rt = clean(tv);
  const t = rt.match(/^(\d{1,2})(?::([0-5]\d))?(?::[0-5]\d)?\s*([AaPp][Mm])?$/);
  if (rt && !t) return null;
  let h = t ? +t[1] : 21;
  const mi = t ? +(t[2] || 0) : 0;
  const mer = t && t[3] ? t[3].toUpperCase() : '';
  if (mer === 'PM' && h !== 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  if (h > 23) return null;
  const ts = Date.parse(`${d.y}-${pad(d.mo)}-${pad(d.d)}T${pad(h)}:${pad(mi)}:00${offset}`);
  return Number.isNaN(ts) ? null : ts;
}

/* ---------- Event Theme Profiles & Pictures Matching Shubh_Vivaah_Royal.html ---------- */
const EVENT_STYLES = [
  { re: /mata|ganesh|puja|pujan|ashirbad|aashirbaad|tilak|sagai|engagement/i, ic: '🪔', img: './assets/template-06-ashirbad.webp', dress: 'Traditional', sw: ['#e6d3ab'], a: '#f6ead3', b: '#e8d2a6' },
  { re: /haldi|ubtan|pithi|gaye\s*holud|holud/i, ic: '🌼', img: './assets/haldi.webp', dress: 'Wear yellow', sw: ['#f2c230'], a: '#fdeaa0', b: '#f8c94a' },
  { re: /mehdi|mehendi|mehndi|henna/i, ic: '🌿', img: './assets/mehendi.webp', dress: 'Wear green', sw: ['#5d8a4a'], a: '#dcedc9', b: '#9ec680' },
  { re: /milad/i, ic: '🌙', img: './assets/template-06-milad-sharif.webp', dress: 'Traditional', sw: ['#c9a45c'], a: '#f6ead3', b: '#e8d2a6' },
  { re: /sangeet|cocktail|music|garba|dandiya|dj/i, ic: '💃', img: './assets/template-06-sangeet.webp', dress: 'Indo-western', sw: ['#7b3fa0', '#e66fa0'], a: '#ebcaf3', b: '#f7b3cd' },
  { re: /phere|pheras|nikah|wedding|vivah|shaadi|biye|bibaho|ceremony|saptapadi/i, ic: '🔥', img: './assets/phere.webp', dress: 'Festive', sw: ['#b3202f', '#c9a45c'], a: '#f6bba8', b: '#dcab4c' },
  { re: /baraat|barat|procession/i, ic: '🐎', img: './assets/baraat.webp', dress: 'Royal Festive', sw: ['#b3202f', '#c9a45c'], a: '#f6bba8', b: '#dcab4c' },
  { re: /jaimala|varmala/i, ic: '💐', img: './assets/template-06-jaimala.webp', dress: 'Traditional', sw: ['#b3202f', '#d9b265'], a: '#f7d9d2', b: '#e8c4b8' },
  { re: /reception|walima|dinner|boubhat|bhaat/i, ic: '🥂', img: './assets/reception.webp', dress: 'Royal Formal', sw: ['#8e2c40', '#c9a45c'], a: '#f4dcd6', b: '#e8c4b8' }
];
const styleOf = name => EVENT_STYLES.find(p => p.re.test(clean(name))) || EVENT_STYLES[5];

const COVER_TWINKLES = [[20, 15, 0], [48, 11, 0.7], [79, 15, 1.3], [19, 78, 1.7], [78, 78, 0.4], [48, 81, 1]];
const STORY_GRADS = ['#f7d9d2,#e9b7b0', '#f9e7c7,#e8c98d', '#d8e9d0,#a9cf9a', '#e6d3f0,#c9a6dd'];
const STORY_MARKS = ['🌸', '🌷', '💍', '✨'];

/* ---------- Scoped CSS ---------- */
const STYLE = `
.t10,.t10 *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
.t10{
  --w:#6e1f2f;--g:#c9a45c;--g2:#ecd9a8;--iv:#fbf5ee;--bl:#f4dcd6;--tx:#4a2a30;
  --cov:url('./assets/template-10-cover.webp');
  --arch:url('./assets/template-10-arch.webp');
  --r1:url('./assets/template-10-r1.webp');
  --r2:url('./assets/template-10-r2.webp');
  --ts-img:url('./assets/template-10-tassel.webp');
  position:relative;width:100%;min-height:100vh;min-height:100dvh;color-scheme:light;
  background:radial-gradient(ellipse at 50% 30%,#fffaf0,#f6e3c4 70%,#ecd0a6) fixed;
  font:400 14px/1.55 Montserrat,system-ui,sans-serif;color:var(--tx);
  overflow-x:hidden;-webkit-text-size-adjust:100%;text-size-adjust:100%;-webkit-font-smoothing:antialiased
}
.t10.t10-locked{height:100vh!important;height:100svh!important;height:100dvh!important;max-height:100vh!important;overflow:hidden!important}
.t10 button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.t10 .pf,.t10 h1,.t10 h2,.t10 h3,.t10 .cdn{font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-weight:600}
.t10 section{position:relative;padding:48px 16px;text-align:center}
.t10.t10-js section:not(.vis) *{animation-play-state:paused!important}
.t10 .sm{font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:var(--g)}
.t10 .rv{opacity:0;transform:translateY(14px);filter:blur(5px);transition:opacity .9s,transform .9s,filter .9s}
.t10 .rv.in,.t10:not(.t10-js) .rv{opacity:1;transform:none;filter:none}
.t10 .btn{display:inline-block;border:1px solid var(--w);color:var(--w);background:transparent;border-radius:30px;padding:12px 24px;min-height:42px;font:500 11px Montserrat,sans-serif;letter-spacing:.14em;text-transform:uppercase;margin:5px;text-decoration:none;touch-action:manipulation}
.t10 .btn.f{background:linear-gradient(#8d1c30,#560c1b);border:1.5px solid #d9b265;color:#fbeabf;box-shadow:0 6px 16px #5a0c1c55,inset 0 0 0 3px #6e1224,inset 0 0 0 4px #d9b26588}
.t10 #fx{position:fixed;inset:0;width:100%;height:100%;z-index:940;pointer-events:none}

/* Cover Overlay (.t10-gate) */
.t10-gate{cursor:pointer;position:fixed;inset:0;z-index:900;background:#f8d9c2;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:1;transition:opacity 1s;touch-action:manipulation}
.t10-gate.gone{opacity:0;pointer-events:none}
.t10 .scene{position:relative;width:min(100vw,66.67vh);width:min(100vw,66.67svh);aspect-ratio:2/3;container-type:inline-size;flex:none}
.t10 .scene>.bg{position:absolute;inset:0;background:var(--cov) center/100% 100%}
.t10 .t10-cov-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.t10 #cov .scene{animation:t10-card 7s ease-in-out infinite alternate;transform-style:flat}
@keyframes t10-card{from{transform:perspective(1200px) rotateY(-4deg) rotateX(1deg) scale(1.01)}to{transform:perspective(1200px) rotateY(4deg) rotateX(-1deg) scale(1.03)}}
.t10 .stage{perspective:1400px;transition:transform 1.8s cubic-bezier(.5,0,.3,1);position:relative;z-index:2}
.t10 .stage.zoom{transform:scale(1.6)}
.t10 .under{position:absolute;left:16.8%;top:13.5%;width:70.8%;height:69.3%;background:radial-gradient(#fffdf2,#f5d9a4);display:flex;align-items:center;justify-content:center;font-size:20cqw;color:#9a6c22;box-shadow:inset 14px 0 24px #5a2a0055;overflow:hidden}
.t10 .book{position:absolute;inset:0;width:auto;aspect-ratio:auto;transform:none;transform-style:flat;perspective:1400px}
.t10 .flip,.t10 .leaf{position:absolute;inset:13.5% 12.4% 17.2% 16.8%;transform-origin:left center;transform-style:preserve-3d}
.t10 .flip{transition:transform 2.1s cubic-bezier(.65,.05,.25,1);z-index:2}
.t10 .leaf{background:linear-gradient(90deg,#d9bd88,#fff6e0 12%,#fffaf0 80%,#f1dcae);box-shadow:3px 0 10px #4a200044;transition:transform 1.7s cubic-bezier(.6,0,.3,1)}
.t10 .cv{position:absolute;inset:0;border-radius:3px;transform:translateZ(1px);backface-visibility:hidden;-webkit-backface-visibility:hidden;background:var(--cov) 57.2% 43.9%/141.2% 144.3% no-repeat;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;display:flex;flex-direction:column;justify-content:safe center;align-items:center;padding:5.5cqw 7cqw;text-align:center;font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;color:#f6dc9a;line-height:1.2;box-shadow:4px 0 14px #3a000055}
.t10 .cv::-webkit-scrollbar{display:none}
.t10 .cv::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 40%,#ffe7a838 50%,transparent 60%) 150% 0/300% 100% no-repeat;animation:t10-shine 4.5s ease-in-out infinite}
@keyframes t10-shine{60%,100%{background-position:-50% 0}}
.t10 .lin{position:absolute;inset:0;transform:rotateY(180deg);backface-visibility:hidden;-webkit-backface-visibility:hidden;background:linear-gradient(90deg,#f8e6bd,#e9c98c);box-shadow:inset 0 0 0 2.5cqw #7c0f1e,inset 0 0 0 3.2cqw #d9b265}
.t10 .open .flip,.t10-open .flip{transform:rotateY(-158deg)}
.t10 .open .l1,.t10-open .l1{transform:rotateY(-150deg);transition-delay:.45s}
.t10 .open .l2,.t10-open .l2{transform:rotateY(-138deg);transition-delay:.7s}
.t10 .glow{position:absolute;left:52%;top:48%;width:150cqw;height:150cqw;margin:-75cqw;border-radius:50%;pointer-events:none;opacity:0;z-index:5;background:radial-gradient(circle,#fffbe8 0 8%,#ffd978aa 22%,transparent 62%)}
.t10 .open~.glow,.t10-open .glow{animation:t10-glw 3.2s .5s ease-in forwards}
@keyframes t10-glw{from{opacity:0;transform:scale(.2)}40%{opacity:.75;transform:scale(.8)}to{opacity:1;transform:scale(1.8)}}
.t10 .cv>.in3{width:100%;flex:none;display:flex;flex-direction:column;align-items:center;gap:clamp(2px,0.85cqw,6px)}
.t10 .in3>*{opacity:0;animation:t10-rise 1.1s var(--d,0s) forwards;max-width:100%;overflow-wrap:anywhere}
@keyframes t10-rise{from{opacity:0;transform:translateY(4cqw)}to{opacity:1;transform:none}}
.t10 .gold{background:linear-gradient(100deg,#c8933a,#fff1bd 35%,#d6a54a 55%,#fbe29a 80%,#b9842c) 0 0/220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:t10-rise 1.1s var(--d,0s) forwards,t10-glint 5s linear infinite alternate!important}
@keyframes t10-glint{to{background-position:100% 0}}
.t10 .cv .hd{font-size:4.3cqw}
.t10 .cv .sc2{width:100%;white-space:nowrap;font-family:'Cinzel Decorative','Cormorant Garamond',serif;font-weight:700;font-size:9.5cqw;line-height:1.35}
.t10 .cv .am{width:7.5cqw;height:7.5cqw;flex:none;border:1px solid #d9b265;border-radius:50%;display:grid;place-items:center;font-size:4.5cqw}
.t10 .cv .dv{display:flex;align-items:center;gap:2cqw;width:80%;font-size:2.6cqw;color:#e2b864}
.t10 .dv::before,.t10 .dv::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,#e2b864)}
.t10 .dv::after{transform:scaleX(-1)}
.t10 .cv .ci{font-size:4.6cqw}.t10 .cv .gs{font-size:6cqw;font-weight:700}.t10 .cv .pt{font-size:4cqw}.t10 .cv .ho{font-size:4.3cqw}
.t10 .jh{position:absolute;top:0;background-size:100% 100%;transform-origin:50% 0;animation:t10-jhm 3.4s ease-in-out infinite alternate;z-index:3;pointer-events:none}
@keyframes t10-jhm{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
.t10 .j0{left:23.63%;width:4.49%;height:9.77%;background-image:url('./assets/template-10-j0.webp');animation-delay:0s}
.t10 .j1{left:47.46%;width:4.69%;height:7.68%;background-image:url('./assets/template-10-j1.webp');animation-delay:-.9s}
.t10 .j2{left:71.78%;width:4.79%;height:9.31%;background-image:url('./assets/template-10-j2.webp');animation-delay:-1.8s}
.t10 .j3{left:89.65%;width:4%;height:19.01%;background-image:url('./assets/template-10-j3.webp');animation-delay:-2.7s}
.t10 .tw{position:absolute;width:6cqw;height:6cqw;background:radial-gradient(circle,#fff 0 8%,#ffe9a0aa 18%,transparent 55%);animation:t10-twk 2.2s ease-in-out infinite;z-index:4;pointer-events:none}
@keyframes t10-twk{0%,100%{opacity:0;transform:scale(.2)}50%{opacity:1;transform:scale(1.3)}}
.t10 #tap{position:absolute;left:0;right:0;bottom:calc(2vh + env(safe-area-inset-bottom,0px));bottom:calc(2svh + env(safe-area-inset-bottom,0px));margin:0;color:#6e1224;font-size:10px;letter-spacing:.2em;text-transform:uppercase;font-weight:600;z-index:4;text-align:center}
.t10 .dot{width:24px;height:24px;border:1px solid var(--w);border-radius:50%;margin:0 auto 5px;display:flex;align-items:center;justify-content:center;animation:t10-pl 1.6s infinite}
.t10 .dot::after{content:"";width:9px;height:9px;background:var(--w);border-radius:50%}
@keyframes t10-pl{50%{transform:scale(1.2)}}

/* Page 1: Shubh_Vivaah Palace Arch + Pari-Param Bride/Groom Arched Portrait Frames */
.t10 #p1{height:auto;min-height:100vh;min-height:100svh;padding:0;display:flex;align-items:center;justify-content:center;background:#fadfce}
.t10 #p1 .scene{background:var(--arch) center/100% 100%}
.t10 .inv{position:absolute;left:14.5%;right:14.5%;top:19.5%;bottom:9.5%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;justify-content:safe space-evenly;gap:clamp(4px,1.3cqw,8px);color:#7d0c22;font-family:'Cormorant Garamond',serif;font-weight:600;overflow-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.t10 .inv::-webkit-scrollbar{display:none}
.t10 .inv .fam{font-size:clamp(10.5px,3cqw,14px);letter-spacing:.12em;color:#8c4a12;text-transform:uppercase;margin-bottom:clamp(4px,1.2cqw,8px)}
.t10 .duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:clamp(14px,4.5cqw,22px);width:100%;position:relative;text-align:center;align-items:start}
.t10 .person{display:flex;flex-direction:column;align-items:center;min-width:0;width:100%}
.t10 .person .role{font:600 clamp(9.5px,2.5cqw,12px) Montserrat,sans-serif;letter-spacing:.22em;color:#855f22;margin-bottom:clamp(8px,3.6cqw,15px);text-transform:uppercase}
.t10 .frame{position:relative;width:clamp(68px,21.5cqw,92px);height:clamp(88px,27.5cqw,118px);padding:1.1cqw;border:.4cqw solid #b08a45;border-radius:50% 50% 2.2cqw 2.2cqw/32% 32% 2.2cqw 2.2cqw;background:linear-gradient(135deg,#fff3c9,#c79b4a 45%,#fff0bd 70%,#a77b32);box-shadow:0 2.5cqw 5cqw rgba(110,60,10,.26)}
.t10 .frame>.shot{width:100%;height:100%;border-radius:inherit;overflow:hidden;background:radial-gradient(circle at 50% 35%,#fffaf0,#f2dcb8);border:.3cqw solid #8d6728;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.8cqw}
.t10 .frame .shot img{width:100%;height:100%;object-fit:cover;display:block}
.t10 .frame .shot em{font:italic 600 10cqw 'Cormorant Garamond',serif;color:#b08a45;line-height:1}
.t10 .frame .shot small{font:500 2.1cqw Montserrat,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#80603a}
.t10 .crest{position:absolute;left:50%;top:-2.8cqw;width:10.5cqw;height:4cqw;transform:translate(-50%);color:#b08a45}
.t10 .nm-slot{width:100%;min-height:clamp(32px,12cqw,52px);display:flex;align-items:center;justify-content:center;margin-top:2cqw}
.t10 .inv .nm{font:700 calc(clamp(15px,6cqw,28px) * var(--nm-scale, 1))/1.14 'Cormorant Garamond',serif;color:#860a22;margin:0;white-space:normal;text-wrap:balance;overflow-wrap:break-word;word-break:normal;hyphens:none;max-width:100%;width:100%;text-align:center}
.t10 .inv .of{font:500 clamp(9px,2.2cqw,11px)/1.3 Montserrat,sans-serif;letter-spacing:.13em;text-transform:uppercase;color:#8c4a12;margin-top:1cqw}
.t10 .inv .pr{font:600 clamp(11.5px,3cqw,15px)/1.22 'Cormorant Garamond',serif;color:#4a2a30;max-width:100%;text-wrap:balance;overflow-wrap:break-word}
.t10 .inv .addr{font:400 clamp(10px,2.3cqw,12.5px)/1.25 Montserrat,sans-serif;color:#74504f;margin-top:.5cqw;max-width:100%;white-space:normal;text-wrap:balance;overflow-wrap:break-word;word-break:break-word}
.t10 .duo .amp{position:absolute;left:50%;top:18cqw;transform:translate(-50%);font:italic 600 5.5cqw 'Playfair Display',serif;color:#b98428;pointer-events:none}
.t10 .inv .iv{font:italic 500 clamp(11px,3.5cqw,15.5px)/1.3 'Playfair Display',serif;color:#7d0c22;max-width:94%;margin-top:.8cqw}
.t10 .ar{color:#860a22;font-size:4.2cqw;animation:t10-bn 1.4s infinite;margin-top:.4cqw}
@keyframes t10-bn{50%{transform:translateY(1.6cqw)}}

/* Save the Date Royal Farman Scroll */
.t10 #sd{padding-left:0;padding-right:0;overflow:hidden}
.t10 .sdh{font:700 28px/1.3 'Cinzel Decorative','Cormorant Garamond',serif;color:#7d0c22;padding:0 12px}
.t10 .sdh::after{content:"❖";display:block;font-size:13px;color:#b98428;margin-top:4px;text-shadow:-28px 0 #d9b265,28px 0 #d9b265}
.t10 #hint{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--w);margin-top:6px}
.t10 .rod,.t10 #roll{width:min(82%,calc(100vw - 60px));max-width:334px;height:30px;margin:20px auto 0;border-radius:5px;position:relative;z-index:2;background:linear-gradient(#a87c35,#f3dcaa 14%,#fff6dc 38%,#eccf96 66%,#b58a45 90%,#8a6224);box-shadow:0 7px 10px #5a360050}
.t10 #roll{margin-top:0;height:36px}
.t10 .rod::before,.t10 .rod::after,.t10 #roll::before,.t10 #roll::after{content:"";position:absolute;top:-5px;width:30px;height:calc(100% + 10px);background:radial-gradient(circle at 5px 50%,#fff2bd 0,#d3a343 4px,#74490f 6px,transparent 7px),linear-gradient(90deg,transparent 9px,#8a5c14 9px 12px,#fbe39a 12px 15px,transparent 15px 17px,#8a5c14 17px),linear-gradient(#6d4510,#ffeaa6 28%,#cf9d3d 55%,#704710);clip-path:polygon(0 38%,28% 38%,30% 0,100% 0,100% 100%,30% 100%,28% 62%,0 62%)}
.t10 .rod::before,.t10 #roll::before{left:-24px;right:auto}.t10 .rod::after,.t10 #roll::after{right:-24px;left:auto;transform:scaleX(-1)}
.t10 .seal{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:46% 54% 50% 50%;display:grid;place-items:center;font:normal 24px serif;color:#f6d98f;background:radial-gradient(circle at 35% 30%,#c0293f,#7d0c20 60%,#4c0512);box-shadow:0 4px 8px #3a000066,inset 0 0 0 5px #8e1228,inset 0 0 0 6px #d9aa5599;transition:opacity .4s,transform .4s;z-index:4;overflow:hidden}
.t10 .opening .seal{opacity:0;transform:scale(1.6) rotate(25deg)}
.t10 #sp{width:min(84%,calc(100vw - 56px));max-width:344px;margin:0 auto;height:0;overflow:visible;position:relative;clip-path:inset(0 -60px)}
.t10:not(.t10-js) #sp{height:450px!important}
.t10 #sp .in2{height:450px;padding:22px 20px;display:flex;align-items:center;justify-content:center;position:relative;background:radial-gradient(ellipse,#fff8e8 35%,#f4ddb2 85%,#dcb877);box-shadow:inset 0 0 0 8px #f6e2bb,inset 0 0 0 9px #b98a36,inset 0 0 0 13px #f8e8c8,inset 0 0 0 14px #c9a45c,0 10px 28px #6e3a0044}
.t10 #sp .in2>img{position:absolute;z-index:3;filter:drop-shadow(0 5px 5px #4a1c0066);pointer-events:none}
.t10 #sp .in2>.a{width:108px;left:-24px;top:-8px}.t10 #sp .in2>.b{width:84px;right:-26px;bottom:-18px}
.t10 .fm{position:relative;top:0;width:100%;text-align:center;color:#7d0c22;font-family:'Cormorant Garamond',Georgia,serif;font-weight:700;line-height:1.2;font-variant-numeric:lining-nums}
.t10 .om2{width:60px;height:60px;margin:0 auto;border-radius:50%;display:grid;place-items:center;font-size:32px;font-weight:400;background:radial-gradient(#fff8e4,#f1d594);box-shadow:0 0 0 2px #b98a36,0 0 0 6px #fbeac4,0 0 0 7px #b98a36,0 6px 14px #7a4a0044;overflow:hidden}
.t10 .orn{display:flex;align-items:center;gap:8px;width:74%;margin:10px auto 4px;color:#b98428;font-size:13px}
.t10 .orn::before,.t10 .orn::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,#b98428)}
.t10 .orn::after{transform:scaleX(-1)}
.t10 .big{font-size:clamp(68px,22vw,108px);line-height:1;background:linear-gradient(#a8152f,#5e0616);-webkit-background-clip:text;background-clip:text;color:transparent}
.t10 .mon{font-size:clamp(22px,6.5vw,32px)}
.t10 .day{font-size:clamp(16px,4.8vw,21px);margin-top:6px;padding:0 6px}
.t10 .phr{font-size:clamp(16px,4.8vw,21px);margin-top:6px;color:#8c4a12}.t10 .phr b{color:#7d0c22;white-space:nowrap}
.t10 #ts{width:90px;margin:0 auto;touch-action:none;cursor:grab;position:relative;height:190px;z-index:3}
.t10 #ts::before{content:"";display:block;width:4px;height:34px;margin:0 auto;background:repeating-linear-gradient(45deg,#f6dc96 0 2px,#9a6c22 2px 4px)}
.t10 #ts::after{content:"";display:block;width:62px;height:140px;margin:0 auto;background:var(--ts-img) top/contain no-repeat;filter:drop-shadow(0 8px 6px #4a1c0055);transform-origin:50% -34px;animation:t10-swg 3s ease-in-out infinite alternate}
@keyframes t10-swg{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
.t10 #fg{position:absolute;left:50%;top:60px;font-size:30px;animation:t10-pull 2s infinite;transition:opacity .4s}
@keyframes t10-pull{0%{transform:translateY(0)}60%,100%{transform:translateY(46px)}}
.t10 .cdn{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:340px;margin:8px auto 18px;padding:0 16px;filter:blur(9px);opacity:.75;user-select:none;pointer-events:none;transition:filter 1.4s,opacity 1.4s}
.t10 .cdn.clear,.t10:not(.t10-js) .cdn{filter:none;opacity:1;pointer-events:auto}
.t10 .cdn div{padding:10px 0 8px;border-radius:40px 40px 10px 10px;background:linear-gradient(#8d1c30,#4c0a18);border:1.5px solid #d9b265;box-shadow:inset 0 0 0 3px #66101f,inset 0 0 0 4px #d9b26577,0 8px 14px #4a0a1855}
.t10 .cdn b{display:block;font-size:30px;line-height:1.2;color:#fbe7b2;font-variant-numeric:lining-nums tabular-nums}
.t10 .cdn span{display:block;font:500 10px Montserrat,sans-serif;color:#e4c582}

/* Carousels (Events & Story) */
.t10 .car{position:relative;height:448px;min-height:448px;margin:22px 0 8px;perspective:1100px;touch-action:pan-y;overflow:hidden;user-select:none;cursor:grab;outline-offset:-3px}
.t10 .it{position:absolute;left:50%;width:min(74vw,292px);margin-left:calc(min(74vw,292px)/-2);min-height:422px;height:auto;max-height:436px;top:6px;border-radius:22px;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;border:2px solid #c9a45c;box-shadow:0 16px 30px #5a1c2040,inset 0 0 0 5px #fff6,inset 0 0 0 6px #b98a36;transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .5s;will-change:transform}
.t10 .it::-webkit-scrollbar{display:none}
.t10 .it.dr{transition:none}
.t10 .it img{pointer-events:none}
.t10 .cd{background:linear-gradient(160deg,var(--c1),var(--c2));padding:12px 14px 14px;color:var(--w);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px}
.t10 .ev-pic{position:relative;width:100%;height:clamp(120px,36vw,156px);border-radius:14px;overflow:hidden;border:1.5px solid rgba(201,164,92,.85);box-shadow:0 6px 14px rgba(110,31,47,.16);background:rgba(255,255,255,.45);flex:none}
.t10 .ev-pic img{width:100%;height:100%;object-fit:cover;display:block}
.t10 .ev-pic .ev-ic{position:absolute;right:8px;bottom:8px;width:32px;height:32px;border-radius:50%;background:rgba(255,250,240,.92);border:1.5px solid #c9a45c;display:grid;place-items:center;font-size:17px;box-shadow:0 3px 8px rgba(0,0,0,.2)}
.t10 .cd>*{position:relative}
.t10 .cd h3{font-size:22px;margin:6px 0 2px;line-height:1.12;overflow-wrap:anywhere}
.t10 .cd p{font-size:12px;margin:2px 0;line-height:1.35;overflow-wrap:anywhere;max-width:100%}
.t10 .cd .dy{font:600 14.5px 'Playfair Display',serif;margin-top:2px}
.t10 .cd .ev-note{font:italic 500 11px/1.3 Montserrat,sans-serif;color:#5a2530;margin-top:2px;max-width:96%}
.t10 .drs{margin-top:auto;padding:7px 10px;border-radius:14px;background:rgba(255,255,255,.72);font-size:11px;display:flex;align-items:center;justify-content:center;gap:8px;width:100%}
.t10 .sw{width:18px;height:18px;border-radius:50%;border:1px solid rgba(0,0,0,.15);flex:none}
.t10 .ph{background:#fff;padding:9px 9px 0}
.t10 .ph>div,.t10 .ph>img{width:100%;height:330px;object-fit:cover;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:60px}
.t10 .ph p{font:italic 500 14px 'Playfair Display',serif;padding:10px 4px;color:var(--w)}
.t10 .nav{display:flex;gap:14px;align-items:center;justify-content:center}
.t10 .nav button{width:42px;height:42px;border-radius:50%;border:1px solid #d9b265;background:#6e1224;color:#fbe7b2;font-size:20px;line-height:1;touch-action:manipulation}
.t10 .dots{display:flex;gap:8px;justify-content:center;align-items:center}
.t10 .dots i{cursor:pointer;width:10px;height:10px;border-radius:50%;background:#e0c9c4;transition:background .3s,transform .3s;touch-action:manipulation}
.t10 .dots i.a{background:var(--w);transform:scale(1.3)}

/* Banquet Showcase Card, Interactive Map, Location, RSVP & Closing */
.t10 .loc-card{width:90%;max-width:380px;margin:20px auto 16px;padding:7px;border-radius:22px;background:linear-gradient(145deg,#fff8e8,#ecd6a4);border:1.5px solid #c9a45c;box-shadow:0 14px 30px rgba(110,31,47,.18)}
.t10 .loc-inner{background:#fffaf0;border-radius:16px;overflow:hidden;border:1px solid rgba(176,138,69,.4);padding-bottom:16px}
.t10 .venue-pic{position:relative;width:100%;aspect-ratio:16/10;background:#4a101d;overflow:hidden;border-bottom:2px solid #c9a45c}
.t10 .venue-pic img{width:100%;height:100%;object-fit:cover;display:block}
.t10 .venue-badge{position:absolute;left:12px;bottom:10px;padding:4px 12px;border-radius:20px;background:rgba(74,16,29,.88);border:1px solid #d9b265;color:#fbeabf;font:600 9px Montserrat,sans-serif;letter-spacing:.18em;text-transform:uppercase}
.t10 .venue-body{padding:16px 16px 4px}
.t10 .venue-label{font:600 9.5px Montserrat,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#a87c35;margin-bottom:4px}
.t10 .venue-name{font:700 24px/1.2 'Cormorant Garamond','Playfair Display',serif;color:#6e1f2f;overflow-wrap:anywhere}
.t10 .venue-addr{font:500 13.5px/1.6 Montserrat,sans-serif;color:#4a2a30;margin-top:8px;overflow-wrap:anywhere}
.t10 .map{width:92%;max-width:344px;margin:14px auto 0;border-radius:14px;overflow:hidden;border:1.5px solid rgba(176,138,69,.55);box-shadow:0 8px 18px rgba(110,31,47,.14);background:#f3e8d6}
.t10 .t10-map-frame{display:block;width:100%;height:210px;border:0;background:#ece3d2}
.t10 .t10-map-bar{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;padding:11px 12px;min-height:42px;background:linear-gradient(135deg,#fff8eb,#f1dfb9);border-top:1px solid rgba(176,138,69,.45);color:#6e1f2f;font:600 11px/1.2 Montserrat,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;touch-action:manipulation}
.t10 .t10-contacts{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:10px;font-size:12px;font-weight:500}
.t10 .t10-contacts a{color:var(--w);text-decoration:none}
.t10 .med{width:64px;height:64px;border:1px solid var(--g);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:30px;color:var(--w);box-shadow:0 0 18px rgba(201,164,92,.4) inset;overflow:hidden}
.t10 .ft{padding:56px 20px calc(96px + env(safe-area-inset-bottom,0px))}
.t10 #toast{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translate(-50%,20px);background:var(--w);color:#fff;padding:8px 18px;border-radius:20px;font-size:12px;opacity:0;pointer-events:none;transition:.4s;z-index:960}
.t10 #toast.on{opacity:1;transform:translate(-50%,0)}
@media(max-width:768px){.t10{background-attachment:scroll}}
@media(prefers-reduced-motion:reduce){.t10 .cv::after,.t10 .jh,.t10 #cov .scene,.t10 .tw{animation:none!important}}
@media print{.t10-gate,.t10 #fx,.t10 #toast{display:none!important}.t10.t10-locked{height:auto!important;max-height:none!important;overflow:visible!important}.t10 .rv{opacity:1!important;transform:none!important;filter:none!important}.t10 #sp{height:450px!important}.t10 .cdn{filter:none!important;opacity:1!important}}
`;

/* ---------- Render Function ---------- */
/** Render Template 10 SSR HTML combining Shubh_Vivaah_Royal layout with arched couple photo frames. */
export default function render({ guest = {}, wedding = {}, events = [] } = {}) {
  const w = wedding || {};
  const g = guest || {};
  const orderRef = clean(w.order_reference) || clean(w.ref) || '';
  const isT10Match = !w.template_id || w.template_id === 'template-10' || w.template_id === '10';

  const rawBride = clean(w.bride_name) || 'Pari';
  const rawGroom = clean(w.groom_name) || 'Param';
  const brideFirst = clean(w.name_order || w.couple_order) !== 'groom_first';
  const [firstRaw, secondRaw] = brideFirst ? [rawBride, rawGroom] : [rawGroom, rawBride];

  const brideParents = clean(w.bride_parents || w.bride_father || '');
  const groomParents = clean(w.groom_parents || w.groom_father || '');
  const brideAddr = clean(w.bride_address || w.bride_city || '');
  const groomAddr = clean(w.groom_address || w.groom_city || '');

  const bridePhoto = safeImg(
    w.bride_photo || w.bride_photo_url || w.bride_image || w.photo_bride || w.image2
    || (isT10Match && orderRef ? getStoredPhoto(`wedding_bride_photo_${orderRef}`) : '')
  );
  const groomPhoto = safeImg(
    w.groom_photo || w.groom_photo_url || w.groom_image || w.photo_groom || w.image1
    || (isT10Match && orderRef ? getStoredPhoto(`wedding_groom_photo_${orderRef}`) : '')
  );
  const venuePhoto = safeImg(
    w.venue_photo || w.venue_photo_url || w.venue_image || w.banquet_photo || w.banquet_image || w.photo_venue || w.image4
    || (isT10Match && orderRef ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : '')
  );

  // Guest details & Family vs Personal badge rules
  const rawGuest = clean(g.name) || 'Honoured Guest';
  const baseGuest = rawGuest.replace(/\s*(?:&|and)?\s*Family\s*$/i, '').trim() || 'Honoured Guest';
  const isFamily = Boolean(g.with_family || /\bfamily\b/i.test(rawGuest) || /family/i.test(clean(g.category)));
  const guestLine = isFamily ? (/\bfamily\b/i.test(rawGuest) ? esc(rawGuest) : `${esc(baseGuest)} &amp; Family`) : esc(baseGuest);
  const personsCount = Math.max(1, parseInt(g.persons || g.family_members || 1, 10) || 1);
  const partyLabel = isFamily ? 'Family Invitation' : `${personsCount} ${personsCount === 1 ? 'Person' : 'Persons'} · Personal`;

  // Date, Scroll, Countdown & Calendar values
  const offset = clean(w.timezone_offset) || '+05:30';
  const day = dparts(w.event_date || w.date);
  const targetTs = parseWhen(w.event_date || w.date, w.time, offset) ?? parseWhen(w.event_date || w.date, '', offset);
  const dayNum = day ? String(day.d) : '--';
  const monthYear = day ? `${MONTHS[day.mo - 1]} ${day.y}` : 'Date To Be Announced';
  const fullDateLabel = day ? `${weekday(day)}, ${longDate(day)}` : 'Auspicious Date';
  const timeText = fmtTime(w.time);

  // Venue & Map details
  const venueName = clean(w.venue_name || w.venue_title || w.venue || w.banquet_name) || 'Raj Vilas Palace';
  const venueAddr = clean(w.venue_address || w.address || w.city) || 'Amer Road, near Jal Mahal, Jaipur';
  const rawCustomMap = clean(w.map_url);
  const hasNavMapUrl = /^https?:\/\//i.test(rawCustomMap) && !rawCustomMap.includes('/embed') && !rawCustomMap.includes('output=embed');
  const mapUrl = hasNavMapUrl ? esc(rawCustomMap) : esc(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName}, ${venueAddr}`)}`);
  const dirUrl = hasNavMapUrl ? esc(rawCustomMap) : esc(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${venueName}, ${venueAddr}`)}`);
  const embedMapUrl = buildEmbedUrl(rawCustomMap, venueName, venueAddr);

  const stCal = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const calUrl = targetTs
    ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${firstRaw} & ${secondRaw} Wedding`)}&dates=${stCal(targetTs)}/${stCal(targetTs + 4 * 36e5)}&location=${encodeURIComponent(`${venueName}, ${venueAddr}`)}`
    : '';

  const rawInvocation = clean(w.invocation);
  const invocation = rawInvocation && [...rawInvocation].length <= 3
    ? rawInvocation
    : (/bismillah|allah|786|nikah|jannat|noor/i.test(rawInvocation) ? '☪'
      : /waheguru|satnam|ik\s*onkar|ek\s*onkar|khanda/i.test(rawInvocation) ? 'ੴ'
      : /jesus|christ|amen|lord|hallelujah/i.test(rawInvocation) ? '✞'
      : (!rawInvocation || /ॐ|om|শ্রী|shree|shri|ganesh|shubh|vivah|prajapataye|প্রজাপতয়ে|নমঃ/i.test(rawInvocation) ? 'ॐ' : '❖'));
  const inviteLine = clean(w.message) || 'request the pleasure of your company at their wedding';
  const hostFamilies = clean(w.footer_text) || clean(w.families) || `The ${firstRaw} & ${secondRaw} Families`;
  const closingText = clean(w.footer_text) || `With love, the ${firstRaw} & ${secondRaw} families`;
  const contacts = lines(w.rsvp_contacts);
  const defaultMusic = safeAudioUrl(w.music_url) || 'invitation.mp3';

  // Events list formatted into Shubh_Vivaah_Royal warm pastel carousel cards
  const evsList = Array.isArray(events) && events.length ? events : [
    { event_name: 'Mata Pujan', event_date: '2027-02-10', event_time: '11:00 AM', venue: venueName },
    { event_name: 'Haldi', event_date: '2027-02-11', event_time: '10:00 AM', venue: venueName },
    { event_name: 'Mehendi', event_date: '2027-02-11', event_time: '5:00 PM', venue: venueName },
    { event_name: 'Sangeet', event_date: '2027-02-12', event_time: '7:30 PM', venue: venueName },
    { event_name: 'Baraat & Pheras', event_date: w.event_date || w.date || '2027-02-14', event_time: w.time || '8:00 PM', venue: venueName }
  ];

  const eventsHtml = evsList.map(ev => {
    const evName = clean(ev.event_name || ev.name) || 'Celebration';
    const prof = styleOf(evName);
    const ic = clean(ev.ic) || prof.ic;
    const evImg = safeImg(ev.image_url || ev.photo || ev.event_photo) || prof.img;
    const ep = dparts(ev.event_date || ev.date);
    const et = fmtTime(ev.event_time || ev.time);
    const evDay = ep ? `${weekday(ep).slice(0, 3)}, ${shortDate(ep)}` : clean(ev.event_date || ev.date);
    const evPlace = clean(ev.venue || ev.location || ev.place) || venueName;
    const evNote = clean(ev.note || ev.comment || ev.description || ev.event_comment);
    const dress = clean(ev.dress || ev.dress_code) || prof.dress;
    const sw = Array.isArray(ev.sw) && ev.sw.length ? ev.sw : prof.sw;
    const swBg = sw.length > 1 ? `linear-gradient(135deg,${esc(sw[0])} 50%,${esc(sw[1])} 50%)` : esc(sw[0]);

    return `
      <div class="it cd" style="--c1:${esc(ev.a || prof.a)};--c2:${esc(ev.b || prof.b)}">
        <div class="ev-pic">
          <img src="${esc(evImg)}" alt="${esc(evName)}" loading="lazy" decoding="async" onerror="this.remove()">
          <span class="ev-ic" aria-hidden="true">${esc(ic)}</span>
        </div>
        <h3>${esc(evName)}</h3>
        ${evDay ? `<p class="dy">${esc(evDay)}</p>` : ''}
        ${et ? `<p>⏰ ${esc(et)}</p>` : ''}
        ${evPlace ? `<p>📍 ${esc(evPlace)}</p>` : ''}
        ${evNote ? `<p class="ev-note">${esc(evNote)}</p>` : ''}
        <div class="drs"><b class="sw" style="background:${swBg}"></b>${esc(dress)}</div>
      </div>`;
  }).join('');
  const displayVenuePhoto = venuePhoto || './assets/template-06-shubho-bibaho.webp';

  // Story photo cards
  const storyPhotos = [
    { src: clean(w.image3) || venuePhoto, cap: 'Where it all began' },
    { src: bridePhoto, cap: 'Our first trip' },
    { src: groomPhoto, cap: 'The proposal' },
    { src: '', cap: 'Forever starts now' }
  ];
  const storyHtml = storyPhotos.map((item, i) => `
    <div class="it ph">
      ${item.src
        ? `<img src="${esc(item.src)}" alt="${esc(item.cap)}" loading="lazy" decoding="async" onerror="this.outerHTML='<div style=\\'background:linear-gradient(160deg,${STORY_GRADS[i % 4]})\\'>${STORY_MARKS[i % 4]}</div>'">`
        : `<div style="background:linear-gradient(160deg,${STORY_GRADS[i % 4]})">${STORY_MARKS[i % 4]}</div>`}
      <p>${esc(item.cap)}</p>
    </div>`).join('');

  // Couple arched frames (Kept strictly from previous design's arched portrait layout!)
  const coupleCols = brideFirst
    ? [
        { name: rawBride, role: 'Bride', rel: 'Daughter of', parents: brideParents, addr: brideAddr, photo: bridePhoto },
        { name: rawGroom, role: 'Groom', rel: 'Son of', parents: groomParents, addr: groomAddr, photo: groomPhoto }
      ]
    : [
        { name: rawGroom, role: 'Groom', rel: 'Son of', parents: groomParents, addr: groomAddr, photo: groomPhoto },
        { name: rawBride, role: 'Bride', rel: 'Daughter of', parents: brideParents, addr: brideAddr, photo: bridePhoto }
      ];

  const dv = '<div class="dv">❖</div>';

  return `
<link rel="stylesheet" href="${FONT_HREF}" media="print" onload="this.media='all'">
<style>${STYLE}${PRIME_FOOTER_CSS}</style>
<noscript><style>.t10-gate,.t10 #fx,.t10 #toast{display:none!important}.t10.t10-locked{height:auto!important;max-height:none!important;overflow:visible!important}.t10 .rv{opacity:1!important;transform:none!important;filter:none!important}.t10 #sp{height:450px!important}.t10 .cdn{filter:none!important;opacity:1!important}</style></noscript>
<div class="t10 t10-js t10-locked" data-template="template-10" data-when="${esc(String(targetTs ?? ''))}" data-venue="${esc(venueName)}" data-address="${esc(venueAddr)}" data-map="${mapUrl}" data-music="${esc(defaultMusic)}">
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <symbol id="t10-crest" viewBox="0 0 84 32"><path fill="currentColor" d="M42 0c3 7 7 9 6 14c6-7 13-4 11 2c-1 4-7 4-7 0c-3 5 3 11 11 7c6-3 12 0 21 7H0c9-7 15-10 21-7c8 4 14-2 11-7c0 4-6 4-7 0c-2-6 5-9 11-2c-1-5 3-7 6-14z"/><circle cx="42" cy="22" r="3.5" fill="#fff3cf"/></symbol>
  </svg>
  <canvas id="fx" aria-hidden="true"></canvas>
  <div id="toast" role="status" aria-live="polite"></div>

  <!-- Act I: 3D Velvet Book Cover (.t10-gate) — Starts immediately visible at opacity: 1 -->
  <div class="t10-gate" id="cov" role="dialog" tabindex="0" aria-label="Wedding invitation book" data-open>
    <div class="stage" id="stage">
      <div class="scene">
        <div class="bg" aria-hidden="true">
          <img class="t10-cov-bg" src="./assets/template-10-cover.webp" alt="" width="640" height="960" fetchpriority="high" decoding="async">
        </div>
        <div class="under" id="un" aria-hidden="true">${esc(invocation)}</div>
        <div class="book" id="bk">
          <div class="leaf l2" aria-hidden="true"></div>
          <div class="leaf l1" aria-hidden="true"></div>
          <div class="flip">
            <div class="cv" id="cvt">
              <div class="in3">
                <div class="hd" style="--d:0.2s">A Special Wedding Invitation</div>
                <div class="dv" style="--d:0.36s">❖</div>
                <div class="sc2 gold t10-fit" style="--d:0.52s">${esc(firstRaw)}</div>
                <div class="am" style="--d:0.68s">&amp;</div>
                <div class="sc2 gold t10-fit" style="--d:0.84s">${esc(secondRaw)}</div>
                ${dv}
                <div class="ci" style="--d:1.16s">Cordially Invited</div>
                <div class="gs gold" style="--d:1.32s">${guestLine}</div>
                <div class="pt" style="--d:1.48s">${esc(partyLabel)}</div>
                <div class="dv" style="--d:1.64s">❖</div>
                <div class="ho" style="--d:1.8s">${esc(hostFamilies)}</div>
              </div>
            </div>
            <div class="lin" aria-hidden="true"></div>
          </div>
        </div>
        <div class="glow" aria-hidden="true"></div>
        <i class="jh j0" aria-hidden="true"></i>
        <i class="jh j1" aria-hidden="true"></i>
        <i class="jh j2" aria-hidden="true"></i>
        <i class="jh j3" aria-hidden="true"></i>
        ${COVER_TWINKLES.map(([lx, ty, dl]) => `<i class="tw" style="left:${lx}%;top:${ty}%;animation-delay:${dl}s" aria-hidden="true"></i>`).join('')}
      </div>
    </div>
    <button type="button" id="tap" data-open><div class="dot" aria-hidden="true"></div>Tap the book to open</button>
  </div>

  <main id="app">
    <!-- Section 1: Palace Arch (#p1) + Arched Bride/Groom Photo Frames -->
    <section id="p1">
      <div class="scene">
        <div class="inv">
          <div class="fam">Together with their families</div>
          <div class="duo" id="duo">
            ${coupleCols.map(c => `
              <div class="person">
                <p class="role">${esc(c.role)}</p>
                <div class="frame">
                  <svg class="crest" viewBox="0 0 84 32" aria-hidden="true"><use href="#t10-crest"/></svg>
                  <div class="shot">${c.photo
                    ? `<img src="${esc(c.photo)}" alt="${esc(c.name)}" style="object-position:50% 20%" loading="lazy" decoding="async" onerror="this.parentNode.innerHTML='<em>${esc(c.name[0] || '')}</em><small>${esc(c.role)} photo</small>'">`
                    : `<em>${esc(c.name[0] || '')}</em><small>${esc(c.role)}'s photo</small>`}</div>
                </div>
                <div class="nm-slot"><h1 class="nm t10-fit" ${getCoupleNameAttrs(c.name)}>${esc(c.name)}</h1></div>
                ${c.parents ? `<div class="of">${esc(c.rel)}</div><div class="pr">${esc(c.parents)}</div>` : ''}
                ${c.addr ? `<div class="addr">${esc(c.addr)}</div>` : ''}
              </div>
            `).join('')}
            <span class="amp" aria-hidden="true">&amp;</span>
          </div>
          <p class="iv">${esc(inviteLine)}</p>
          <div class="ar" aria-hidden="true">↓</div>
        </div>
      </div>
    </section>

    <!-- Section 2: Save the Date Royal Farman Tassel Scroll -->
    <section id="sd" class="dates-section">
      <h2 class="sdh rv">Save the date</h2>
      <p id="hint" class="rv">Tap or pull the tassel</p>
      <div class="rod" aria-hidden="true"></div>
      <div id="sp">
        <div class="in2">
          <img class="a" src="./assets/template-10-r1.webp" alt="" loading="lazy" decoding="async" aria-hidden="true">
          <img class="b" src="./assets/template-10-r2.webp" alt="" loading="lazy" decoding="async" aria-hidden="true">
          <div class="fm">
            <div class="om2" aria-hidden="true">${esc(invocation)}</div>
            <div class="orn" aria-hidden="true">❖</div>
            <div class="big" id="dd">${esc(dayNum)}</div>
            <div class="mon" id="dm">${esc(monthYear)}</div>
            <div class="orn" aria-hidden="true">❖</div>
            <p class="day">${esc(fullDateLabel)}</p>
            ${timeText ? `<p class="phr">Pheras at <b>${esc(timeText)}</b></p>` : ''}
          </div>
        </div>
      </div>
      <div id="roll"><i class="seal" aria-hidden="true">${esc(invocation)}</i></div>
      <div id="ts" role="button" tabindex="0" aria-label="Pull the tassel to reveal the wedding date" aria-expanded="false"><span id="fg" aria-hidden="true">👆</span></div>
      <div class="cdn" id="cdn" aria-hidden="true">
        <div><b id="t10CdD">--</b><span>Days</span></div>
        <div><b id="t10CdH">--</b><span>Hours</span></div>
        <div><b id="t10CdM">--</b><span>Minutes</span></div>
        <div><b id="t10CdS">--</b><span>Seconds</span></div>
      </div>
      ${calUrl ? `<a class="btn f" id="cal" href="${calUrl}" target="_blank" rel="noopener noreferrer">Add to calendar</a>` : ''}
    </section>

    <!-- Section 3: Wedding Festivities Carousel -->
    <section class="events-section">
      <div class="sm rv">Wedding</div>
      <h2 class="rv" style="font-size:30px;color:var(--w)">Festivities</h2>
      <div class="car" id="c1">${eventsHtml}</div>
      <div class="dots" id="d1"></div>
    </section>

    <!-- Section 4: Our Story Photo Carousel -->
    <section>
      <div class="sm rv">Our</div>
      <h2 class="rv" style="font-size:30px;color:var(--w)">Story</h2>
      <div class="car" id="c2" style="height:440px">${storyHtml}</div>
      <div class="dots" id="d2"></div>
    </section>

    <!-- Section 5: Location, Banquet Showcase, Map, Actions & Unified RSVP -->
    <section class="venue-section" id="location">
      <div class="sm rv">Location</div>
      <h2 class="rv" style="font-size:30px;color:var(--w)">How to Reach</h2>
      <div class="loc-card rv">
        <div class="loc-inner">
          <div class="venue-pic">
            <img src="${esc(displayVenuePhoto)}" alt="${esc(venueName)}" loading="lazy" decoding="async" onerror="this.remove()">
            <span class="venue-badge">Royal Banquet Venue</span>
          </div>
          <div class="venue-body">
            <div class="venue-label">Wedding Banquet</div>
            <h3 class="venue-name">${esc(venueName)}</h3>
            <p class="venue-addr">📍 ${esc(venueAddr)}</p>
          </div>
          <div class="map" id="map">
            ${embedMapUrl ? `<iframe class="t10-map-frame" title="${esc(venueName)} Location Map" src="${esc(embedMapUrl)}" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>` : ''}
            <a class="t10-map-bar" id="map-open-link" href="${mapUrl}" target="_blank" rel="noopener noreferrer">📍 Open in Google Maps ↗</a>
          </div>
        </div>
      </div>
      <div class="t10-vbtns" style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;padding:0 16px">
        <a class="btn f" id="dir" href="${dirUrl}" target="_blank" rel="noopener noreferrer">Get directions</a>
        <button type="button" class="btn" id="cp">Copy address</button>
        <button type="button" class="btn f royal-rsvp-launch-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" aria-label="Respond to Invitation RSVP" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;"><span class="royal-rsvp-icon" aria-hidden="true">💌</span> Respond · RSVP</button>
      </div>
      ${contacts.length ? `<div class="t10-contacts">${contacts.map(c => `<a href="tel:${esc(c.replace(/[^\d+]/g, ''))}">📞 ${esc(c)}</a>`).join('')}</div>` : ''}
    </section>

    <!-- Section 6: Closing -->
    <section class="ft">
      <div class="med rv" style="margin:0 auto 18px;color:var(--w);border-color:var(--w)">${esc(invocation)}</div>
      <h2 class="rv" style="font-size:28px;color:var(--w);line-height:1.25">We can’t wait to<br>celebrate with you</h2>
      <p class="rv pf" style="font-style:italic;margin-top:18px;color:var(--tx)">${esc(closingText)}</p>
      ${renderPrimeFooter({ color: '#4a2a30' })}
    </section>
  </main>
</div>`;
}

/* ---------- Interactive Mount ---------- */
/** Mount Template 10 interactive book gate, pyrotechnics, tassel farman scroll, carousels, and cleanup. */
export function mount(root) {
  const host = root?.classList?.contains('t10') ? root : root?.querySelector?.('.t10') || root;
  if (!host) return () => {};
  if (typeof host._t10Cleanup === 'function') host._t10Cleanup();

  const doc = host.ownerDocument || (typeof document !== 'undefined' ? document : null);
  const win = doc?.defaultView || (typeof window !== 'undefined' ? window : null);
  const $ = s => (typeof host.querySelector === 'function' ? host.querySelector(s) : null);
  const $$ = s => (typeof host.querySelectorAll === 'function' ? [...host.querySelectorAll(s)] : []);

  const undo = [];
  const timers = [];
  const intervals = [];
  const rafs = new Set();
  const later = (fn, ms) => { const tid = setTimeout(fn, ms); timers.push(tid); return tid; };
  const on = (tg, e, f, o) => {
    if (tg && typeof tg.addEventListener === 'function') {
      tg.addEventListener(e, f, o);
      undo.push(() => tg.removeEventListener?.(e, f, o));
    }
  };

  host.classList?.add('t10-js');
  const reduceMotion = Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  /* 1. Batched single-pass name fitting (cover & couple names) */
  function fitAllNames() {
    const els = $$('.t10-fit:not(.nm)').filter(el => el && el.style);
    if (els.length) {
      for (const el of els) el.style.fontSize = '';
      const updates = [];
      for (const el of els) {
        const mw = el.parentElement?.clientWidth || el.clientWidth || 240;
        const sw = el.scrollWidth;
        if (sw > mw && mw > 0) {
          const cur = win && typeof win.getComputedStyle === 'function' ? parseFloat(win.getComputedStyle(el).fontSize || '28') : 28;
          updates.push({ el, next: Math.max(12, cur * (mw / sw) * 0.94) });
        }
      }
      for (const u of updates) u.el.style.fontSize = `${u.next}px`;
    }
    fitCoupleNames(host, '#duo .nm', { maxLines: 2, minPx: 14 });
  }
  on(win, 'resize', fitAllNames);
  if (doc?.fonts?.ready && typeof doc.fonts.ready.then === 'function') {
    doc.fonts.ready.then(fitAllNames).catch(() => {});
  }
  if (typeof requestAnimationFrame === 'function') {
    const fid = requestAnimationFrame(fitAllNames);
    rafs.add(fid);
  } else {
    fitAllNames();
  }

  /* 2. Music (handled via global floating dock in index.html; standalone audio fallback only when host missing) */
  const rawM10 = String(host.dataset?.music || 'invitation.mp3');
  const resolvedM10 = rawM10.startsWith('../music/') ? './music/' + rawM10.slice(9) : rawM10;
  const audioEl = (win && typeof win.__startWeddingMusic === 'function')
    ? null
    : ($('.t10-audio') || (typeof Audio !== 'undefined' ? new Audio(resolvedM10) : null));
  if (audioEl) {
    audioEl.loop = true;
    if (win && win.__t10Audio && win.__t10Audio !== audioEl) {
      try { win.__t10Audio.pause(); } catch {}
    }
    if (win) win.__t10Audio = audioEl;
    undo.push(() => {
      try { audioEl.pause(); } catch {}
      if (win && win.__t10Audio === audioEl) win.__t10Audio = null;
    });
  }

  /* 3. Canvas Phuljhari Sparklers & Rose-Petal Confetti (#fx) */
  const cv = $('#fx');
  const cx = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
  let fxRaf = 0;
  let dead = false;
  function sizeFx() {
    if (!cv) return;
    const nw = win?.innerWidth || 390;
    const nh = win?.innerHeight || 844;
    if (cv.width !== nw || cv.height !== nh) {
      cv.width = nw;
      cv.height = nh;
    }
  }
  sizeFx();
  on(win, 'resize', sizeFx, { passive: true });

  function phuljhari() {
    if (reduceMotion || doc?.hidden || !cx || !cv || typeof requestAnimationFrame !== 'function') return;
    if (fxRaf) cancelAnimationFrame(fxRaf);
    const W = cv.width; const H = cv.height;
    const u = Math.min(W, 520) / 400; const t0 = performance.now(); const R = Math.random;
    let S = [];
    const src = [[0.08, 0.96, 1], [0.92, 0.96, 1], [0.16, 0.42, 0], [0.84, 0.42, 0]];
    const fr = now => {
      if (dead || doc?.hidden) { cx.clearRect(0, 0, W, H); return; }
      const t = Math.max(0, now - t0) / 1000;
      cx.clearRect(0, 0, W, H);
      cx.globalCompositeOperation = 'source-over';
      cx.fillStyle = `rgba(35,3,14,${0.62 * Math.max(0, Math.min(1, t * 3, (5 - t) / 1.2))})`;
      cx.fillRect(0, 0, W, H);
      cx.globalCompositeOperation = 'lighter';
      if (t < 4) {
        src.forEach(([a, b, f]) => {
          const x = a * W; const y = b * H;
          for (let k = 0; k < (f ? 7 : 6); k++) {
            const g = f ? -1.57 + (R() - 0.5) * 0.8 + (a < 0.5 ? 0.15 : -0.15) : R() * 6.283;
            const s = (f ? 6 + R() * 7 : 2 + R() * 5) * u;
            S.push({ x, y, vx: Math.cos(g) * s, vy: Math.sin(g) * s, g: f ? 0.24 : 0.07, l: f ? 30 + R() * 30 : 10 + R() * 16 });
          }
          const q = cx.createRadialGradient(x, y, 0, x, y, 34 * u);
          q.addColorStop(0, '#fffbe0');
          q.addColorStop(0.25, '#ffc13baa');
          q.addColorStop(1, '#ff800000');
          cx.fillStyle = q;
          cx.fillRect(x - 34 * u, y - 34 * u, 68 * u, 68 * u);
        });
      }
      cx.lineCap = 'round';
      S = S.filter(p => {
        p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.975; p.l--;
        cx.strokeStyle = `hsla(${36 + R() * 18},100%,${60 + R() * 35}%,${Math.min(1, p.l / 12)})`;
        cx.lineWidth = (R() < 0.08 ? 3 : 1.4) * u;
        cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * 1.8, p.y - p.vy * 1.8); cx.stroke();
        return p.l > 0;
      });
      if (t < 5) { fxRaf = requestAnimationFrame(fr); rafs.add(fxRaf); }
      else cx.clearRect(0, 0, W, H);
    };
    fxRaf = requestAnimationFrame(fr);
    rafs.add(fxRaf);
  }

  function celebrate() {
    if (reduceMotion || doc?.hidden || !cx || !cv || typeof requestAnimationFrame !== 'function') return;
    if (fxRaf) cancelAnimationFrame(fxRaf);
    const W = cv.width; const H = cv.height; const R = Math.random;
    let P = [];
    for (let k = 0; k < 170; k++) {
      const left = k % 2;
      P.push({ x: left ? 0 : W, y: H * 0.72, vx: (left ? 1 : -1) * (1 + R() * W / 55), vy: -6 - R() * 12, petal: 0, c: ['#d9a83f', '#8e1026', '#fbe39a', '#e8647a', '#fff3cf'][k % 5], s: 4 + R() * 5, r: R() * 6, l: 150 + R() * 60 });
    }
    for (let k = 0; k < 70; k++) {
      P.push({ x: R() * W, y: -R() * H * 0.6, vx: R() - 0.5, vy: 2 + R() * 2, petal: 1, c: ['#9c0f28', '#c01f3a', '#7a0a1e', '#e2556b'][k % 4], s: 7 + R() * 7, r: R() * 6, l: 320 });
    }
    const fr = () => {
      if (dead || doc?.hidden) { cx.clearRect(0, 0, W, H); return; }
      cx.globalCompositeOperation = 'source-over';
      cx.clearRect(0, 0, W, H);
      P = P.filter(p => {
        if (p.petal) p.x += p.vx + Math.sin(p.r) * 1.2;
        else { p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.3; p.x += p.vx; }
        p.y += p.vy; p.r += 0.07; p.l--;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(1, 0.35 + Math.abs(Math.cos(p.r * 1.7)) * 0.65);
        cx.globalAlpha = Math.max(0, Math.min(1, p.l / 40)); cx.fillStyle = p.c;
        if (p.petal) {
          const s = p.s;
          cx.beginPath(); cx.moveTo(0, s); cx.bezierCurveTo(-s * 1.5, 0, -s * 0.7, -s * 1.2, 0, -s * 0.6);
          cx.bezierCurveTo(s * 0.7, -s * 1.2, s * 1.5, 0, 0, s); cx.fill();
        } else {
          cx.fillRect(-p.s / 2, -p.s, p.s, p.s * 1.8);
        }
        cx.restore();
        return p.l > 0 && p.y < H + 30;
      });
      if (P.length) { fxRaf = requestAnimationFrame(fr); rafs.add(fxRaf); }
      else cx.clearRect(0, 0, W, H);
    };
    fxRaf = requestAnimationFrame(fr);
    rafs.add(fxRaf);
  }

  /* 4. Front 3D Book Open Flow (.t10-gate) */
  const gate = $('.t10-gate') || $('#cov');
  const bk = $('#bk');
  const stageEl = $('#stage');
  const openTriggers = $$('[data-open]');
  let opened = false;

  function openBook() {
    if (opened || !gate) return;
    opened = true;
    gate.classList?.add('open', 't10-open');
    bk?.classList?.add('open');
    doc?.body?.classList?.add('t10-opening');

    if (win) {
      let mutedStored = false;
      try { mutedStored = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('guest_music_muted') === 'true'; } catch {}
      const isMuted = mutedStored
        || (typeof win.__isMusicMutedByUser === 'function' && win.__isMusicMutedByUser());
      if (!isMuted && typeof win.__startWeddingMusic === 'function') {
        try { win.__startWeddingMusic(false); } catch {}
      } else if (!isMuted && audioEl && audioEl.paused) {
        audioEl.play().catch(() => {});
      }
      if (typeof win.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
        try { win.dispatchEvent(new CustomEvent('invitation-unveiled')); } catch {}
      }
      if (doc?.body?.classList) doc.body.classList.add('invitation-unveiled');
      if (typeof win.__updateRoyalDockVisibility === 'function') {
        try { win.__updateRoyalDockVisibility(); } catch {}
      }
    }

    const durScale = reduceMotion ? 0 : 1;
    later(() => {
      stageEl?.classList?.add('zoom');
      doc?.body?.classList?.remove('t10-opening');
    }, 1400 * durScale);
    later(() => {
      gate.classList?.add('gone');
      host.classList?.remove('t10-locked');
      phuljhari();
    }, 2500 * durScale);
    later(() => gate.remove?.(), 3500 * durScale);
  }

  on(gate, 'click', openBook);
  on(gate, 'touchend', openBook, { passive: true });
  on(gate, 'keydown', e => {
    if (e && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault?.();
      openBook();
    }
  });
  openTriggers.forEach(tr => {
    if (tr !== gate) {
      on(tr, 'click', e => { e?.stopPropagation?.(); openBook(); });
      on(tr, 'touchend', e => { e?.stopPropagation?.(); openBook(); }, { passive: true });
    }
  });

  /* 5. Live Countdown */
  const rawWhen = host.dataset?.when ?? host.getAttribute?.('data-when');
  const when = Number(rawWhen);
  const cdNodes = { d: $('#t10CdD'), h: $('#t10CdH'), m: $('#t10CdM'), s: $('#t10CdS') };
  if (when && !Number.isNaN(when)) {
    const tick = () => {
      const s = Math.max(0, Math.floor((when - Date.now()) / 1000));
      if (cdNodes.d) cdNodes.d.textContent = pad(Math.floor(s / 86400));
      if (cdNodes.h) cdNodes.h.textContent = pad(Math.floor((s % 86400) / 3600));
      if (cdNodes.m) cdNodes.m.textContent = pad(Math.floor((s % 3600) / 60));
      if (cdNodes.s) cdNodes.s.textContent = pad(s % 60);
    };
    tick();
    intervals.push(setInterval(tick, 1000));
  }

  /* 6. Tassel-Pull Royal Farman Reveal */
  const sp = $('#sp');
  const sd = $('#sd');
  const ts = $('#ts');
  const fg = $('#fg');
  const hint = $('#hint');
  const cdn = $('#cdn');
  if (sp && ts) {
    let pr = 0; let y0 = 0; let dn = 0; let done = 0; let dragMoved = 0;
    const setP = p => {
      pr = clamp(p, 0, 1);
      if (sp.style) sp.style.height = `${pr * 450}px`;
      sd?.classList?.toggle('opening', pr > 0);
      if (fg?.style) fg.style.opacity = pr > 0 ? '0' : '';
      if (pr >= 1 && !done) {
        done = 1;
        ts.setAttribute?.('aria-expanded', 'true');
        if (hint?.style) hint.style.visibility = 'hidden';
        celebrate();
        cdn?.classList?.add('clear');
        cdn?.removeAttribute?.('aria-hidden');
      }
    };
    const animateScrollOpen = () => {
      if (done || typeof requestAnimationFrame !== 'function') { setP(1); return; }
      const t0 = performance.now(); const s0 = pr;
      const step = now => {
        if (dead) return;
        const k = Math.min(1, (now - t0) / 1100);
        setP(s0 + (1 - s0) * k);
        if (k < 1) { const rid = requestAnimationFrame(step); rafs.add(rid); }
      };
      const rid = requestAnimationFrame(step);
      rafs.add(rid);
    };
    on(ts, 'pointerdown', e => {
      if (done) return;
      dn = 1; dragMoved = 0;
      y0 = (e.clientY || 0) - pr * 220;
      try { ts.setPointerCapture?.(e.pointerId); } catch {}
    });
    on(ts, 'pointermove', e => {
      if (!dn || done) return;
      dragMoved = 1;
      setP(((e.clientY || 0) - y0) / 220);
    });
    const releaseTassel = () => {
      if (!dn) return;
      dn = 0;
      if (!dragMoved || pr > 0.15) animateScrollOpen();
      else setP(0);
    };
    on(ts, 'pointerup', releaseTassel);
    on(ts, 'pointercancel', releaseTassel);
    on(ts, 'click', () => { if (!dragMoved) animateScrollOpen(); });
    on(ts, 'keydown', e => {
      if (e && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault?.(); animateScrollOpen(); }
    });
  }

  /* 7. 3D Swipeable Carousels (#c1 Festivities, #c2 Story) */
  function initCarousel(elId, dotId) {
    const el = $(elId);
    const dt = $(dotId);
    if (!el || !dt) return;
    const cards = [...(el.children || [])];
    const n = cards.length;
    if (!n) return;

    let i = 0; let x0 = 0; let y0 = 0; let dx = 0; let dg = 0;
    dt.innerHTML = cards.map(() => '<i></i>').join('');
    const dotEls = [...(dt.children || [])];

    if (doc?.createElement && typeof dt.before === 'function') {
      const nav = doc.createElement('div');
      nav.className = 'nav';
      const mkBtn = (sym, label, stepDelta) => {
        const b = doc.createElement('button');
        b.type = 'button';
        b.textContent = sym;
        b.setAttribute('aria-label', label);
        on(b, 'click', () => go(i + stepDelta));
        return b;
      };
      dt.before(nav);
      nav.append(mkBtn('‹', 'Previous card', -1), dt, mkBtn('›', 'Next card', 1));
    }

    function lay() {
      const W = Math.min(el.clientWidth || 360, 420);
      const off = dx / (W * 0.6);
      cards.forEach((c, k) => {
        let d = (((k - i) % n) + n) % n;
        if (d > n / 2) d -= n;
        d += off;
        const a = Math.abs(d);
        const m = clamp(d, -1, 1);
        if (c.style) {
          c.style.transform = `translate3d(${d * W * 0.4}px,0,${-a * 150}px) rotateY(${-m * 35}deg)`;
          c.style.opacity = a < 1.6 ? String(1 - a * 0.25) : '0';
          c.style.zIndex = String(100 - Math.round(a * 10));
          c.style.pointerEvents = a < 1.6 ? 'auto' : 'none';
        }
      });
      dotEls.forEach((dEl, k) => { dEl.className = k === i ? 'a' : ''; });
    }
    function go(k) { i = ((k % n) + n) % n; dx = 0; lay(); }

    dotEls.forEach((dEl, k) => on(dEl, 'click', () => go(k)));
    el.tabIndex = 0;
    on(el, 'keydown', e => {
      if (e.key === 'ArrowLeft') go(i - 1);
      else if (e.key === 'ArrowRight') go(i + 1);
    });
    on(el, 'dragstart', e => e.preventDefault?.());
    on(el, 'pointerdown', e => { dg = 1; x0 = e.clientX || 0; y0 = e.clientY || 0; dx = 0; });
    on(el, 'pointermove', e => {
      if (!dg) return;
      const x = (e.clientX || 0) - x0;
      if (dg === 1) {
        if (Math.abs(x) < 8 || Math.abs(x) < Math.abs((e.clientY || 0) - y0)) return;
        dg = 2;
        el.setPointerCapture?.(e.pointerId);
        cards.forEach(c => c.classList?.add('dr'));
      }
      dx = x;
      lay();
    });
    const endPtr = e => {
      if (!dg) return;
      const was = dg;
      dg = 0;
      cards.forEach(c => c.classList?.remove('dr'));
      if (was === 2) {
        go(i + (dx < -40 ? 1 : dx > 40 ? -1 : 0));
      } else if (el.getBoundingClientRect) {
        const r = el.getBoundingClientRect();
        const p = (e.clientX || 0) - r.left - r.width / 2;
        if (Math.abs(p) > r.width * 0.3) go(i + Math.sign(p));
      }
    };
    on(el, 'pointerup', endPtr);
    on(el, 'pointercancel', () => { dg = 0; cards.forEach(c => c.classList?.remove('dr')); go(i); });
    on(win, 'resize', lay);
    lay();
  }
  initCarousel('#c1', '#d1');
  initCarousel('#c2', '#d2');

  /* 8. Section Reveals */
  const secs = $$('section');
  if (typeof IntersectionObserver !== 'undefined' && secs.length) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        e.target.classList?.toggle('vis', e.isIntersecting);
        if (e.isIntersecting) e.target.querySelectorAll?.('.rv')?.forEach(r => r.classList?.add('in'));
      });
    }, { threshold: 0.15 });
    secs.forEach(s => io.observe(s));
    undo.push(() => io.disconnect());
  } else {
    secs.forEach(s => {
      s.classList?.add('vis');
      s.querySelectorAll?.('.rv')?.forEach(r => r.classList?.add('in'));
    });
  }

  /* 9. Toast, Copy Address, Map Click & RSVP Trigger */
  const toastEl = $('#toast');
  let toastTid = 0;
  const showToast = txt => {
    if (!toastEl) return;
    toastEl.textContent = txt;
    toastEl.classList?.add('on');
    clearTimeout(toastTid);
    toastTid = later(() => toastEl.classList?.remove('on'), 1800);
  };

  on($('#map'), 'click', e => {
    if (e?.target?.closest?.('a, iframe')) return;
    const url = host.dataset?.map;
    if (url) win?.open?.(url, '_blank', 'noopener');
  });

  on($('#cp'), 'click', async () => {
    const full = [host.dataset?.venue, host.dataset?.address].filter(Boolean).join(', ');
    let ok = false;
    try {
      if (win?.navigator?.clipboard?.writeText) { await win.navigator.clipboard.writeText(full); ok = true; }
    } catch {}
    if (!ok && doc?.createElement && doc?.execCommand) {
      const ta = doc.createElement('textarea');
      ta.value = full;
      doc.body?.appendChild?.(ta);
      ta.select?.();
      try { ok = doc.execCommand('copy'); } catch {}
      ta.remove?.();
    }
    showToast(ok ? 'Address copied' : `Address: ${full}`);
  });

  const openRsvpBtn = $('#open-rsvp-modal-btn');
  if (openRsvpBtn) {
    on(openRsvpBtn, 'click', e => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      if (win && typeof win.__openRoyalRsvpModal === 'function') win.__openRoyalRsvpModal();
      else doc?.getElementById?.('royalDockRsvp')?.click?.();
    });
  }

  const cleanup = () => {
    dead = true;
    if (fxRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(fxRaf);
    rafs.forEach(id => { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); });
    rafs.clear();
    timers.forEach(clearTimeout);
    intervals.forEach(clearInterval);
    undo.forEach(fn => fn());
    doc?.body?.classList?.remove('t10-opening');
    host.classList?.remove('t10-js', 't10-locked');
    delete host._t10Cleanup;
  };
  host._t10Cleanup = cleanup;
  return cleanup;
}
