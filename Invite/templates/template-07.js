/* ==========================================================================
   PARI & PARAM — Alpona Crimson & Antique Gold Bengali Gatefold Suite (Template 07)
   - Act I: Front Gatefold Cover (.t07-entry / #t07LightsOffOverlay):
     - Starts immediately visible (opacity: 1) with twin 50cqw gatefold doors (.hl / .hr)
       featuring illustrated living artwork slices (swaying banana leaves, hanging bells,
       gently rocking boat, and golden twinkles), couple calligraphy, guest card & CTA button.
     - Click/tap/Enter/Space anywhere on cover parts the 3D doors smoothly (`rotateY(±118deg)`),
       bursts canvas petals + gold dust, syncs music & royal bottom dock, and unveils Page 1.
   - Act II..V: Snap-scrolling 4-screen Bengali & English wedding suite:
     - Page 1: Couple portraits in rotating conic-gold rings, parents & addresses (no fake defaults).
     - Page 2: Interactive Scratch-to-Reveal auspicious date card, live Bengali+English countdown,
       highlighted month calendar grid, and Save the Date link.
     - Page 3: Wedding Programme vertical timeline with ritual circular thumbnails, timing, venue & notes.
     - Page 4: The Banquet arched venue showcase, Google Maps link, RSVP modal launcher, & family sign-off.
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
const safeAudioUrl = u => {
  const s = clean(u);
  if (!s) return '';
  if (/^https?:\/\/[^\s'"<>]+$/i.test(s) || /^[\w./-]+\.(?:mp3|m4a|ogg|wav|aac)(?:\?[^\s'"<>]*)?$/i.test(s)) return s;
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
const hasBn = s => /[\u0980-\u09FF]/.test(String(s ?? ''));

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const toBnNum = (v, minDigits = 1) => String(Math.max(0, Number(v) || 0)).padStart(minDigits, '0').replace(/\d/g, d => BN_DIGITS[+d]);
const u = v => (v / 10.24).toFixed(3);

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600&family=Tiro+Bangla:ital@0;1&display=swap';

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

const shortDate = p => `${pad(p.d)} ${MONTHS[p.mo - 1].slice(0, 3)} ${p.y}`;

/** Normalize 24h or ISO timestamps into display clock strings. */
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

/** Combine wedding date, time, and timezone offset into an epoch timestamp. */
function parseWhen(dv, tv, offset = '+05:30') {
  const d = dparts(dv);
  if (!d) return null;
  const rt = clean(tv);
  const t = rt.match(/^(\d{1,2})(?::([0-5]\d))?(?::[0-5]\d)?\s*([AaPp][Mm])?$/);
  if (rt && !t) return null;
  let h = t ? +t[1] : 19;
  const mi = t ? +(t[2] || 0) : 0;
  const mer = t && t[3] ? t[3].toUpperCase() : '';
  if (mer === 'PM' && h !== 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  if (h > 23) return null;
  const ts = Date.parse(`${d.y}-${pad(d.mo)}-${pad(d.d)}T${pad(h)}:${pad(mi)}:00${offset}`);
  return Number.isNaN(ts) ? null : ts;
}

const fmtLocDate = (dObj, loc, opts) => {
  try { return dObj.toLocaleDateString(loc, { ...opts, timeZone: 'Asia/Kolkata' }); } catch { return ''; }
};
const fmtBiDate = (dObj, opts) => {
  const bnStr = fmtLocDate(dObj, 'bn-IN', opts);
  const enStr = fmtLocDate(dObj, 'en-IN', opts);
  return bnStr && enStr && bnStr !== enStr ? `${bnStr} · ${enStr}` : (enStr || bnStr);
};

/* ---------- Artwork Animation Coordinates (1024x1536 art space) ---------- */
// k = banana leaf sway, b = hanging bell swing, h = head tilt, y = chest breathe, o = boat drift
const SW = [
  0,
  [
    [450, 1266, 830, 1346, 'o', '0 0', 7],
    [0, 1180, 510, 1536, 'y', '50% 100%'],
    [0, 440, 330, 940, 'k', '0% 45%'],
    [760, 440, 1024, 940, 'k', '100% 45%'],
    [208, 150, 298, 260, 'b'],
    [165, 240, 260, 385, 'b'],
    [92, 300, 195, 490, 'b'],
    [727, 150, 817, 260, 'b'],
    [765, 240, 860, 385, 'b'],
    [830, 300, 935, 490, 'b'],
    [40, 930, 230, 1190, 'h', '50% 100%'],
    [210, 1060, 345, 1255, 'h', '50% 100%']
  ],
  [
    [410, 1392, 620, 1442, 'o', '0 0', 3.2],
    [0, 420, 340, 1010, 'k', '0% 50%'],
    [740, 460, 1024, 1030, 'k', '100% 50%'],
    [185, 140, 275, 285, 'b'],
    [130, 265, 230, 385, 'b'],
    [740, 140, 850, 285, 'b'],
    [790, 265, 900, 385, 'b']
  ],
  [
    [0, 320, 260, 810, 'k', '0% 50%'],
    [770, 320, 1024, 780, 'k', '100% 50%'],
    [45, 205, 135, 345, 'b'],
    [893, 205, 983, 345, 'b']
  ]
];

const COVER_TWINKLES = [[305, 1088], [355, 1272], [150, 952], [182, 1135]];
const P1_GLOWS = [[88, 1075], [940, 1085]];

/** Render living artwork overlay slices (`<i>`) in SSR markup to avoid DOM churn on mount. */
function renderSwayLayers(pageNum, ox = 0, pred = () => true) {
  return SW[pageNum].map((a, j) => {
    if (!pred(a)) return '';
    const y = a[4];
    const deg = y === 'k' ? 3 : y === 'b' ? 4.5 : 1.3;
    const anim = y === 'k' ? `t07-skw ${(2.2 + j * 0.3).toFixed(1)}s ease-in-out ${(-j * 0.9).toFixed(1)}s infinite alternate`
      : y === 'b' ? `t07-sg ${(2.5 + j * 0.3).toFixed(1)}s ease-in-out ${(-j * 0.7).toFixed(1)}s infinite alternate`
      : y === 'h' ? `t07-sg ${(3.2 + j * 0.5).toFixed(1)}s ease-in-out ${(-j * 1.1).toFixed(1)}s infinite alternate`
      : y === 'y' ? 't07-brt 3.4s ease-in-out infinite alternate'
      : 't07-boat 11s ease-in-out infinite alternate';
    const cls = `sw${y === 'o' ? ' bt' : ''}`;
    const style = `--im:var(--i${pageNum});--a:${deg}deg;--dx:${a[6] || 0}cqw;left:${(a[0] / 10.24 - ox).toFixed(3)}cqw;top:${u(a[1])}cqw;width:${u(a[2] - a[0])}cqw;height:${u(a[3] - a[1])}cqw;background-position:-${u(a[0])}cqw -${u(a[1])}cqw;transform-origin:${a[5] || '50% 0%'};animation:${anim}`;
    return `<i class="${cls}" style="${style}" aria-hidden="true"></i>`;
  }).join('');
}

/* ---------- Bilingual Helpers & Event Artwork Lookup ---------- */
const EVENT_ART = [
  { re: /haldi|ubtan|pithi|gaye\s*holud/i, src: './assets/template-06-gaye-holud.webp', bn: 'গায়ে হলুদ', icon: '🌼' },
  { re: /mehdi|mehendi|mehndi|henna/i, src: './assets/template-06-mehendi.webp', bn: 'মেহেন্দি', icon: '🌿' },
  { re: /milad/i, src: './assets/template-06-milad-sharif.webp', bn: 'মিলাদ শরীফ', icon: '🌙' },
  { re: /sangeet|cocktail|music|garba|dandiya/i, src: './assets/template-06-sangeet.webp', bn: 'সংগীত সন্ধ্যা', icon: '🎶' },
  { re: /baraat|barat|procession/i, src: './assets/baraat.webp', bn: 'বরযাত্রা', icon: '🐎' },
  { re: /jaimala|varmala|engagement|sagai|tilak|ring|ashirbad/i, src: './assets/template-06-jaimala.webp', bn: 'আশীর্বাদ', icon: '💐' },
  { re: /phere|pheras|nikah|wedding|vivah|shaadi|biye|bibaho|ceremony|saptapadi/i, src: './assets/template-06-phere.webp', bn: 'শুভ বিবাহ', icon: '🔥' },
  { re: /reception|walima|dinner|boubhat|bhaat|aashirbaad|aashirvad/i, src: './assets/template-06-reception.webp', bn: 'বউভাত', icon: '✨' }
];
const eventArtOf = name => EVENT_ART.find(k => k.re.test(clean(name))) || { src: './assets/template-06-shubho-bibaho.webp', bn: '', icon: '✦' };

/** Render bilingual text container with primary line and optional italic English subline. */
const bi = (tag, cls, main, sub = '', extraStyle = '') => {
  const st = extraStyle ? ` style="${extraStyle}"` : '';
  return `<${tag}${cls ? ` class="${cls}"` : ''}${st}>${esc(main)}${sub ? `<small class="e">${esc(sub)}</small>` : ''}</${tag}>`;
};

/* ---------- Scoped CSS ---------- */
const STYLE = `
@property --a{syntax:'<angle>';initial-value:0deg;inherits:false}
.t07-root,.t07-root *{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}
.t07-root{
  --i1:url('./assets/template-07-v6-1.avif');
  --i2:url('./assets/template-07-v6-2.avif');
  --i3:url('./assets/template-07-v6-3.avif');
  --gold:#c9972f;--lt:#fff0bd;--cr:#8f1220;--ink:#4a2410;
  --fb:'Cinzel','Hind Siliguri',serif;
  --fh:'Hind Siliguri','Cormorant Garamond',serif;
  --fn:'Tiro Bangla','Cormorant Garamond',Georgia,serif;
  --fe:'Cormorant Garamond',Georgia,serif;
  color-scheme:dark;
  position:relative;width:100%;min-height:100vh;min-height:100dvh;display:grid;place-items:center;
  background:radial-gradient(ellipse at 50% 35%,#7a1220,#2b0508 75%);
  overflow:hidden;font-family:var(--fh);color:var(--ink);
  overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-text-size-adjust:100%;
  -webkit-font-smoothing:antialiased
}
.t07-root.t07-locked{height:100vh!important;height:100dvh!important;max-height:100vh!important;overflow:hidden!important}
.t07-root .stage{position:relative;width:min(100vw,66.667vh);width:min(100vw,66.667dvh);height:min(150vw,100vh);height:min(150vw,100dvh);container-type:size;overflow:hidden;background:#efe0bd;perspective:150cqw;box-shadow:0 0 0 .3cqw rgba(201,151,47,.6),0 4cqw 12cqw rgba(0,0,0,.6);touch-action:pan-y}
.t07-root .scroll{position:absolute;inset:0;overflow-y:hidden;scroll-snap-type:y mandatory;scrollbar-width:none}
.t07-root .scroll::-webkit-scrollbar{display:none}
.t07-root .scroll.on{overflow-y:auto}
.t07-root .pg{height:100%;position:relative;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;background:var(--im) 0 0/100cqw 150cqw no-repeat #efe0bd}
.t07-root .pg::after{content:"";position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;background:linear-gradient(110deg,transparent 42%,rgba(255,236,170,.28) 50%,transparent 58%);transform:translateX(-100%);animation:t07-sh 8s ease-in-out infinite}
@keyframes t07-sh{0%,55%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
.t07-root .sw{position:absolute;background:var(--im) no-repeat;background-size:100cqw 150cqw;pointer-events:none;will-change:transform;z-index:1;-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent),linear-gradient(transparent,#000 10%,#000 90%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent),linear-gradient(transparent,#000 10%,#000 90%,transparent);mask-composite:intersect}
@keyframes t07-brt{from{transform:scale(1,1) skewX(0)}to{transform:scale(1.004,1.009) skewX(.5deg)}}
@keyframes t07-boat{0%{transform:translate(0,0) rotate(-.5deg)}50%{transform:translate(calc(var(--dx)*.5),.35cqw) rotate(.5deg)}100%{transform:translate(var(--dx),0) rotate(-.4deg)}}
.t07-root .o .bt,.t07-root .o .tw{opacity:0;transition:opacity .5s .4s}
.t07-root .tw{position:absolute;width:7cqw;height:7cqw;margin:-3.5cqw;pointer-events:none;mix-blend-mode:screen;z-index:3;background:radial-gradient(circle,#fff 0 10%,rgba(255,225,140,.85) 14%,transparent 58%),linear-gradient(#fff,#fff) center/6% 100% no-repeat,linear-gradient(#fff,#fff) center/100% 6% no-repeat;animation:t07-tws 1.7s ease-in-out infinite}
@keyframes t07-tws{0%,100%{opacity:0;transform:scale(.3) rotate(0)}50%{opacity:1;transform:scale(1) rotate(45deg)}}
@keyframes t07-flt{from{transform:translateY(0)}to{transform:translateY(-.8cqw) scale(1.025)}}
.t07-root .e{display:block;font:italic 500 .78em var(--fe);letter-spacing:.02em;opacity:.92;margin-top:.1em}
.t07-root .k .e{font:600 .72em var(--fb);letter-spacing:.14em;text-transform:uppercase;font-style:normal}
.t07-root .en2{font:600 2.5cqw var(--fb);letter-spacing:.2em;color:#8a5f12}
@keyframes t07-skw{from{transform:skewY(calc(var(--a)*-1))}to{transform:skewY(var(--a))}}
@keyframes t07-sg{from{transform:rotate(calc(var(--a)*-1))}to{transform:rotate(var(--a))}}
.t07-root .gw{position:absolute;width:22cqw;height:22cqw;margin:-11cqw;border-radius:50%;background:radial-gradient(circle,rgba(255,205,100,.75),rgba(255,150,40,.25) 40%,transparent 68%);mix-blend-mode:screen;pointer-events:none;z-index:1;animation:t07-fk 1.4s ease-in-out infinite}
@keyframes t07-fk{0%,100%{opacity:.5;transform:scale(.88)}30%{opacity:1;transform:scale(1.1)}60%{opacity:.65;transform:scale(.94)}}
.t07-root .in{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:clamp(6px,1.5cqw,10px);text-align:center;transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .25s;overflow-y:auto;scrollbar-width:none;z-index:2}
.t07-root .in::-webkit-scrollbar{display:none}
.t07-root .in.a{left:14cqw;right:14cqw;top:24cqw;bottom:22cqw;gap:clamp(4px,1.4cqw,8px)}
.t07-root .in.b{left:13cqw;right:13cqw;top:15cqw;bottom:20cqw;gap:clamp(5px,1.4cqw,10px)}
.t07-root .in>*{opacity:0;transform:translateY(5cqw) translateZ(0)}
.t07-root .vis .in>*,.t07-root:not(.t07-js) .in>*{opacity:1;transform:none;transition:opacity 1s,transform 1.1s cubic-bezier(.2,.9,.2,1);transition-delay:calc(var(--i,0)*.14s)}
.t07-root .k{font:600 3cqw var(--fh);letter-spacing:.08em;color:var(--cr)}
.t07-root .t2{font:600 4.6cqw var(--fh);color:var(--cr);line-height:1.2}
.t07-root .fam{font:500 3.5cqw var(--fh);color:var(--ink)}
.t07-root .sm{font:500 3cqw var(--fh);color:#5a3414;line-height:1.25}
.t07-root .dv{width:44cqw;height:.4cqw;background:linear-gradient(90deg,transparent,var(--gold),transparent);position:relative;overflow:hidden;flex:none}
.t07-root .dv::after{content:"";position:absolute;inset:0;width:28%;background:linear-gradient(90deg,transparent,#fff,transparent);animation:t07-sl 2.8s ease-in-out infinite}
@keyframes t07-sl{from{transform:translateX(-120%)}to{transform:translateX(420%)}}
.t07-root .cp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);width:100%;gap:2cqw;align-items:start}
.t07-root .col{width:100%;min-width:0;display:flex;flex-direction:column;align-items:center;gap:clamp(3px,0.9cqw,6px)}
.t07-root .rg{border-radius:50%;padding:.8cqw;background:conic-gradient(from var(--a),#b8862b,#fff0b0,#b8862b,#8a5f12,#f6dc8a,#b8862b);animation:t07-rot 6s linear infinite,t07-flt 3.4s ease-in-out infinite alternate;box-shadow:0 1.5cqw 3cqw rgba(60,10,10,.35);flex:none}
.t07-root .col+.col .rg{animation-delay:0s,-1.7s}
@keyframes t07-rot{to{--a:360deg}}
.t07-root .ph{width:16.5cqw;height:16.5cqw;border-radius:50%;background:#f7e8c4 center/cover no-repeat;display:grid;place-items:center;font:700 8cqw var(--fn);color:var(--cr);overflow:hidden;position:relative}
.t07-root .ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.t07-root .nm-slot{width:100%;min-height:clamp(36px,12cqw,56px);display:flex;align-items:center;justify-content:center}
.t07-root .nm{font:calc(clamp(14px,6.8cqw,32px) * var(--nm-scale, 1))/1.14 var(--fn);color:var(--cr);white-space:normal;text-wrap:balance;overflow-wrap:break-word;word-break:normal;hyphens:none;max-width:100%;width:100%;text-align:center}
.t07-root .en{font:600 clamp(9.5px,2.4cqw,12px)/1.2 var(--fb);letter-spacing:.14em;color:#8a5f12;max-width:100%;text-wrap:balance;overflow-wrap:break-word}
.t07-root .rl{font:600 2.6cqw var(--fh);color:#b8862b;margin-top:.4cqw}
.t07-root .lb{font:500 2.6cqw var(--fh)}
.t07-root .pa{font:600 clamp(12px,3.4cqw,17px)/1.2 var(--fh);color:#2e1507;max-width:100%;text-wrap:balance;overflow-wrap:break-word}
.t07-root .ad{font:500 clamp(10.5px,2.6cqw,14px)/1.22 var(--fh);color:#5a3414;max-width:100%;text-wrap:balance;overflow-wrap:break-word}
.t07-root .sc{position:relative;width:min(64cqw,265px);min-height:clamp(80px,19cqw,104px);height:auto;padding:clamp(6px,1.8cqw,12px) clamp(10px,2.8cqw,16px);border-radius:2cqw;background:linear-gradient(#fffaf0,#f6e6bb);border:.45cqw solid var(--gold);box-shadow:0 1.2cqw 3cqw rgba(60,10,10,.25);display:grid;place-items:center;overflow:hidden;flex:none;cursor:pointer}
.t07-root .sc canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;transition:opacity 1s;cursor:grab}
.t07-root .sc.rv canvas{opacity:0;pointer-events:none}
.t07-root .dt b{display:block;font:600 8.2cqw var(--fh);color:var(--cr);line-height:1.05}
.t07-root .dt span{display:block;font:600 2.6cqw var(--fh)}
.t07-root .dt i{display:block;font-style:normal;font-size:2.7cqw;color:#5a3414}
.t07-root .lk{filter:blur(1.2cqw);opacity:.5;transition:all 1.4s;display:flex;flex-direction:column;align-items:center;gap:1.5cqw;width:100%}
.t07-root .rvd .lk,.t07-root:not(.t07-js) .lk{filter:none;opacity:1}
.t07-root .cd{display:flex;gap:2cqw}
.t07-root .cd div{width:13.5cqw;padding:.85cqw 0;border-radius:1.6cqw;background:linear-gradient(160deg,#a0182a,#4e0912);border:.35cqw solid var(--gold);color:var(--lt);box-shadow:0 1cqw 2cqw rgba(60,10,10,.3)}
.t07-root .cd b{display:block;font:600 4.8cqw var(--fh)}
.t07-root .cd span,.t07-root .cd small{display:block;font:500 2.2cqw var(--fh);color:#f0cf86;line-height:1.15}
.t07-root .cal{width:min(62cqw,255px);display:grid;grid-template-columns:repeat(7,1fr);font:600 clamp(10px,2.5cqw,13px)/1.2 var(--fh);color:#2e1507}
.t07-root .cal .h{grid-column:1/8;font:600 clamp(11.5px,3cqw,14.5px) var(--fh);color:var(--cr);margin-bottom:.4cqw}
.t07-root .cal span{min-height:18px;height:clamp(18px,3.2cqw,24px);display:grid;place-items:center}
.t07-root .cal .on{background:radial-gradient(#ffe9a0,#d9a93f);border-radius:50%;color:#4a0a10;font-weight:700;box-shadow:0 0 3cqw rgba(255,190,60,.9);animation:t07-pu 1.8s infinite}
@keyframes t07-pu{50%{transform:scale(1.18)}}
.t07-root .btn{display:inline-block;padding:1cqw 5.5cqw;line-height:1.2;border-radius:9cqw;font:600 2.9cqw var(--fh);color:var(--lt);text-decoration:none;background:linear-gradient(160deg,#a0182a,#4e0912);border:.4cqw solid var(--gold);box-shadow:0 1cqw 3cqw rgba(60,10,10,.35),inset 0 0 2cqw rgba(255,210,100,.3);cursor:pointer;text-align:center}
.t07-root .t07-rsvp-launch-btn{margin-top:.3cqw;padding:1.1cqw 5.2cqw;border-radius:9cqw;font:600 2.8cqw var(--fh);color:#3a070d;background:linear-gradient(135deg,#fff0bd,#d9a93f);border:.38cqw solid #8f1220;box-shadow:0 1cqw 2.6cqw rgba(60,10,10,.28);cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;line-height:1.15}
.t07-root .tl{width:100%;display:flex;flex-direction:column;gap:1.8cqw;position:relative}
.t07-root .tl::before{content:"";position:absolute;left:7.5cqw;top:7cqw;bottom:7cqw;width:.4cqw;background:linear-gradient(var(--gold),#8a5f12,var(--gold))}
.t07-root .ev{display:flex;align-items:center;gap:3.5cqw;text-align:left;position:relative;z-index:1}
.t07-root .ev>div:last-child{flex:1;min-width:0;overflow-wrap:break-word}
.t07-root .ev .ph{width:13.8cqw;height:13.8cqw;font-size:6.5cqw}
.t07-root .ev .rg{padding:.55cqw}
.t07-root .ev b{display:block;font:600 4cqw var(--fh);color:var(--cr);line-height:1.15}
.t07-root .ev span{display:block;font:500 3.1cqw var(--fh);color:#4a2410;line-height:1.2}
.t07-root .ev small.ev-meta{display:block;font:500 2.7cqw var(--fh);color:#6e3a16;line-height:1.2;margin-top:.15cqw}
.t07-root .bq{width:38cqw;height:20cqw;padding:.8cqw;border-radius:25cqw 25cqw 2cqw 2cqw;background:conic-gradient(from var(--a),#b8862b,#fff0b0,#b8862b,#8a5f12,#f6dc8a,#b8862b);animation:t07-rot 6s linear infinite;box-shadow:0 2cqw 4cqw rgba(60,10,10,.35);flex:none}
.t07-root .bq div{width:100%;height:100%;border-radius:24cqw 24cqw 1.4cqw 1.4cqw;background:linear-gradient(160deg,#a0182a,#4e0912) center/cover no-repeat;display:grid;place-items:center;color:var(--gold);font-size:8cqw;overflow:hidden}
.t07-root .bq img{width:100%;height:100%;object-fit:cover;display:block}
.t07-root .t07-contacts{display:flex;flex-wrap:wrap;justify-content:center;gap:1.2cqw;font:600 2.8cqw var(--fh)}
.t07-root .t07-contacts a{color:var(--cr);text-decoration:none}
.t07-root .sg{font:5.8cqw var(--fn);color:var(--cr);line-height:1.2}
/* Front Gatefold Cover */
.t07-root .t07-entry{position:absolute;inset:0;z-index:20;opacity:1;transition:opacity 1s;perspective:160cqw;cursor:pointer;touch-action:manipulation}
.t07-root .hf{position:absolute;top:0;width:50cqw;height:150cqw;background:var(--i1) 0 0/100cqw 150cqw no-repeat #efe0bd;backface-visibility:hidden;will-change:transform;overflow:hidden}
.t07-root .hl{left:0;transform-origin:0 50%}
.t07-root .hr{left:50cqw;background-position:-50cqw 0;transform-origin:100% 50%}
.t07-root .t07-door-bg{position:absolute;top:0;left:0;width:100cqw;height:150cqw;max-width:none;object-fit:cover;pointer-events:none}
.t07-root .hr .t07-door-bg{left:-50cqw}
.t07-root .hf::after{content:"";position:absolute;inset:0;opacity:0;background:linear-gradient(90deg,rgba(50,5,8,.75),rgba(50,5,8,0));pointer-events:none;z-index:2}
.t07-root .hr::after{background:linear-gradient(270deg,rgba(50,5,8,.75),rgba(50,5,8,0))}
.t07-root .o .hf::after{animation:t07-sd 2s ease-in .5s forwards}
.t07-root .o .hl{transform:rotateY(-118deg);transition:transform 2.4s cubic-bezier(.6,0,.2,1) .5s}
.t07-root .o .hr{transform:rotateY(118deg);transition:transform 2.4s cubic-bezier(.6,0,.2,1) .5s}
@keyframes t07-sd{to{opacity:1}}
.t07-root .flr{position:absolute;left:50%;top:0;width:5cqw;height:150cqw;margin-left:-2.5cqw;background:linear-gradient(90deg,transparent,rgba(255,238,175,.95),transparent);filter:blur(1cqw);opacity:0;mix-blend-mode:screen;pointer-events:none;z-index:4}
.t07-root .o .flr{animation:t07-fl 2.3s ease-out .5s}
@keyframes t07-fl{0%{opacity:0;transform:scaleX(.2)}22%{opacity:1}100%{opacity:0;transform:scaleX(16)}}
.t07-root .ct{position:absolute;left:24cqw;right:22cqw;top:52cqw;bottom:37cqw;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.85cqw;text-align:center;pointer-events:none;transition:opacity .6s,transform .8s;z-index:5}
.t07-root .o .ct{opacity:0;transform:scale(.95)}
.t07-root .cn{font:10cqw var(--fn);color:var(--cr);line-height:1.15;white-space:nowrap;text-shadow:0 .3cqw 0 rgba(255,235,170,.8);max-width:100%}
.t07-root .cn.g{font-size:4.6cqw;color:#2e1507;text-shadow:none}
.t07-root .tp{margin-top:.8cqw;padding:.9cqw 5cqw;line-height:1.25;border-radius:9cqw;font:600 2.9cqw var(--fh);color:var(--lt);background:linear-gradient(160deg,#a0182a,#4e0912);border:.4cqw solid var(--gold);box-shadow:0 1cqw 3cqw rgba(60,10,10,.4);animation:t07-bt 2.2s ease-in-out infinite;pointer-events:auto;cursor:pointer}
@keyframes t07-bt{50%{box-shadow:0 0 0 1.6cqw rgba(201,151,47,.18),0 0 5cqw rgba(255,200,90,.8);transform:scale(1.05)}}
.t07-root .hint{position:absolute;left:0;right:0;bottom:1.5cqw;text-align:center;color:#b8862b;font-size:5cqw;z-index:15;pointer-events:none;animation:t07-bn 1.6s ease-in-out infinite;transition:opacity .4s}
@keyframes t07-bn{50%{transform:translateY(1cqw)}}
.t07-root .fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:30}
.t07-root .t07-music{position:fixed;z-index:950;right:16px;top:16px;width:42px;height:42px;border-radius:50%;border:1.5px solid var(--gold);background:rgba(78,9,18,.9);color:var(--lt);font-size:18px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.5)}
.t07-root .t07-music.t07-playing{background:var(--gold);color:#3a070d}
body.invitation-unveiled .t07-root .t07-music{display:none!important}
@media(prefers-reduced-motion:reduce){.t07-root .sw,.t07-root .gw,.t07-root .pg::after,.t07-root .rg,.t07-root .bq,.t07-root .dv::after{animation:none!important}}
@media print{.t07-root .t07-entry,.t07-root .hint,.t07-root .t07-music,.t07-root .fx{display:none!important}.t07-root .scroll{overflow:visible!important;position:static!important}.t07-root .pg{height:auto!important;page-break-inside:avoid}.t07-root .in>*{opacity:1!important;transform:none!important}.t07-root .lk{filter:none!important;opacity:1!important}}
`;

/** Render Template 07 SSR HTML string from wedding, guest, and events payloads. */
export default function render({ guest = {}, wedding = {}, events = [] } = {}) {
  const w = wedding || {};
  const g = guest || {};
  const orderRef = clean(w.order_reference) || clean(w.ref) || '';
  const isT07Match = !w.template_id || w.template_id === 'template-07' || w.template_id === '07';

  // Names & optional Bengali display names (avoid showing fake Pari/Param Bengali if another couple is passed)
  const rawBride = clean(w.bride_name) || 'Pari';
  const rawGroom = clean(w.groom_name) || 'Param';
  const isDefaultCouple = rawBride.toLowerCase() === 'pari' && rawGroom.toLowerCase() === 'param';
  const brideBn = clean(w.bride_bn) || (isDefaultCouple ? 'পরী' : (hasBn(rawBride) ? rawBride : ''));
  const groomBn = clean(w.groom_bn) || (isDefaultCouple ? 'পরম' : (hasBn(rawGroom) ? rawGroom : ''));

  const brideFirst = clean(w.name_order) !== 'groom_first';
  const firstDisp = brideFirst ? (brideBn || rawBride) : (groomBn || rawGroom);
  const secondDisp = brideFirst ? (groomBn || rawGroom) : (brideBn || rawBride);
  const firstEn = brideFirst ? rawBride : rawGroom;
  const secondEn = brideFirst ? rawGroom : rawBride;
  const showCoverSubEn = Boolean((brideBn || groomBn) && (!hasBn(firstEn) || !hasBn(secondEn)));

  const brideParents = clean(w.bride_parents || w.bride_father || '');
  const groomParents = clean(w.groom_parents || w.groom_father || '');
  const brideAddr = clean(w.bride_address || '');
  const groomAddr = clean(w.groom_address || '');

  const bridePhoto = safeImg(
    w.bride_photo || w.bride_photo_url || w.bride_image || w.photo_bride || w.image2
    || (isT07Match && orderRef ? getStoredPhoto(`wedding_bride_photo_${orderRef}`) : '')
  );
  const groomPhoto = safeImg(
    w.groom_photo || w.groom_photo_url || w.groom_image || w.photo_groom || w.image1
    || (isT07Match && orderRef ? getStoredPhoto(`wedding_groom_photo_${orderRef}`) : '')
  );
  const venuePhoto = safeImg(
    w.venue_photo || w.venue_photo_url || w.venue_image || w.banquet_photo || w.banquet_image || w.photo_venue || w.image4
    || (isT07Match && orderRef ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : '')
  );

  // Guest name & strictly policy-compliant Family vs Individual count handling
  const rawGuest = clean(g.name) || 'Honoured Guest';
  const baseGuest = rawGuest.replace(/\s*(?:&|and)?\s*Family\s*$/i, '').trim() || 'Honoured Guest';
  const isFamily = Boolean(g.with_family || /\bfamily\b/i.test(rawGuest) || /family/i.test(clean(g.category)));
  const guestEn = isFamily ? (/\bfamily\b/i.test(rawGuest) ? rawGuest : `${baseGuest} & Family`) : baseGuest;
  const guestBn = clean(g.name_bn);
  const personsCount = Math.max(1, parseInt(g.persons || g.family_members || 1, 10) || 1);
  const inviteBadgeBn = isFamily ? 'সপরিবারে আপনার সাদর আমন্ত্রণ' : `${toBnNum(personsCount)} জন · সাদর নিমন্ত্রণ`;
  const inviteBadgeEn = isFamily ? 'Family Invitation' : `${personsCount} ${personsCount === 1 ? 'Person' : 'Persons'} · Personal`;

  // Date, scratch reveal, calendar grid & countdown
  const offset = clean(w.timezone_offset) || '+05:30';
  const day = dparts(w.event_date || w.date);
  const targetTs = parseWhen(w.event_date || w.date, w.time, offset) ?? parseWhen(w.event_date || w.date, '', offset);
  const dateObj = day ? new Date(Date.UTC(day.y, day.mo - 1, day.d, 12, 0, 0)) : null;

  const weekdayText = dateObj ? fmtBiDate(dateObj, { weekday: 'long' }) : 'শুভ দিন · Auspicious Day';
  const dayBnText = day ? toBnNum(day.d, 2) : '--';
  const monthYearText = dateObj ? fmtBiDate(dateObj, { month: 'long', year: 'numeric' }) : 'তারিখ শীঘ্রই · Date Soon';
  const timeText = fmtTime(w.time);

  let calGridHtml = '';
  if (day) {
    const firstWeekday = new Date(Date.UTC(day.y, day.mo - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(day.y, day.mo, 0)).getUTCDate();
    for (let i = 0; i < firstWeekday; i++) calGridHtml += '<span></span>';
    for (let d = 1; d <= daysInMonth; d++) {
      calGridHtml += `<span class="${d === day.d ? 'on' : ''}">${toBnNum(d)}</span>`;
    }
  }

  const venueName = clean(w.venue_name || w.venue_title || w.venue || w.banquet_name) || 'রয়্যাল প্যালেস ব্যাংকোয়েট · Royal Palace Banquet';
  const venueAddr = clean(w.venue_address || w.address || w.city) || 'পার্ক স্ট্রিট, কলকাতা · Park Street, Kolkata';
  const mapUrl = safeUrl(w.map_url) || esc(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName} ${venueAddr}`)}`);

  const stCal = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const calUrl = targetTs
    ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${rawBride} & ${rawGroom} Wedding`)}&dates=${stCal(targetTs)}/${stCal(targetTs + 4 * 3600 * 1000)}&location=${encodeURIComponent(`${venueName}, ${venueAddr}`)}`
    : '';

  const evsList = Array.isArray(events) && events.length ? events : [
    { event_name: 'গায়ে হলুদ · Gaye Holud', event_date: '2027-02-18', event_time: '5:00 PM' },
    { event_name: 'সংগীত সন্ধ্যা · Sangeet Evening', event_date: '2027-02-19', event_time: '7:00 PM' },
    { event_name: 'শুভ বিবাহ · The Wedding', event_date: '2027-02-20', event_time: '7:00 PM' },
    { event_name: 'বউভাত · Reception', event_date: '2027-02-21', event_time: '8:00 PM' }
  ];

  const eventsHtml = evsList.map(ev => {
    const rawEvName = clean(ev.event_name || ev.name) || 'উৎসব · Celebration';
    const art = eventArtOf(rawEvName);
    const evImg = safeImg(ev.image_url || ev.photo || ev.event_photo) || art.src;
    const ep = dparts(ev.event_date || ev.date);
    const et = fmtTime(ev.event_time || ev.time);
    const timing = [ep ? shortDate(ep) : clean(ev.event_date || ev.date), et].filter(Boolean).join(' · ');
    const evLoc = clean(ev.venue || ev.location);
    const evNote = clean(ev.note || ev.comment || ev.description || ev.event_comment);
    const initial = esc(rawEvName.charAt(0).toUpperCase() || art.icon);
    return `
      <div class="ev">
        <div class="rg"><div class="ph">${evImg ? `<img src="${esc(evImg)}" alt="${esc(rawEvName)}" loading="lazy" decoding="async" onerror="this.remove()">` : ''}${initial}</div></div>
        <div>
          <b>${esc(rawEvName)}</b>
          ${timing ? `<span>${esc(timing)}</span>` : ''}
          ${evLoc ? `<small class="ev-meta">${esc(evLoc)}</small>` : ''}
          ${evNote ? `<small class="ev-meta">${esc(evNote)}</small>` : ''}
        </div>
      </div>`;
  }).join('');

  const coupleCols = brideFirst
    ? [
        { name: brideBn || rawBride, en: brideBn ? rawBride : '', role: 'কনে · Bride', lbBn: 'কন্যা', lbEn: 'Daughter of', parents: brideParents, addr: brideAddr, photo: bridePhoto },
        { name: groomBn || rawGroom, en: groomBn ? rawGroom : '', role: 'বর · Groom', lbBn: 'পুত্র', lbEn: 'Son of', parents: groomParents, addr: groomAddr, photo: groomPhoto }
      ]
    : [
        { name: groomBn || rawGroom, en: groomBn ? rawGroom : '', role: 'বর · Groom', lbBn: 'পুত্র', lbEn: 'Son of', parents: groomParents, addr: groomAddr, photo: groomPhoto },
        { name: brideBn || rawBride, en: brideBn ? rawBride : '', role: 'কনে · Bride', lbBn: 'কন্যা', lbEn: 'Daughter of', parents: brideParents, addr: brideAddr, photo: bridePhoto }
      ];

  const signature = clean(w.footer_text) || clean(w.families) || `${brideBn || rawBride} ও ${groomBn || rawGroom} পরিবার`;
  const signatureEn = clean(w.footer_text || w.families) ? '' : `The ${rawBride} & ${rawGroom} Families`;
  const contacts = lines(w.rsvp_contacts);
  const defaultMusic = safeAudioUrl(w.music_url) || 'invitation.mp3';

  return `
<link rel="stylesheet" href="${FONT_HREF}" media="print" onload="this.media='all'">
<style>${STYLE}${PRIME_FOOTER_CSS}</style>
<noscript><style>.t07-root .t07-entry{display:none!important}.t07-root.t07-locked{height:auto!important;max-height:none!important;overflow:visible!important}.t07-root .in>*{opacity:1!important;transform:none!important}.t07-root .lk{filter:none!important;opacity:1!important}</style></noscript>
<div class="t07-root t07-js t07-locked" data-template="template-07" data-when="${esc(String(targetTs ?? ''))}" data-music="${esc(defaultMusic)}">
  <div class="stage" id="st">
    <div class="scroll" id="sc">
      <!-- Page 1: Couple & Families -->
      <section class="pg" id="t07-p1" data-screen="1" style="--im:var(--i2)">
        ${renderSwayLayers(2)}
        ${P1_GLOWS.map(([x, y], j) => `<i class="gw" style="left:${u(x)}cqw;top:${u(y)}cqw;animation-delay:-${(j * 0.7).toFixed(1)}s" aria-hidden="true"></i>`).join('')}
        <div class="in a">
          ${bi('div', 'k', 'দুই মনের মিলন', 'TWO HEARTS, ONE DESTINY')}
          ${bi('div', 'fam', 'উভয় পরিবারের আশীর্বাদে', 'With the blessings of both families')}
          <div class="cp">
            ${coupleCols.map(c => `
              <div class="col">
                <div class="rg"><div class="ph">${c.photo ? `<img src="${esc(c.photo)}" alt="${esc(c.name)}" loading="lazy" decoding="async" onerror="this.remove()">` : ''}${esc([...c.name][0] || '♥')}</div></div>
                <div class="rl">${esc(c.role)}</div>
                <div class="nm-slot"><div class="nm" ${getCoupleNameAttrs(c.name)}>${esc(c.name)}</div></div>
                ${c.en ? `<div class="en">${esc(c.en.toUpperCase())}</div>` : ''}
                ${c.parents ? `${bi('div', 'lb', c.lbBn, c.lbEn)}<div class="pa">${esc(c.parents)}</div>` : ''}
                ${c.addr ? `<div class="ad">${esc(c.addr)}</div>` : ''}
              </div>
            `).join('')}
          </div>
          <div class="dv"></div>
          ${bi('div', 'fam', 'দুটি হৃদয়, দুটি পরিবার,\nএকটি সুন্দর সূচনা।', 'Two hearts, two families,\none beautiful beginning.', 'white-space:pre-line')}
        </div>
      </section>

      <!-- Page 2: Auspicious Muhurat, Scratch Card, Countdown & Calendar -->
      <section class="pg dates-section" id="dates-section" data-screen="2" style="--im:var(--i3)">
        ${renderSwayLayers(3)}
        <div class="in b">
          ${bi('div', 'k', 'শুভ লগ্ন', 'AUSPICIOUS MUHURAT')}
          ${bi('div', 't2', 'আমাদের শুভ বিবাহের দিন', 'Our Wedding Day')}
          ${bi('div', 'sm', 'আঁচড় কেটে দেখুন শুভ তারিখ', 'Scratch to reveal the sacred date')}
          <div class="sc" id="t07-sc" role="button" tabindex="0" aria-label="Scratch or tap to reveal wedding date">
            <div class="dt">
              <span>${esc(weekdayText)}</span>
              <b>${esc(dayBnText)}</b>
              <span>${esc(monthYearText)}</span>
              ${timeText ? `<i>${esc(timeText)}</i>` : ''}
            </div>
            <canvas id="t07-cv-scratch"></canvas>
          </div>
          <div class="lk" id="t07-lk">
            <div class="cd">
              <div><b id="t07CdDays">০০</b><span>দিন</span><small>Days</small></div>
              <div><b id="t07CdHours">০০</b><span>ঘণ্টা</span><small>Hours</small></div>
              <div><b id="t07CdMins">০০</b><span>মিনিট</span><small>Mins</small></div>
              <div><b id="t07CdSecs">০০</b><span>সেকেন্ড</span><small>Secs</small></div>
            </div>
            ${day ? `<div class="cal"><div class="h">${esc(monthYearText)}</div><span>র</span><span>সো</span><span>ম</span><span>বু</span><span>বৃ</span><span>শু</span><span>শ</span>${calGridHtml}</div>` : ''}
            ${calUrl ? `<a class="btn" href="${calUrl}" target="_blank" rel="noopener noreferrer">তারিখ সংরক্ষণ করুন<small class="e">Save the date</small></a>` : ''}
          </div>
        </div>
      </section>

      <!-- Page 3: Wedding Programme -->
      <section class="pg events-section" id="t07-p3" data-screen="3" style="--im:var(--i3)">
        ${renderSwayLayers(3)}
        <div class="in b">
          ${bi('div', 't2', 'অনুষ্ঠান সূচি', 'Wedding Programme')}
          <div class="dv"></div>
          <div class="tl">${eventsHtml}</div>
          <div class="dv"></div>
        </div>
      </section>

      <!-- Page 4: The Banquet, Map, RSVP & Family Sign-off -->
      <section class="pg t07-sec-rsvp venue-section" id="map-section" data-screen="4" style="--im:var(--i3)">
        ${renderSwayLayers(3)}
        <div class="in b">
          ${bi('div', 't2', 'ভোজ সভা', 'The Banquet')}
          <div class="dv"></div>
          <div class="bq"><div>${venuePhoto ? `<img src="${esc(venuePhoto)}" alt="${esc(venueName)}" loading="lazy" decoding="async" onerror="this.remove()">` : '✦'}</div></div>
          <div class="t2" style="font-size:3.9cqw">${esc(venueName)}</div>
          <div class="sm">${esc(venueAddr)}</div>
          <a class="btn" href="${mapUrl}" target="_blank" rel="noopener noreferrer">অবস্থান দেখুন<small class="e">View location</small></a>
          <button type="button" class="t07-rsvp-launch-btn royal-rsvp-launch-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" aria-label="Respond to Invitation RSVP">অভ্যর্থনা জানান<small class="e">Respond · RSVP</small></button>
          ${contacts.length ? `<div class="t07-contacts">${contacts.map(c => `<a href="tel:${esc(c.replace(/[^\d+]/g, ''))}">📞 ${esc(c)}</a>`).join('')}</div>` : ''}
          <div class="dv"></div>
          ${bi('div', 'fam', 'ভালোবাসা ও শুভেচ্ছাসহ,', 'With love and best wishes,')}
          ${bi('div', 'sg', signature, signatureEn)}
          ${renderPrimeFooter({ compact: true, color: '#4a2a30' })}
        </div>
      </section>
    </div>

    <div class="hint" id="hn" style="opacity:0">⌄</div>

    <!-- Front Gatefold Cover (Starts visible for instant FCP; entire cover opens on click/tap/Enter/Space) -->
    <div id="t07LightsOffOverlay" class="cv t07-entry t07-unlit t07-lights-off rdy" data-screen="0" role="button" tabindex="0" aria-label="Open invitation" data-open>
      <div class="hf hl t07-door-l" id="hl" aria-hidden="true">
        <img class="t07-door-bg" src="./assets/template-07-v6-1.avif" alt="" width="720" height="1080" fetchpriority="high" decoding="async">
        ${renderSwayLayers(1, 0, a => a[2] <= 512 && a[4] !== 'o')}
      </div>
      <div class="hf hr t07-door-r" id="hr" aria-hidden="true">
        <img class="t07-door-bg" src="./assets/template-07-v6-1.avif" alt="" width="720" height="1080" fetchpriority="high" decoding="async">
        ${renderSwayLayers(1, 50, a => a[0] >= 512 && a[4] !== 'o')}
      </div>
      ${renderSwayLayers(1, 0, a => a[4] === 'o')}
      ${COVER_TWINKLES.map(([x, y], i) => `<i class="tw" style="left:${u(x)}cqw;top:${u(y)}cqw;animation-delay:-${(i * 0.45).toFixed(2)}s" aria-hidden="true"></i>`).join('')}
      <i class="flr" aria-hidden="true"></i>
      <div class="ct" id="ct">
        ${bi('div', 'k', isFamily ? 'সপরিবারে আপনার সাদর আমন্ত্রণ' : 'আপনার সাদর আমন্ত্রণ', 'YOU ARE WARMLY INVITED')}
        <div class="cn">${esc(firstDisp)} ও ${esc(secondDisp)}</div>
        ${showCoverSubEn ? `<div class="en2">${esc(`${firstEn} & ${secondEn}`.toUpperCase())}</div>` : ''}
        <div class="dv" style="width:36cqw"></div>
        ${bi('div', 'sm', 'প্রিয়', 'Dear')}
        ${bi('div', 'cn g', guestBn || guestEn, guestBn ? guestEn : '')}
        ${bi('div', 'sm', inviteBadgeBn, inviteBadgeEn)}
        <button type="button" class="tp" id="t07IgniteBtn" data-open>খুলতে ট্যাপ করুন<small class="e">Tap to open</small></button>
      </div>
    </div>

    <canvas id="t07FxCanvas" class="fx" aria-hidden="true"></canvas>
  </div>
  <audio class="t07-audio" preload="none" src="${esc(defaultMusic)}"></audio>
  <button class="t07-music" type="button" aria-label="Toggle music" aria-pressed="false" title="Toggle music">♫</button>
</div>`;
}

/** Mount interactive gatefold open sequence, scratch card, countdown, canvas particles, and cleanup. */
export function mount(root) {
  const host = root?.classList?.contains('t07-root') ? root : root?.querySelector?.('.t07-root') || root;
  if (!host) return () => {};
  if (typeof host._t07Cleanup === 'function') host._t07Cleanup();

  const doc = host.ownerDocument || (typeof document !== 'undefined' ? document : null);
  const win = doc?.defaultView || (typeof window !== 'undefined' ? window : null);
  const $ = s => (typeof host.querySelector === 'function' ? host.querySelector(s) : null);
  const $$ = s => (typeof host.querySelectorAll === 'function' ? [...host.querySelectorAll(s)] : []);

  const undo = [];
  const timers = [];
  const intervals = [];
  const later = (fn, ms) => { const tid = setTimeout(fn, ms); timers.push(tid); return tid; };
  const on = (tg, e, f, o) => {
    if (tg && typeof tg.addEventListener === 'function') {
      tg.addEventListener(e, f, o);
      undo.push(() => tg.removeEventListener?.(e, f, o));
    }
  };

  host.classList?.add('t07-js');
  const st = $('#st');
  const S = $('#sc');
  const cvr = $('#t07LightsOffOverlay') || $('.t07-entry');
  const igniteBtn = $('#t07IgniteBtn');
  const hl = $('#hl');
  const hr = $('#hr');
  const hn = $('#hn');
  const fx = $('#t07FxCanvas');
  const p1 = $('#t07-p1');
  const p2 = $('#dates-section');
  const p3 = $('#t07-p3');
  const p4 = $('#map-section');

  $$('.in').forEach(x => {
    [...(x.children || [])].forEach((ch, i) => ch.style?.setProperty?.('--i', i));
  });

  /* 1. Batched auto-fit to shrink long Bengali/Latin couple & guest names without layout thrash */
  function fit() {
    const els = $$('.cn').filter(el => el && el.style);
    if (els.length) {
      for (const el of els) el.style.fontSize = '';
      const updates = [];
      for (const el of els) {
        const mw = el.parentElement?.clientWidth || 260;
        const sw = el.scrollWidth;
        if (sw > mw && mw > 0) {
          const s = win && typeof win.getComputedStyle === 'function' ? parseFloat(win.getComputedStyle(el).fontSize || '16') : 16;
          updates.push({ el, next: Math.max(9, s * (mw / sw) * 0.96) });
        }
      }
      for (const upd of updates) upd.el.style.fontSize = `${upd.next}px`;
    }
    fitCoupleNames(host, '.cp .nm', { maxLines: 2, minPx: 14 });
  }

  /* 2. Music (delegates to global dock audio when available; standalone fallback otherwise) */
  const musicBtn = $('.t07-music');
  const audioEl = $('.t07-audio') || (typeof Audio !== 'undefined' ? new Audio(host.dataset?.music || 'invitation.mp3') : null);
  if (audioEl) {
    audioEl.loop = true;
    if (win && win.__t07Audio && win.__t07Audio !== audioEl) {
      try { win.__t07Audio.pause(); } catch {}
    }
    if (win) win.__t07Audio = audioEl;
  }
  const setMusic = playing => {
    if (!musicBtn) return;
    musicBtn.setAttribute?.('aria-pressed', String(playing));
    musicBtn.classList?.toggle('t07-playing', playing);
    musicBtn.textContent = playing ? '♪' : '♫';
  };
  on(musicBtn, 'click', () => {
    if (win && typeof win.__isWeddingMusicPlaying === 'function' && typeof win.__startWeddingMusic === 'function' && typeof win.__stopWeddingMusic === 'function') {
      if (win.__isWeddingMusicPlaying()) { win.__stopWeddingMusic(); setMusic(false); }
      else { win.__startWeddingMusic(true); setMusic(true); }
      return;
    }
    if (!audioEl) return;
    if (audioEl.paused) audioEl.play().then(() => setMusic(true)).catch(() => {});
    else { audioEl.pause(); setMusic(false); }
  });
  if (audioEl) {
    on(audioEl, 'ended', () => setMusic(false));
    undo.push(() => {
      try { audioEl.pause(); } catch {}
      setMusic(false);
      if (win && win.__t07Audio === audioEl) win.__t07Audio = null;
    });
  }

  /* 3. Petals & Gold Dust Particle Canvas */
  const DR = win ? Math.min(win.devicePixelRatio || 1, 2) : 1;
  const ctxFx = fx && typeof fx.getContext === 'function' ? fx.getContext('2d') : null;
  const PC = ['#c8202a', '#e5483c', '#fff4dc', '#f7d98a', '#a0182a'];
  let particles = [];
  let fxRaf = 0;
  let dead = false;

  function rs() {
    if (!fx || !st) return;
    fx.width = (st.clientWidth || 390) * DR;
    fx.height = (st.clientHeight || 585) * DR;
  }
  rs();
  on(win, 'resize', rs);

  function dust(x, y, v) {
    particles.push({ k: 0, x, y, r: Math.random() * 2.4 + 0.6, vx: (Math.random() - 0.5) * (v ? 3 : 0.3), vy: -Math.random() * (v ? 3 : 0.6) - 0.2, l: 1, d: Math.random() * 0.004 + 0.003 });
  }
  function petal(x, y, v) {
    particles.push({ k: 1, x, y, r: (Math.random() * 2 + 2.6) * DR, vx: (Math.random() - 0.5) * (v ? 2.4 : 0.6), vy: (Math.random() * 0.8 + 0.5) * (v ? 1.6 : 1) * DR, l: 1, d: 0.0016, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.06, c: PC[(Math.random() * 5) | 0], ph: Math.random() * 9 });
  }
  function burst(n, isDust) {
    if (!fx) return;
    const w = fx.width || 390; const hh = fx.height || 585;
    for (let i = 0; i < n; i++) {
      const x = Math.random() * w;
      if (isDust) dust(x, hh * (0.4 + Math.random() * 0.2), 1);
      else petal(x, -Math.random() * hh * 0.3, 1);
    }
  }

  if (ctxFx && fx && typeof requestAnimationFrame === 'function') {
    const loop = () => {
      if (dead) return;
      ctxFx.clearRect(0, 0, fx.width, fx.height);
      const np = particles.filter(p => p.k).length;
      if (np < 14 && Math.random() < 0.05) petal(Math.random() * fx.width, -10, 0);
      if (particles.length - np < 30 && Math.random() < 0.25) dust(Math.random() * fx.width, fx.height + 5, 0);
      particles = particles.filter(p => p.l > 0 && p.y > -fx.height * 0.4 && p.y < fx.height + 20);
      particles.forEach(p => {
        p.l -= p.d;
        if (p.k) {
          p.ph += 0.03;
          p.x += p.vx + Math.sin(p.ph) * 0.7 * DR;
          p.y += p.vy;
          p.a += p.va;
          ctxFx.save();
          ctxFx.translate(p.x, p.y);
          ctxFx.rotate(p.a);
          ctxFx.scale(1, Math.abs(Math.cos(p.ph * 0.7)) * 0.6 + 0.4);
          ctxFx.globalAlpha = Math.min(1, p.l * 3);
          ctxFx.fillStyle = p.c;
          ctxFx.beginPath();
          ctxFx.ellipse(0, 0, p.r * 1.7, p.r, 0, 0, 7);
          ctxFx.fill();
          ctxFx.restore();
          return;
        }
        p.x += p.vx + Math.sin(p.y / 40) * 0.3;
        p.y += p.vy * DR;
        const g = ctxFx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4 * DR);
        g.addColorStop(0, `rgba(255,235,160,${p.l})`);
        g.addColorStop(1, 'rgba(255,190,70,0)');
        ctxFx.fillStyle = g;
        ctxFx.beginPath();
        ctxFx.arc(p.x, p.y, p.r * 4 * DR, 0, 7);
        ctxFx.fill();
      });
      fxRaf = requestAnimationFrame(loop);
    };
    fxRaf = requestAnimationFrame(loop);
  }

  /* 4. Live Countdown (Bengali digits matching v6 design) */
  const rawWhen = host.dataset?.when ?? host.getAttribute?.('data-when');
  const when = Number(rawWhen);
  const cdEls = { d: $('#t07CdDays'), h: $('#t07CdHours'), m: $('#t07CdMins'), s: $('#t07CdSecs') };
  if (when && !Number.isNaN(when)) {
    const tick = () => {
      const s = Math.max(0, Math.floor((when - Date.now()) / 1000));
      if (cdEls.d) cdEls.d.textContent = toBnNum(Math.floor(s / 86400), 2);
      if (cdEls.h) cdEls.h.textContent = toBnNum(Math.floor((s % 86400) / 3600), 2);
      if (cdEls.m) cdEls.m.textContent = toBnNum(Math.floor((s % 3600) / 60), 2);
      if (cdEls.s) cdEls.s.textContent = toBnNum(s % 60, 2);
    };
    tick();
    intervals.push(setInterval(tick, 1000));
  }

  /* 5. Scratch Card */
  const sc = $('#t07-sc');
  const cvSc = $('#t07-cv-scratch');
  const lk = $('#t07-lk');
  let sx = null; let dn = 0; let rvl = 0; let moved = 0; let ct = 0;

  function revealScratch() {
    if (rvl) return;
    rvl = 1;
    sc?.classList?.add('rv');
    p2?.classList?.add('rvd');
    lk?.parentElement?.classList?.add('rvd');
    burst(40, 0);
  }

  function si() {
    if (!sc || !cvSc || typeof cvSc.getContext !== 'function' || rvl) return;
    const r = typeof sc.getBoundingClientRect === 'function' ? sc.getBoundingClientRect() : { width: 250, height: 94 };
    const w = r.width || 250; const hh = r.height || 94;
    cvSc.width = w * DR;
    cvSc.height = hh * DR;
    sx = cvSc.getContext('2d');
    if (!sx) return;
    sx.setTransform?.(DR, 0, 0, DR, 0, 0);
    const g = sx.createLinearGradient(0, 0, w, hh);
    ['#b8862b', '#fff0b0', '#c9972f', '#f6dc8a', '#9a6d18'].forEach((c, i) => g.addColorStop(i / 4, c));
    sx.fillStyle = g;
    sx.fillRect(0, 0, w, hh);
    sx.fillStyle = '#5b3d08';
    sx.font = `600 ${Math.max(11, w * 0.055)}px 'Hind Siliguri',serif`;
    sx.textAlign = 'center';
    sx.textBaseline = 'middle';
    sx.fillText('✦ আঁচড় দিন · Scratch ✦', w / 2, hh / 2);
  }

  function sw(e) {
    if (!dn || rvl || !sx || !cvSc) return;
    const pt = e.touches?.[0] || e;
    const r = cvSc.getBoundingClientRect?.() || { left: 0, top: 0, width: 250 };
    moved = 1;
    sx.globalCompositeOperation = 'destination-out';
    sx.beginPath();
    sx.arc((pt.clientX || 0) - r.left, (pt.clientY || 0) - r.top, (r.width || 250) * 0.06, 0, 7);
    sx.fill();
    if (++ct % 6 === 0 && typeof sx.getImageData === 'function') {
      try {
        const d = sx.getImageData(0, 0, cvSc.width, cvSc.height).data;
        let c = 0; let n = 0;
        for (let i = 3; i < d.length; i += 160) { n++; if (!d[i]) c++; }
        if (n > 0 && c / n > 0.4) revealScratch();
      } catch {}
    }
  }

  if (cvSc) {
    on(cvSc, 'pointerdown', e => { dn = 1; moved = 0; cvSc.setPointerCapture?.(e.pointerId); sw(e); });
    on(cvSc, 'pointermove', sw);
    on(cvSc, 'pointerup', () => { dn = 0; });
    on(cvSc, 'mousedown', e => { dn = 1; moved = 0; sw(e); });
    on(win, 'mousemove', sw);
    on(win, 'mouseup', () => { dn = 0; });
    on(cvSc, 'touchstart', e => { dn = 1; moved = 0; sw(e); }, { passive: true });
    on(cvSc, 'touchmove', sw, { passive: true });
    on(win, 'touchend', () => { dn = 0; });
    on(sc, 'click', () => { if (!moved) revealScratch(); });
    on(sc, 'keydown', e => { if (e && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault?.(); revealScratch(); } });
  }

  /* 6. Subtle 3D Parallax Tilt (pointer + optional phone gyro) */
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const tilt3 = (x, y) => {
    st?.style?.setProperty?.('--ry', `${x * 7}deg`);
    st?.style?.setProperty?.('--rx', `${-y * 5}deg`);
  };
  if (st) {
    on(st, 'pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = st.getBoundingClientRect?.();
      if (!r || !r.width || !r.height) return;
      tilt3(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
    });
  }
  on(win, 'deviceorientation', e => {
    if (e && e.gamma != null) tilt3(clamp(e.gamma / 25, -1, 1), clamp(((e.beta ?? 55) - 55) / 25, -1, 1));
  });

  /* 7. 3D Gatefold Open Sequence */
  let opened = false;
  function open() {
    if (opened || !cvr) return;
    opened = true;
    cvr.classList?.add('o', 't07-lit', 't07-open');
    cvr.classList?.remove('t07-unlit', 't07-lights-off');
    if (cvr.style) cvr.style.pointerEvents = 'none';

    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().catch(() => 0);
      }
    } catch {}

    const animOpts = { duration: 2400, delay: 500, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' };
    try {
      hl?.animate?.([{ transform: 'rotateY(0)' }, { transform: 'rotateY(-118deg)' }], animOpts);
      hr?.animate?.([{ transform: 'rotateY(0)' }, { transform: 'rotateY(118deg)' }], animOpts);
    } catch {}

    if (win) {
      if (typeof win.__startWeddingMusic === 'function') {
        try { win.__startWeddingMusic(true); setMusic(true); } catch {}
      } else if (audioEl && audioEl.paused) {
        audioEl.play().then(() => setMusic(true)).catch(() => {});
      }
      if (typeof win.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
        try { win.dispatchEvent(new CustomEvent('invitation-unveiled')); } catch {}
      }
      if (doc?.body?.classList) doc.body.classList.add('invitation-unveiled');
      if (typeof win.__updateRoyalDockVisibility === 'function') {
        try { win.__updateRoyalDockVisibility(); } catch {}
      }
    }

    burst(30, 1);
    later(() => { burst(40, 0); burst(40, 1); }, 700);
    later(() => { p1?.classList?.add('vis'); }, 2000);
    later(() => {
      cvr.remove?.();
      S?.classList?.add('on');
      if (hn?.style) hn.style.opacity = '1';
      host.classList?.remove('t07-locked');
      fit();
      si();
    }, 3200);
  }

  on(cvr, 'click', open);
  on(cvr, 'touchend', open, { passive: true });
  on(cvr, 'keydown', e => {
    if (e && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault?.();
      open();
    }
  });
  on(igniteBtn, 'click', e => { e?.stopPropagation?.(); open(); });
  on(igniteBtn, 'touchend', e => { e?.stopPropagation?.(); open(); }, { passive: true });

  /* 8. Scroll Hint & Section Reveals */
  if (S) {
    on(S, 'scroll', () => {
      if (hn?.style) hn.style.opacity = S.scrollTop < (S.clientHeight || 600) * 0.2 ? '1' : '0';
    }, { passive: true });
  }
  if (typeof IntersectionObserver !== 'undefined' && S) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting && opened) e.target.classList.add('vis'); });
    }, { root: S, threshold: 0.45 });
    [p2, p3, p4].filter(Boolean).forEach(el => io.observe(el));
    undo.push(() => io.disconnect());
  } else {
    [p1, p2, p3, p4].filter(Boolean).forEach(el => el.classList?.add('vis'));
  }

  /* 9. RSVP Modal Trigger */
  const openRsvpBtn = $('#open-rsvp-modal-btn');
  if (openRsvpBtn) {
    on(openRsvpBtn, 'click', e => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      if (win && typeof win.__openRoyalRsvpModal === 'function') {
        win.__openRoyalRsvpModal();
      } else {
        doc?.getElementById?.('royalDockRsvp')?.click?.();
      }
    });
  }

  /* 10. Font Readiness & Resize */
  if (doc?.fonts?.ready && typeof doc.fonts.ready.then === 'function') {
    doc.fonts.ready.then(() => { fit(); si(); }).catch(() => {});
  }
  on(win, 'resize', () => { fit(); si(); });
  later(() => { fit(); si(); }, 60);

  const cleanup = () => {
    dead = true;
    if (fxRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(fxRaf);
    timers.forEach(clearTimeout);
    intervals.forEach(clearInterval);
    undo.forEach(fn => fn());
    host.classList?.remove('t07-js', 't07-locked');
    delete host._t07Cleanup;
  };
  host._t07Cleanup = cleanup;
  return cleanup;
}
