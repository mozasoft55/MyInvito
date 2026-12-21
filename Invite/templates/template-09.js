/* ==========================================================================
   Template 09 — Royal Ivory, Navy & Crystal Glass Doves Wedding Suite
   Features: Shattered Crystal Glass Cover with Animated Doves, Arch Story
   Section with Twin Butterflies, Interactive Hourglass Save-the-Date Reveal,
   Ceremony Programme Cards, Banquet Directions, Highlighted RSVP & Prime Footer.
   Contract:
     export default function renderT09({ guest, wedding, events }) -> html string
     export function mount(root, { guest, wedding, events }) -> cleanup()
   ========================================================================== */
import { PRIME_FOOTER_CSS, renderPrimeFooter } from './promo-footer.js';
import { getCoupleNameAttrs, fitCoupleNames } from './couple-layout.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const clean = v => String(v ?? '').trim();

const safeUrl = u => (/^https?:\/\//i.test(clean(u)) ? clean(u) : '');
const safeAudioUrl = u => {
  const s = clean(u);
  if (!s || /^(javascript|vbscript):/i.test(s)) return '';
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|data:audio\/|music\/|user-music\/|[a-z0-9_.-]+\.mp3)/i.test(s)) return s;
  return '';
};
const safeImg = u => {
  const s = clean(u);
  if (!s) return '';
  if (/^https?:\/\/[^\s'"<>]+$/i.test(s)) return s;
  if (/^blob:[^\s'"<>]+$/i.test(s)) return s;
  if (/^\.?\/?assets\/[^\s'"<>]+$/i.test(s)) return s;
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
const lines = s => String(s ?? '').split(/[;\n]/).map(x => x.trim()).filter(Boolean);
const pad = n => String(n).padStart(2, '0');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Great+Vibes&family=Montserrat:wght@400;500;600&family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&display=swap';

function dparts(v) {
  const raw = clean(v);
  let m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/), y, mo, d;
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
const longDate = p => `${p.d} ${MONTHS[p.mo - 1]} ${p.y}`;
const weekdayLong = p => DAYS_LONG[new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay()];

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

const EVENT_ART = [
  { re: /haldi|ubtan|pithi|gaye\s*holud/i, src: './assets/template-06-gaye-holud.webp' },
  { re: /mehdi|mehendi|mehndi|henna/i, src: './assets/mehendi.webp' },
  { re: /milad/i, src: './assets/template-06-milad-sharif.webp' },
  { re: /sangeet|cocktail|music|garba|dandiya/i, src: './assets/template-06-sangeet.webp' },
  { re: /baraat|barat|procession/i, src: './assets/baraat.webp' },
  { re: /jaimala|varmala|engagement|sagai|tilak|ring|ashirbad/i, src: './assets/template-06-jaimala.webp' },
  { re: /phere|pheras|nikah|wedding|vivah|shaadi|biye|ceremony|saptapadi/i, src: './assets/template-06-phere.webp' },
  { re: /reception|walima|dinner|boubhat|aashirbaad|aashirvad|blessing/i, src: './assets/template-06-reception.webp' }
];
const eventArtOf = name => EVENT_ART.find(k => k.re.test(clean(name)))?.src || './assets/template-06-shubho-bibaho.webp';

const DOVE_ASSETS = [
  { wing: './assets/template-09-v2-dove0-wing.webp', body: './assets/template-09-v2-dove0-body.webp', left: 40.04 },
  { wing: './assets/template-09-v2-dove1-wing.webp', body: './assets/template-09-v2-dove1-body.webp', left: 54 }
];

const BFLY_ASSETS = [
  { wing: './assets/template-09-v2-bfly0-wing.webp', body: './assets/template-09-v2-bfly0-body.webp' },
  { wing: './assets/template-09-v2-bfly1-wing.webp', body: './assets/template-09-v2-bfly1-body.webp' }
];

const STYLE = `
.t9{--ivory:#F5EBDD;--gold:#D6B46A;--gold-d:#7d5f26;--wine:#641c2e;--ink:#43331a;--navy:#10275a;--g:#a9813a;--cover:url("./assets/template-09-v2-cover.webp");--img:url("./assets/template-09-v2-hourglass.webp");--arch:url("./assets/template-09-v2-arch.webp");position:relative;width:100%;min-height:100vh;min-height:100dvh;background:#f3e6cc;color:var(--navy);font-family:'Cormorant Garamond',Georgia,serif;overflow-x:hidden}
.t9,.t9 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.t9.t9-locked{height:100vh;height:100dvh;max-height:100vh;max-height:100dvh;overflow:hidden}

/* Cover Overlay (starts opacity: 1 for instant FCP; fixed full viewport) */
.t9 #cv,.t9 .t9-gate{position:absolute;inset:0;z-index:20;opacity:1;display:grid;place-items:center;background:#e9dcc2;transition:opacity .6s;cursor:pointer;touch-action:manipulation}
.t9 .t9-cv{position:fixed;inset:0;z-index:20}
.t9 .t9-gate{cursor:pointer;touch-action:manipulation}
.t9 #cv.o,.t9 .t9-gate.t9-open{pointer-events:none}
.t9-card{position:relative;width:min(100vw,66.66vh);width:min(100vw,66.66dvh);max-width:100%;aspect-ratio:2/3;max-height:100vh;max-height:100dvh;cursor:pointer;background:var(--cover) center/100% 100% no-repeat}
.t9-card>canvas{width:100%;height:100%;display:block}
.t9 .dv{position:absolute;top:16.15%;width:10.55%;height:8.33%;border:0;padding:0;background:none;cursor:pointer;touch-action:manipulation;animation:t9Hov 3.2s ease-in-out infinite}
.t9 .dv img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.t9 .dv .w{transform-origin:59% 61%;animation:t9Flap 1.6s ease-in-out infinite}
.t9 .d1 .w{transform-origin:41% 61%;animation-name:t9Flap1}
.t9 .d1{animation-delay:-.7s}
.t9 .dv:focus-visible{outline:2px solid var(--g)}
@keyframes t9Hov{50%{transform:translate(0,-5%) rotate(2deg)}}
@keyframes t9Flap{50%{transform:rotate(17deg) scaleY(.8)}}
@keyframes t9Flap1{50%{transform:rotate(-17deg) scaleY(.8)}}
.t9 #fx{position:fixed;inset:0;width:100%;height:100%;z-index:30;pointer-events:none}

/* Pages & Story Arch */
.t9-main{width:100%;min-height:100vh;min-height:100dvh;container-type:inline-size}
.t9 .pg{max-width:500px;margin:0 auto;min-height:100vh;min-height:100dvh;padding:clamp(112px,30cqw,165px) 8% calc(92px + env(safe-area-inset-bottom,0px));text-align:center;color:var(--navy);font:600 17px/1.4 'Cormorant Garamond',serif;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:12px;position:relative}
.t9 #story.pg{background:var(--arch) center/100% 100% no-repeat}
@media(min-width:500px){.t9 #story.pg{min-height:750px}}
.t9 .pg h2{margin:0;font:400 clamp(28px,8.5cqw,40px)/1.15 'Great Vibes',cursive;color:var(--navy)}
.t9 .pg h3{margin:0;font:400 clamp(24px,7cqw,32px)/1.15 'Great Vibes',cursive;color:var(--navy)}
.t9 .pg p{margin:0}

.t9 .glass{width:100%;padding:clamp(20px,5cqw,28px) clamp(12px,3.5cqw,18px);display:flex;flex-direction:column;align-items:center;gap:clamp(8px,2cqw,12px);border:1px solid #d6b46a;border-radius:140px 140px 18px 18px;background:rgba(255,250,240,0.68);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 12px 30px rgba(110,80,25,.19)}
.t9 #story h2{padding:10px 12px 0}
.t9 .sky{position:relative;width:100%;height:clamp(88px,24cqw,110px);flex-shrink:0}
.t9 .fd{position:absolute;top:0;width:clamp(74px,21cqw,88px);height:clamp(92px,26cqw,110px);animation:t9Fly0 5s ease-in-out infinite;pointer-events:none}
.t9 .fd img{position:absolute;left:0;top:0;width:100%;height:auto}
.t9 .fd .w{transform-origin:57% 56%;animation:t9Flap 1.2s ease-in-out infinite}
.t9 .f0{left:2%}
.t9 .f1{right:2%;animation-name:t9Fly1}
.t9 .f1 .w{transform-origin:36% 56%;animation-name:t9Flap1}
@keyframes t9Fly0{25%{transform:translate(14px,-12px)}50%{transform:translate(30px,0) rotate(4deg)}75%{transform:translate(14px,8px)}}
@keyframes t9Fly1{25%{transform:translate(-14px,-12px)}50%{transform:translate(-30px,0) rotate(-4deg)}75%{transform:translate(-14px,8px)}}

/* Dual Equal Couple Columns (mobile-first, balanced 2-line wrap, zero ellipsis) */
.t9 .duo,.t9 .cp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(8px,3cqw,14px);width:100%;align-items:start}
.t9 .col{min-width:0;width:100%;display:flex;flex-direction:column;align-items:center;gap:clamp(3px,0.9cqw,6px)}
.t9 .pic{width:clamp(78px,22cqw,92px);height:clamp(78px,22cqw,92px);margin:0 auto 4px;border-radius:50%;border:3px double var(--g);object-fit:cover;display:grid;place-items:center;font:400 40px 'Great Vibes',cursive;background:#fff8e8;overflow:hidden;flex-shrink:0}
.t9 .pic img{width:100%;height:100%;object-fit:cover;display:block}
.t9 .t9-role{font:700 clamp(10px,2.4cqw,12px)/1 'Montserrat',sans-serif;letter-spacing:.2em;color:var(--gold-d);text-transform:uppercase}
.t9 .nm-slot{width:100%;min-height:clamp(38px,11cqw,56px);display:flex;align-items:center;justify-content:center}
.t9 .nm{font:400 calc(clamp(20px,6.8cqw,30px) * var(--nm-scale,1))/1.12 'Great Vibes',cursive;color:var(--navy);white-space:normal;text-wrap:balance;overflow-wrap:break-word;word-break:normal;hyphens:none;max-width:100%;width:100%;text-align:center}
.t9 .t9-rel{font:700 clamp(10.5px,2.5cqw,12.5px)/1.1 'Montserrat',sans-serif;letter-spacing:.12em;color:var(--gold-d);text-transform:lowercase}
.t9 .t9-par{font:600 clamp(12.5px,3.3cqw,16px)/1.25 'Cormorant Garamond',serif;color:var(--navy);max-width:100%;text-wrap:balance;overflow-wrap:break-word;word-break:normal}
.t9 .t9-addr{font:500 italic clamp(11.5px,3cqw,14.5px)/1.25 'Cormorant Garamond',serif;color:var(--ink);max-width:100%;white-space:normal;text-wrap:balance;overflow-wrap:break-word;word-break:break-word}
.t9 .t9-orn{color:var(--gold-d);font-size:clamp(14px,3.8cqw,18px);line-height:1}

/* ===== SAVE THE DATE HOURGLASS SECTION ===== */
.t9 #dates-section.t9-std{position:relative;overflow:hidden;min-height:max(100vh,700px);min-height:max(100dvh,700px);padding:env(safe-area-inset-top,0px) 0 calc(88px + env(safe-area-inset-bottom,0px));background:radial-gradient(ellipse at 50% 44%,#fbf3e6 0%,#F5EBDD 58%,#e8d5b0 100%);color:var(--ink);font-family:'Montserrat',system-ui,sans-serif;max-width:none;width:100%;display:block}
.t9 #std-stage{position:absolute;inset:0;--h:min(44vh,380px,84vw);--h:min(44dvh,380px,84vw)}
.t9 #std-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.t9 .std-rays{position:absolute;left:50%;top:48%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;pointer-events:none;opacity:0;transition:opacity 1.2s;background:repeating-conic-gradient(from 0deg,rgba(236,205,130,.34) 0 1.6deg,transparent 1.6deg 11deg);-webkit-mask-image:radial-gradient(circle,#000 0,transparent 14%);mask-image:radial-gradient(circle,#000 0,transparent 14%)}
.t9 .flowing .std-rays{opacity:.8}
.t9 .revealed .std-rays{opacity:.35}
.t9 .std-title{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + clamp(24px,5.5dvh,48px));margin:0;padding:0 20px;text-align:center;font:italic 500 clamp(20px,6vw,29px)/1.25 'Playfair Display',Georgia,serif;color:var(--ink);transition:opacity .8s}
.t9 .std-prompt{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + clamp(90px,13dvh,120px));margin:0;padding:0 16px;text-align:center;font:600 10.5px/1.2 'Montserrat',sans-serif;letter-spacing:.3em;color:var(--gold-d);transition:opacity .8s}
.t9 .revealed .std-title,.t9 .revealed .std-prompt,.t9 .flowing .std-prompt{opacity:0}
.t9 .std-shadow{position:absolute;left:50%;top:calc(48% + var(--h)/2 + 6px);width:calc(var(--h)*.42);height:14px;margin-left:calc(var(--h)*-.21);background:radial-gradient(ellipse,rgba(120,90,30,.3),transparent 70%);animation:t9Sh 6s ease-in-out infinite}
.t9 .revealed .std-shadow{animation:none;opacity:0;transition:opacity 1s}
@keyframes t9Sh{50%{transform:scaleX(.8);opacity:.55}}

.t9 #std-hg{position:absolute;left:50%;top:48%;width:calc(var(--h)*.613);height:var(--h);margin:calc(var(--h)/-2) 0 0 calc(var(--h)*-.3065);perspective:900px;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;outline:none;transition:opacity 1.2s,transform 1.2s cubic-bezier(.2,.7,.2,1)}
.t9 #std-hg:active{cursor:grabbing}
.t9 #std-hg:focus-visible{outline:1px dashed var(--gold);outline-offset:8px}
.t9 #std-hg.locked{touch-action:auto;cursor:default}
.t9 .revealed #std-hg{opacity:.85;transform:scale(.68)}
.t9 .end #std-hg{opacity:0;visibility:hidden;transition:opacity 1s,visibility 0s 1s}
.t9 .end .std-rays{opacity:0}
.t9 .instant *{transition:none!important;animation:none!important}
.t9 .revealed #std-art{filter:drop-shadow(0 0 22px rgba(236,200,110,.7))}
.t9 .std-float{width:100%;height:100%;animation:t9Fl 6s ease-in-out infinite}
@keyframes t9Fl{50%{transform:translateY(-10px)}}
.t9 #std-drag{width:100%;height:100%;will-change:transform}
.t9 #std-art{transition:filter 1.2s;position:relative;width:100%;height:100%;filter:drop-shadow(0 12px 20px rgba(120,90,30,.25))}
.t9 #std-art svg,.t9 .std-glass{position:absolute;inset:0;width:100%;height:100%}
.t9 .std-glass{will-change:transform}
.t9 .std-glass i{position:absolute;left:0;width:100%;height:calc(50% + .5px);background:var(--img) 0 0/100% 100% no-repeat}
.t9 .std-glass i:last-child{bottom:0;transform:scaleY(-1)}
.t9 .std-glass b{position:absolute;inset:0;opacity:var(--so,0);mix-blend-mode:screen;-webkit-mask:var(--img) 0 0/100% 100% no-repeat;mask:var(--img) 0 0/100% 100% no-repeat;background:linear-gradient(180deg,transparent,rgba(255,252,225,.95) 50%,transparent) 0 var(--sy,0%)/100% 34% no-repeat}

.t9 .std-hand{position:absolute;left:50%;top:9%;width:36px;margin-left:-18px;pointer-events:none;opacity:0;animation:t9Pull 2.8s ease-in-out infinite .6s}
.t9 .std-hand.off{display:none}
@keyframes t9Pull{0%{transform:translateY(0);opacity:0}18%{opacity:.95}72%{transform:translateY(calc(var(--h)*.27));opacity:.95}100%{transform:translateY(calc(var(--h)*.31));opacity:0}}

.t9 .std-ring{position:absolute;border-radius:50%;pointer-events:none;opacity:0;transform:translate(-50%,-50%) scale(.3);border:2px solid rgba(243,221,156,.95);box-shadow:0 0 16px 3px rgba(236,200,110,.6),inset 0 0 12px rgba(236,200,110,.5);transition:opacity 1s,transform 1.2s cubic-bezier(.2,.8,.2,1)}
.t9 .std-ring.on{opacity:.9;transform:translate(-50%,-50%) scale(1)}
.t9 .std-ring.out{opacity:0;transform:translate(-50%,-50%) scale(1.45);transition:opacity 1.3s ease-in,transform 1.4s ease-out}
.t9 .std-lglow{position:absolute;left:16%;right:16%;top:63%;height:22%;border-radius:50%;opacity:0;mix-blend-mode:screen;transition:opacity .5s;background:radial-gradient(ellipse,rgba(255,226,150,.95),rgba(236,190,100,.4) 50%,transparent 72%)}
.t9 .std-lglow.on{opacity:1}

/* ===== INVITATION CARD + COUNTDOWN ===== */
.t9 .std-info{position:absolute;left:50%;top:calc(50% - 38px);width:min(92vw,392px);transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;transition:transform 1.1s cubic-bezier(.2,.8,.2,1)}
.t9 .std-plaque-wrap{position:relative;width:100%;margin-bottom:26px;opacity:0;transform:perspective(900px) rotateX(58deg) rotateY(-22deg) scale(.65);filter:blur(7px) drop-shadow(0 16px 30px rgba(90,60,25,.3));transition:opacity 1.2s ease-out,transform 1.7s cubic-bezier(.16,.9,.24,1),filter 1.3s ease-out}
.t9 .std-plaque-wrap.em{opacity:1;transform:perspective(900px) rotateX(0) rotateY(0) scale(1);filter:blur(0) drop-shadow(0 16px 30px rgba(90,60,25,.3))}
.t9 .std-card,.t9 .std-in{--m:radial-gradient(circle var(--r) at 0 0,#0000 97%,#000) top left,radial-gradient(circle var(--r) at 100% 0,#0000 97%,#000) top right,radial-gradient(circle var(--r) at 0 100%,#0000 97%,#000) bottom left,radial-gradient(circle var(--r) at 100% 100%,#0000 97%,#000) bottom right;-webkit-mask:var(--m);mask:var(--m);-webkit-mask-size:51% 51%;mask-size:51% 51%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}
.t9 .std-card{--r:17px;padding:2px;background:var(--wine)}
.t9 .std-in{--r:16px;position:relative;overflow:hidden;padding:0 18px 32px;text-align:center;background:linear-gradient(160deg,#fffdf8,#f8f0e1)}
.t9 .std-in::before{content:"";position:absolute;inset:8px;border:1px solid var(--gold);box-shadow:inset 0 0 0 3px #fffdf8,inset 0 0 0 4px rgba(214,180,106,.55);pointer-events:none}
.t9 .std-in::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(105deg,transparent 38%,rgba(232,198,110,.5) 50%,transparent 62%) -160% 0/260% 100% no-repeat}
.t9 .sweep .std-in::after{animation:t9Sw 1.8s ease-out}
@keyframes t9Sw{to{background-position:160% 0}}
.t9 .std-in>*{position:relative;z-index:1}
.t9 .std-orn{display:block;fill:none;stroke:#c4a055;stroke-width:1;stroke-linecap:round;stroke-linejoin:round}
.t9 .std-in>.std-fl{position:absolute;top:10px;left:10px;width:26%}
.t9 .std-in>.std-fl.r{left:auto;right:10px;transform:scaleX(-1)}
.t9 .std-fl{aspect-ratio:120/100}
.t9 .std-emb{width:100%;max-width:300px;margin:34px auto 6px;aspect-ratio:340/100}
.t9 .std-dv{width:min(76%,250px);margin:10px auto;aspect-ratio:240/18}
.t9 .rv{opacity:0;transform:translateY(14px);transition:opacity .8s ease-out var(--d,0s),transform .8s cubic-bezier(.2,.8,.2,1) var(--d,0s)}
.t9 .txt .rv{opacity:1;transform:none}
.t9 .std-eyebrow{margin:8px 0 0;font:600 clamp(14.5px,4.5vw,19px)/1.3 'Playfair Display',Georgia,serif;letter-spacing:.07em;color:var(--wine)}
.t9 .std-date{margin:0;font:700 clamp(26px,8.6vw,40px)/1.1 'Playfair Display',Georgia,serif;color:var(--wine)}
.t9 .std-day{margin:2px 0 0;font:400 clamp(26px,8.2vw,36px)/1.15 'Great Vibes',cursive;color:#1f1a17}
.t9 .std-time{margin:6px 0 0;font:400 clamp(14px,4.2vw,18px)/1.3 'Playfair Display',Georgia,serif;color:#1f1a17}
.t9 .std-tag{margin:14px 0 0;font:500 clamp(9.5px,2.9vw,11.5px)/1.4 'Montserrat',sans-serif;letter-spacing:.2em;color:#1f1a17}
.t9 .std-cdwrap{padding-bottom:10px;max-height:0;opacity:0;overflow:hidden;transform:translateY(16px)}
.t9 .cd .std-cdwrap{max-height:260px;opacity:1;transform:none;transition:max-height 1.1s cubic-bezier(.2,.8,.2,1),opacity .9s .25s,transform .9s .25s}
.t9 .std-cdp{position:relative;margin:18px 2px 0;padding:14px 2px 12px;border:1.5px solid var(--gold);border-radius:12px;background:linear-gradient(#fffdf8,#f9f2e5);box-shadow:inset 0 0 0 3px #fffdf8,inset 0 0 0 4px rgba(214,180,106,.55),0 6px 14px rgba(110,80,25,.14)}
.t9 .std-cdp>.std-sp{position:absolute;top:6px;left:6px;width:28px;aspect-ratio:50/60}
.t9 .std-cdp>.std-sp.r{left:auto;right:6px;transform:scaleX(-1)}
.t9 .std-cdh{margin:0 0 12px;display:flex;align-items:center;gap:8px;padding:0 30px;font:italic 400 clamp(15px,4.6vw,19px)/1.2 'Playfair Display',Georgia,serif;color:var(--wine)}
.t9 .std-cdh::before,.t9 .std-cdh::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--gold))}
.t9 .std-cdh::after{transform:scaleX(-1)}
.t9 .std-cd{display:grid;grid-template-columns:repeat(4,1fr)}
.t9 .std-cd div+div{border-left:1px solid rgba(196,160,85,.5)}
.t9 .std-cd b{display:flex;align-items:center;justify-content:center;width:clamp(46px,15.5vw,64px);height:clamp(38px,12.5vw,48px);margin:0 auto;border:1.5px solid var(--gold);border-bottom:0;border-radius:999px 999px 0 0;font:700 clamp(21px,6.8vw,30px)/1 'Playfair Display',Georgia,serif;font-variant-numeric:tabular-nums;color:var(--wine)}
.t9 .std-cd span{display:block;margin-top:6px;font:500 clamp(8px,2.4vw,10px)/1 'Montserrat',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#1f1a17}
.t9 .std-cal{position:absolute;left:50%;bottom:-24px;display:inline-flex;align-items:center;gap:10px;padding:14px 26px;white-space:nowrap;cursor:pointer;border:1.5px solid transparent;border-radius:999px;font:600 11.5px/1 'Montserrat',sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#e9cf8f;opacity:0;transform:translate(-50%,10px);pointer-events:none;background:linear-gradient(#7d2539,#561522) padding-box,linear-gradient(135deg,#f6e3aa,#D6B46A 50%,#b8913f) border-box;box-shadow:0 8px 18px rgba(100,28,46,.4)}
.t9 .cd .std-cal{opacity:1;transform:translate(-50%,0);pointer-events:auto;transition:opacity .8s .5s,transform .8s .5s}
.t9 .std-cal:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
@media (max-width:480px){.t9 .std-in{padding:0 14px 30px}.t9 .std-emb{margin:26px auto 4px;max-width:268px}}

/* ===== PROGRAMME & VENUE ===== */
.t9 #prog.pg,.t9 #map-section.pg{background:radial-gradient(ellipse at 50% 44%,#fbf3e6,#F5EBDD 58%,#e8d5b0);max-width:none;width:100%;min-height:100dvh;padding:48px 16px 64px;justify-content:center;gap:16px}
.t9 #map-section.pg{padding-bottom:calc(98px + env(safe-area-inset-bottom,0px))}
.t9 .ev{width:100%;max-width:300px;padding:10px 10px 14px;border:1px solid var(--g);border-radius:18px;background:rgba(255,250,240,.88);box-shadow:0 10px 24px rgba(110,80,25,.19);text-align:center}
.t9 #map-section .ev{max-width:360px}
.t9 .shot{position:relative;aspect-ratio:16/10;margin-bottom:8px;border:1px solid var(--g);border-radius:12px;overflow:hidden;display:grid;place-items:center;background:#efe0c0;color:#7a5a20;font-size:14px}
.t9 #map-section .shot{aspect-ratio:4/3}
.t9 .ev .shot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.t9 .ev p{margin:3px 0 0;overflow-wrap:anywhere}
.t9 .note{margin-top:6px!important;padding-top:6px;border-top:1px solid rgba(214,180,106,.5);font:italic 500 15.5px/1.35 'Cormorant Garamond',serif;color:var(--ink)}

.t9 .t9-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;width:100%;max-width:360px;margin:4px 0}
.t9 .t9-map-btn{display:inline-flex;align-items:center;justify-content:center;color:#fff;background:var(--navy);padding:11px 22px;border-radius:999px;text-decoration:none;font:600 12px/1 'Montserrat',sans-serif;letter-spacing:.14em;text-transform:uppercase;border:1px solid rgba(214,180,106,.6);box-shadow:0 6px 16px rgba(16,39,90,.25)}
.t9 .t9-rsvp-btn{display:inline-flex;align-items:center;justify-content:center;padding:12px 24px;border-radius:999px;border:1px solid rgba(214,180,106,.8);background:linear-gradient(135deg,#7d2539,#561522);color:#f3dd9c;font:600 12px/1 'Montserrat',sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;box-shadow:0 8px 20px rgba(110,31,47,.32)}
.t9 .t9-contacts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.t9 .t9-contacts a{color:var(--navy);background:rgba(255,250,240,.8);border:1px solid rgba(169,129,58,.45);padding:6px 14px;border-radius:999px;font-size:13.5px;text-decoration:none}
.t9 .t9-closing{font-style:italic;color:var(--ink);margin-top:6px!important}
.t9 .t9-family{color:var(--navy)}

@media (max-width:480px){
  .t9 .pg{padding:clamp(98px,28vw,136px) 7% calc(92px + env(safe-area-inset-bottom,0px))}
  .t9 #prog.pg{padding:44px 14px calc(72px + env(safe-area-inset-bottom,0px))}
  .t9 #map-section.pg{padding:44px 14px calc(98px + env(safe-area-inset-bottom,0px))}
}
@media (max-width:380px){
  .t9 .glass{border-radius:96px 96px 18px 18px}
}
@media (prefers-reduced-motion:reduce){
  .t9 .dv,.t9 .dv .w,.t9 .fd,.t9 .fd .w,.t9 .std-float,.t9 .std-shadow,.t9 .std-hand{animation:none!important}
  .t9 .std-hand{opacity:.9}
}
`;

export default function renderT09({ guest = {}, wedding = {}, events = [] } = {}) {
  const g = guest || {};
  const w = wedding || {};
  const orderRef = clean(w.order_reference) || clean(w.ref) || '';

  const rawBride = clean(w.bride_name || w.bride) || 'Bride';
  const rawGroom = clean(w.groom_name || w.groom) || 'Groom';
  const brideFirst = clean(w.name_order) === 'bride_first';
  const [firstRaw, secondRaw] = brideFirst ? [rawBride, rawGroom] : [rawGroom, rawBride];

  const guestName = clean(g.name || g.guest_name);
  const withFamily = Boolean(g.with_family);
  const personsCount = Number(g.persons) || 1;
  const guestDisplay = guestName
    ? (withFamily && !/family/i.test(guestName) ? `${guestName} & Family` : guestName)
    : 'Respected Guest';
  const personsLabel = withFamily
    ? 'Family'
    : `${personsCount} ${personsCount === 1 ? 'Person' : 'Persons'}`;

  const bridePhoto = safeImg(
    w.bride_photo || w.bride_photo_url || w.bride_image || w.photo_bride || w.image2
    || (orderRef ? getStoredPhoto(`wedding_bride_photo_${orderRef}`) : '')
  ) || './assets/template-06-bride.webp';
  const groomPhoto = safeImg(
    w.groom_photo || w.groom_photo_url || w.groom_image || w.photo_groom || w.image1
    || (orderRef ? getStoredPhoto(`wedding_groom_photo_${orderRef}`) : '')
  ) || './assets/template-06-groom.webp';
  const venuePhoto = safeImg(
    w.venue_photo || w.venue_photo_url || w.venue_image || w.banquet_photo || w.banquet_image || w.photo_venue || w.image4
    || (orderRef ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : '')
  ) || './assets/template-06-shubho-bibaho.webp';

  const brideParents = clean(w.bride_parents || w.bride_father);
  const groomParents = clean(w.groom_parents || w.groom_father);
  const brideAddr = clean(w.bride_address || w.bride_city);
  const groomAddr = clean(w.groom_address || w.groom_city);

  const offset = clean(w.timezone_offset) || '+05:30';
  const rawDate = clean(w.event_date || w.date);
  const day = dparts(rawDate);
  const targetTs = parseWhen(rawDate, w.time, offset) ?? parseWhen(rawDate, '', offset);
  const timeText = fmtTime(w.time || w.ceremony_time);
  const dateDisplay = day ? longDate(day) : (rawDate || 'Date to be announced');
  const dayDisplay = day ? weekdayLong(day) : '';
  const ceremonyTitle = clean(w.ceremony_title) || 'Wedding Ceremony';
  const stdTimeText = timeText ? `${ceremonyTitle} at ${timeText}` : ceremonyTitle;

  const hallName = clean(w.venue_name || w.venue_title || w.banquet_name || w.venue);
  const venueName = hallName || (rawDate ? 'Grand Celebration Venue' : 'Venue To Follow');
  const venueAddr = clean(w.venue_address || w.address || w.city || w.location) || (!hallName ? 'Location To Follow' : '');
  const where = [venueName, clean(w.city)].filter(Boolean).join(', ');
  const rawMap = safeUrl(w.map_url);
  const mapUrl = esc(rawMap || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName} ${venueAddr}`)}`);
  const venueComment = clean(w.comment || w.venue_comment || w.note);

  const evsList = Array.isArray(events) && events.length ? events : [
    { event_name: 'Haldi', event_date: rawDate || '2027-02-19', event_time: '11:00 AM', note: 'Joyful morning blessings' },
    { event_name: 'Sangeet', event_date: rawDate || '2027-02-20', event_time: '7:00 PM', note: 'Evening of music & celebration' },
    { event_name: 'Wedding', event_date: rawDate || '2027-02-21', event_time: timeText || '7:30 PM', note: 'Sacred vows & dinner' }
  ];

  const shotHtml = (src, name) => `<div class="shot">${esc(name)} photo${src ? `<img loading="lazy" decoding="async" src="${esc(src)}" alt="${esc(name)}" onerror="this.remove()">` : ''}</div>`;

  const eventsHtml = evsList.map(ev => {
    const evName = clean(ev.event_name || ev.name || ev.title) || 'Celebration';
    const evImg = safeImg(ev.image_url || ev.photo || ev.event_photo || ev.image) || eventArtOf(evName);
    const ep = dparts(ev.event_date || ev.date || rawDate);
    const et = fmtTime(ev.event_time || ev.time);
    const whenStr = [ep ? shortDate(ep) : clean(ev.event_date || ev.date), et].filter(Boolean).join(' · ');
    const evLoc = clean(ev.venue || ev.location);
    const evNote = clean(ev.note || ev.comment || ev.description || ev.event_comment);
    return `
      <div class="ev">
        ${shotHtml(evImg, evName)}
        <h3>${esc(evName)}</h3>
        ${whenStr ? `<p>${esc(whenStr)}</p>` : ''}
        ${evLoc ? `<p>${esc(evLoc)}</p>` : ''}
        ${evNote ? `<p class="note">${esc(evNote)}</p>` : ''}
      </div>`;
  }).join('');

  const coupleCols = brideFirst
    ? [
        { name: rawBride, role: 'Bride', lb: 'd/o', parents: brideParents, addr: brideAddr, photo: bridePhoto },
        { name: rawGroom, role: 'Groom', lb: 's/o', parents: groomParents, addr: groomAddr, photo: groomPhoto }
      ]
    : [
        { name: rawGroom, role: 'Groom', lb: 's/o', parents: groomParents, addr: groomAddr, photo: groomPhoto },
        { name: rawBride, role: 'Bride', lb: 'd/o', parents: brideParents, addr: brideAddr, photo: bridePhoto }
      ];

  const signature = clean(w.footer_text) || clean(w.families) || `The ${rawBride} & ${rawGroom} Families`;
  const contacts = lines(w.rsvp_contacts);
  const defaultMusic = safeAudioUrl(w.music_url) || 'invitation.mp3';

  return `
<style>${STYLE}${PRIME_FOOTER_CSS}</style>
<link rel="stylesheet" href="${FONT_HREF}" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="${FONT_HREF}"></noscript>
<div
  class="t9 t9-js t9-locked"
  data-when="${esc(String(targetTs ?? ''))}"
  data-music="${esc(defaultMusic)}"
  data-first="${esc(firstRaw)}"
  data-second="${esc(secondRaw)}"
  data-guest="${esc(guestDisplay)}"
  data-persons="${esc(personsLabel)}"
  data-ceremony="${esc(ceremonyTitle)}"
  data-venue="${esc(where)}"
  data-date-text="${esc(dateDisplay)}"
  data-day-text="${esc(dayDisplay)}"
  data-time-text="${esc(stdTimeText)}"
>
  <!-- Front Cover Overlay (Crystal Glass Doves Cover) -->
  <div id="cv" class="t9-cv t9-gate" data-screen="0" role="button" tabindex="0" aria-label="Open invitation" data-open>
    <div class="t9-card" id="card">
      <canvas id="t9-cv-canvas" width="660" height="990" role="img" aria-label="Wedding of ${esc(firstRaw)} and ${esc(secondRaw)}. Invited: ${esc(guestDisplay)}"></canvas>
      ${DOVE_ASSETS.map((d, i) => `
        <button type="button" class="dv d${i}" style="left:${d.left}%" aria-label="Open invitation" data-open>
          <img class="w" src="${d.wing}" alt="" decoding="async"><img src="${d.body}" alt="" decoding="async">
        </button>`).join('')}
    </div>
  </div>
  <canvas id="fx" aria-hidden="true"></canvas>

  <main id="main" class="t9-main">
    <!-- Page 2: Couple & Family Story -->
    <section class="pg" id="story" data-screen="1">
      <div class="glass">
        <h2>Two Hearts · One Destiny</h2>
        <p>Together with their Families</p>
        <p><i>The Journey of Love &amp; Togetherness</i></p>
        <div class="sky">
          ${BFLY_ASSETS.map((b, i) => `
            <div class="fd f${i}" aria-hidden="true">
              <img class="w" src="${b.wing}" alt="" loading="lazy" decoding="async"><img src="${b.body}" alt="" loading="lazy" decoding="async">
            </div>`).join('')}
        </div>
        <div class="duo">
          ${coupleCols.map(c => `
            <div class="col">
              <div class="pic">${c.photo ? `<img loading="eager" decoding="async" src="${esc(c.photo)}" alt="${esc(c.name)}" onerror="this.remove()">` : esc(c.name.charAt(0).toUpperCase() || '♥')}</div>
              <p class="t9-role">${c.role}</p>
              <div class="nm-slot"><h3 class="nm" ${getCoupleNameAttrs(c.name)}>${esc(c.name)}</h3></div>
              ${c.parents ? `<p class="t9-rel">${c.lb}</p><p class="t9-par">${esc(c.parents)}</p>` : ''}
              ${c.addr ? `<p class="t9-addr">${esc(c.addr)}</p>` : ''}
            </div>`).join('')}
        </div>
        <p class="t9-orn">❖</p>
        <p><i>Two hearts, two families,<br>one beautiful beginning.</i></p>
      </div>
    </section>

    <!-- Page 3: Interactive Hourglass Save the Date -->
    <section class="pg t9-std dates-section" id="dates-section" data-screen="2" aria-label="Save the date">
      <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
        <path id="t9-lf" d="M0 0C5-7 13-7 18 0C13 7 5 7 0 0Z"/>
        <symbol id="t9-fl" viewBox="0 0 120 100"><g transform="translate(30 32)"><ellipse cy="-11" rx="6.5" ry="10"/><ellipse cy="-11" rx="6.5" ry="10" transform="rotate(72)"/><ellipse cy="-11" rx="6.5" ry="10" transform="rotate(144)"/><ellipse cy="-11" rx="6.5" ry="10" transform="rotate(216)"/><ellipse cy="-11" rx="6.5" ry="10" transform="rotate(288)"/><circle r="3.5"/></g><path d="M42 22C60 6 84 14 114 5M22 46C12 64 16 82 26 98"/><use href="#t9-lf" transform="translate(58 14) rotate(-25)"/><use href="#t9-lf" transform="translate(80 12) rotate(20) scale(.8)"/><use href="#t9-lf" transform="translate(98 8) rotate(-15) scale(.7)"/><use href="#t9-lf" transform="translate(14 62) rotate(75)"/><use href="#t9-lf" transform="translate(16 80) rotate(100) scale(.8)"/><use href="#t9-lf" transform="translate(24 94) rotate(70) scale(.7)"/><circle cx="106" cy="20" r="2.5"/><circle cx="52" cy="56" r="3"/></symbol>
        <g id="t9-lw"><path d="M130 94C84 90 52 64 56 20"/><use href="#t9-lf" transform="translate(112 90) rotate(170)"/><use href="#t9-lf" transform="translate(88 80) rotate(-150)"/><use href="#t9-lf" transform="translate(70 64) rotate(-125)"/><use href="#t9-lf" transform="translate(60 46) rotate(-105)"/><use href="#t9-lf" transform="translate(58 28) rotate(-95)"/><use href="#t9-lf" transform="translate(100 86) rotate(-120) scale(.8)"/><use href="#t9-lf" transform="translate(78 72) rotate(-90) scale(.8)"/><use href="#t9-lf" transform="translate(64 55) rotate(-70) scale(.8)"/><use href="#t9-lf" transform="translate(60 36) rotate(-60) scale(.7)"/></g>
        <path id="t9-fs" d="M2 62C22 62 34 42 50 50C60 56 54 66 46 62C40 58 46 52 52 56"/>
        <symbol id="t9-emb" viewBox="0 0 340 100"><use href="#t9-lw" transform="translate(40 0)"/><use href="#t9-lw" transform="translate(300 0) scale(-1 1)"/><circle cx="158" cy="56" r="16"/><circle cx="182" cy="56" r="16"/><path d="M170 32c-9-6-10-13-5-15 3-1 5 1 5 3 0-2 2-4 5-3 5 2 4 9-5 15z"/><use href="#t9-fs"/><use href="#t9-fs" transform="translate(340 0) scale(-1 1)"/></symbol>
        <symbol id="t9-dv" viewBox="0 0 240 18"><path d="M8 9H86M154 9H232"/><circle cx="6" cy="9" r="2" fill="#c4a055"/><circle cx="234" cy="9" r="2" fill="#c4a055"/><g id="t9-ds"><path d="M90 9C100 6 108 6 116 9"/><use href="#t9-lf" transform="translate(96 8) rotate(-35) scale(.6)"/><use href="#t9-lf" transform="translate(104 7) rotate(-35) scale(.6)"/><use href="#t9-lf" transform="translate(98 10) rotate(35) scale(.6)"/><use href="#t9-lf" transform="translate(106 9) rotate(35) scale(.6)"/></g><use href="#t9-ds" transform="translate(240 0) scale(-1 1)"/><path d="M120 3l2.5 6-2.5 6-2.5-6z" fill="#c4a055"/></symbol>
        <symbol id="t9-sp" viewBox="0 0 50 60"><path d="M8 56C8 34 20 16 44 6"/><use href="#t9-lf" transform="translate(9 44) rotate(-100) scale(.75)"/><use href="#t9-lf" transform="translate(14 30) rotate(-60) scale(.75)"/><use href="#t9-lf" transform="translate(24 18) rotate(-30) scale(.75)"/><use href="#t9-lf" transform="translate(36 10) rotate(-10) scale(.7)"/></symbol>
      </defs></svg>
      <div id="std-stage">
        <div class="std-rays"></div>
        <canvas id="std-fx"></canvas>
        <h2 class="std-title">Auspicious Wedding Muhurat</h2>
        <div class="std-shadow"></div>

        <div id="std-hg" role="button" tabindex="0" aria-label="Tap or pull down hourglass to reveal the wedding date">
          <div class="std-float"><div id="std-drag">
            <div id="std-art">
              <svg id="std-sand" viewBox="0 0 620 1011" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="gSand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dfa4"/><stop offset="1" stop-color="#c79c4a"/></linearGradient>
                  <pattern id="pGrain" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#fff6d6" opacity=".7"/><circle cx="6.5" cy="6.5" r="1" fill="#9a7428" opacity=".45"/></pattern>
                </defs>
                <clipPath id="cG"><polygon points="194,132 188,140 180,148 172,156 165,163 160,171 155,179 151,187 148,194 146,202 146,288 148,296 155,311 168,334 191,366 224,404 260,443 287,474 297,498 312,505 297,513 287,537 260,568 224,607 191,645 168,677 155,700 148,715 146,723 146,809 151,824 160,840 172,855 188,871 194,879 442,879 445,871 462,855 475,840 483,824 490,809 490,723 485,715 479,700 467,677 441,645 408,607 371,568 345,537 335,513 320,505 335,498 345,474 371,443 408,404 441,366 467,334 479,311 485,296 490,280 490,202 483,187 475,171 462,156 445,140 442,132"/></clipPath>
                <g clip-path="url(#cG)"><path id="sU" fill="url(#gSand)"/><path id="sUg" fill="url(#pGrain)"/><path id="sL" fill="url(#gSand)"/><path id="sLg" fill="url(#pGrain)"/></g>
              </svg>
              <svg viewBox="0 0 620 1011" preserveAspectRatio="none" aria-hidden="true"><line id="stream" x1="316" x2="316" y1="508" y2="678" stroke="#e3c276" stroke-width="3.2" stroke-dasharray="4 7" opacity="0"/></svg>
              <div class="std-lglow" id="std-lglow"></div>
              <div class="std-glass" id="std-glass"><i><b></b></i><i><b></b></i></div>
            </div>
          </div></div>

          <svg class="std-hand" id="std-hand" viewBox="0 0 48 64" aria-hidden="true">
            <defs><linearGradient id="gHand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dd9c"/><stop offset="1" stop-color="#b98d36"/></linearGradient></defs>
            <circle cx="24" cy="4" r="9" fill="none" stroke="#d4ae5a" stroke-width="1" opacity=".7"/>
            <path d="M20 4c0-2.2 1.8-4 4-4s4 1.8 4 4v24l9.5 2c3 .6 5 3.3 4.6 6.3l-1.6 12.5c-.5 3.9-3.8 6.8-7.7 6.8H22c-2.5 0-4.8-1.3-6.1-3.4L6.5 36.6c-1-1.7-.6-3.8 1-5 1.6-1.2 3.8-.9 5.1.6L20 38V4z" fill="url(#gHand)" fill-opacity=".85" stroke="#fff6d6" stroke-width="1.2"/>
          </svg>
        </div>

        <div class="std-ring" id="std-ring"></div>
        <p class="std-prompt">TAP OR PULL DOWN TO BEGIN</p>

        <div class="std-info">
          <div class="std-plaque-wrap" id="std-plaque" aria-hidden="true">
            <div class="std-card"><div class="std-in">
              <svg class="std-orn std-fl" aria-hidden="true"><use href="#t9-fl"/></svg><svg class="std-orn std-fl r" aria-hidden="true"><use href="#t9-fl"/></svg>
              <svg class="std-orn std-emb" aria-hidden="true"><use href="#t9-emb"/></svg>
              <p class="std-eyebrow rv">THE SACRED WEDDING DATE</p>
              <svg class="std-orn std-dv" aria-hidden="true"><use href="#t9-dv"/></svg>
              <p class="std-date rv" id="std-date" style="--d:.35s">${esc(dateDisplay)}</p>
              ${dayDisplay ? `<p class="std-day rv" id="std-day" style="--d:.7s">${esc(dayDisplay)}</p>` : ''}
              <p class="std-time rv" id="std-time" style="--d:1.05s">${esc(stdTimeText)}</p>
              <svg class="std-orn std-dv" aria-hidden="true"><use href="#t9-dv"/></svg>
              <p class="std-tag rv" style="--d:1.4s">A MOMENT TO CHERISH FOREVER</p>
              <div class="std-cdwrap"><div class="std-cdp">
                <svg class="std-orn std-sp" aria-hidden="true"><use href="#t9-sp"/></svg><svg class="std-orn std-sp r" aria-hidden="true"><use href="#t9-sp"/></svg>
                <p class="std-cdh">The Countdown Begins</p>
                <div class="std-cd">
                  <div><b id="cd-d" data-u="d">00</b><span>Days</span></div>
                  <div><b id="cd-h" data-u="h">00</b><span>Hours</span></div>
                  <div><b id="cd-m" data-u="m">00</b><span>Minutes</span></div>
                  <div><b id="cd-s" data-u="s">00</b><span>Seconds</span></div>
                </div>
              </div></div>
            </div></div>
            <button class="std-cal" id="std-cal" type="button">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>
              Add to Calendar
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Page 4: Wedding Programme -->
    <section class="pg events-section" id="prog" data-screen="3">
      <h2>Wedding Programme</h2>
      ${eventsHtml}
    </section>

    <!-- Page 5: Wedding Venue, Directions, Highlighted RSVP & Prime Footer -->
    <section class="pg venue-section" id="map-section" data-screen="4">
      <h2>Wedding Venue</h2>
      <div class="ev">
        ${shotHtml(venuePhoto, venueName)}
        <h3>${esc(venueName)}</h3>
        ${(venueAddr || where) ? `<p>${esc(venueAddr || where)}</p>` : ''}
        ${venueComment ? `<p class="note">${esc(venueComment)}</p>` : ''}
      </div>
      <div class="t9-actions">
        <a class="t9-map-btn" href="${mapUrl}" target="_blank" rel="noopener noreferrer">Open map</a>
        <button type="button" class="royal-rsvp-launch-btn t9-rsvp-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" aria-label="Respond to Invitation RSVP" style="gap:8px;"><span class="royal-rsvp-icon" aria-hidden="true">💌</span> RESPOND TO INVITATION · RSVP</button>
      </div>
      ${contacts.length ? `<div class="t9-contacts">${contacts.map(c => `<a href="tel:${esc(c.replace(/[^\d+]/g, ''))}">📞 ${esc(c)}</a>`).join('')}</div>` : ''}
      <p class="t9-closing"><i>With love, affection, and best wishes,</i></p>
      <h3 class="t9-family">${esc(signature)}</h3>
      ${renderPrimeFooter({ compact: true, dockSafe: false, color: '#2b1204' })}
    </section>
  </main>
</div>`;
}

export function mount(root, { guest = {}, wedding = {}, events = [] } = {}) {
  const host = root?.classList?.contains('t9') ? root : root?.querySelector?.('.t9') || root;
  if (!host) return () => {};
  if (typeof host._t9Cleanup === 'function') host._t9Cleanup();

  const doc = host.ownerDocument || (typeof document !== 'undefined' ? document : null);
  const win = doc?.defaultView || (typeof window !== 'undefined' ? window : null);

  const $ = s => (typeof host.querySelector === 'function' ? host.querySelector(s) : null);
  const $$ = s => (typeof host.querySelectorAll === 'function' ? [...host.querySelectorAll(s)] : []);
  const undo = [];
  const timers = [];
  const intervals = [];
  const rafIds = [];
  let dead = false;

  const later = (fn, ms) => {
    const id = setTimeout(() => { if (!dead) fn(); }, ms);
    timers.push(id);
    return id;
  };
  const on = (tg, e, f, o) => {
    if (tg && typeof tg.addEventListener === 'function') {
      tg.addEventListener(e, f, o);
      undo.push(() => tg.removeEventListener?.(e, f, o));
    }
  };
  const raf = fn => {
    if (dead || typeof requestAnimationFrame !== 'function') return 0;
    const id = requestAnimationFrame(fn);
    rafIds.push(id);
    return id;
  };

  host.classList?.add('t9-js');

  /* 1. Couple Name Fitting */
  const fit = () => {
    fitCoupleNames(host, '.duo .nm', { maxLines: 2, minPx: 14 });
  };
  on(win, 'resize', fit, { passive: true });
  if (doc?.fonts?.ready && typeof doc.fonts.ready.then === 'function') {
    doc.fonts.ready.then(fit).catch(() => {});
  }
  later(fit, 60);

  /* 2. Audio Control (handled via global floating dock when embedded) */
  let audioEl = null;
  if (win && typeof win.__startWeddingMusic !== 'function' && typeof Audio !== 'undefined') {
    const rawM = String(host.dataset?.music || 'invitation.mp3');
    const resolvedM = rawM.startsWith('../music/') ? './music/' + rawM.slice(9) : rawM;
    audioEl = new Audio(resolvedM);
    audioEl.loop = true;
    if (win.__t9Audio && win.__t9Audio !== audioEl) {
      try { win.__t9Audio.pause(); } catch {}
    }
    win.__t9Audio = audioEl;
    undo.push(() => {
      try { audioEl.pause(); } catch {}
      if (win.__t9Audio === audioEl) win.__t9Audio = null;
    });
  }

  /* 3. Cover Glass Canvas, Doves & Crystalline Shatter Reveal */
  const cvEl = $('#cv') || $('.t9-gate');
  const cardEl = $('#card');
  const canvasEl = $('#t9-cv-canvas');
  const fx = $('#fx');
  const mainEl = $('#main');
  const doves = $$('.dv');

  const ds = host.dataset || {};
  const firstLabel = ds.first || clean(wedding.bride_name) || 'Pari';
  const secondLabel = ds.second || clean(wedding.groom_name) || 'Param';
  const guestLabel = ds.guest || clean(guest.name) || 'Respected Guest';
  const personsLabel = ds.persons || '1 Person';

  if (canvasEl && typeof canvasEl.getContext === 'function') {
    const cx = canvasEl.getContext('2d');
    const bg = typeof Image !== 'undefined' ? new Image() : null;
    const drawText = (t, y, size, font, color = '#10275a', max = 470) => {
      if (!cx) return;
      cx.font = font.replace('#', `${size}px`);
      cx.fillStyle = color;
      cx.fillText(t, 645, y, max);
    };
    const paint = () => {
      if (!cx) return;
      cx.setTransform?.(1, 0, 0, 1, 0, 0);
      if (bg && bg.complete && bg.naturalWidth) cx.drawImage?.(bg, 0, 0, 660, 990);
      cx.setTransform?.(660 / 1024, 0, 0, 990 / 1536, 0, 0);
      cx.textAlign = 'center';
      const G = "600 # 'Cormorant Garamond',serif";
      const I = "italic 500 # 'Cormorant Garamond',serif";
      const V = "# 'Great Vibes',cursive";
      const gold = '#7a5a20';
      drawText('THE WEDDING OF', 450, 34, G, gold);
      drawText(firstLabel, 578, 116, V);
      drawText('— & —', 655, 48, G, gold);
      drawText(secondLabel, 780, 116, V);
      drawText('Together with their Families', 885, 34, I);
      drawText('✦ CORDIALLY INVITED ✦', 975, 35, G, gold);
      drawText(guestLabel, 1038, 44, G);
      drawText(personsLabel, 1088, 36, I);
      cx.fillStyle = '#10275a';
      cx.fillRect?.(470, 1162, 350, 48);
      cx.strokeStyle = '#c9a24e';
      cx.lineWidth = 4;
      cx.strokeRect?.(470, 1162, 350, 48);
      drawText('TAP TO OPEN', 1195, 25, G, '#f3dd9c', 320);
    };
    if (bg) {
      paint();
      bg.onload = () => {
        paint();
        if (doc?.fonts?.load) {
          Promise.all([
            "40px 'Great Vibes'",
            "600 40px 'Cormorant Garamond'",
            "italic 500 40px 'Cormorant Garamond'"
          ].map(f => doc.fonts.load(f))).then(paint, paint);
        }
      };
      bg.onerror = () => { paint(); };
      bg.src = './assets/template-09-v2-cover.webp';
    } else {
      paint();
    }
  }

  const RM = Boolean(win?.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches);
  const fxCtx = fx && typeof fx.getContext === 'function' ? fx.getContext('2d') : null;
  let W = win?.innerWidth || 390;
  let H = win?.innerHeight || 844;
  let dust = [], parts = [], shards = [], cracks = [], flyers = [];
  let hit = null, t0 = 0, rect = null, lastT = 0;

  const R = (a, b) => a + Math.random() * (b - a);
  const sizeFx = () => {
    if (!fx || !fxCtx) return;
    const d = Math.min(win?.devicePixelRatio || 1, 1.5);
    W = win?.innerWidth || 390;
    H = win?.innerHeight || 844;
    fx.width = W * d;
    fx.height = H * d;
    fxCtx.setTransform?.(d, 0, 0, d, 0, 0);
  };
  if (fx && fxCtx) {
    sizeFx();
    on(win, 'resize', sizeFx, { passive: true });
    for (let i = 0; i < (RM ? 0 : 26); i++) {
      dust.push({ x: R(0, W), y: R(0, H), r: R(0.6, 1.8), v: R(0.1, 0.35), p: R(0, 6) });
    }
  }

  const dot = (c, a, b, r, al, col = '#e9c56b') => {
    c.fillStyle = col;
    c.globalAlpha = al * 0.25;
    c.beginPath();
    c.arc(a, b, r * 3, 0, 7);
    c.fill();
    c.globalAlpha = al;
    c.beginPath();
    c.arc(a, b, r, 0, 7);
    c.fill();
  };

  function makeCracks() {
    if (!hit) return;
    for (let i = 0; i < 14; i++) {
      let a = (i / 14) * 6.283 + R(-0.2, 0.2), d = 0;
      const p = [[hit.x, hit.y]];
      while (d < Math.max(W, H) * 0.6) {
        d += R(18, 55);
        a += R(-0.25, 0.25);
        p.push([hit.x + Math.cos(a) * d, hit.y + Math.sin(a) * d]);
      }
      cracks.push(p);
    }
  }

  function shatter() {
    if (!hit || !rect) return;
    const S = W < 600 ? 14 : 18;
    const rad = [0, 28, 62, 105, 160, 230, 330, 460, 700, 1100];
    const P = rad.map(r => Array.from({ length: S }, (_, i) => {
      const a = ((i + R(-0.3, 0.3)) / S) * 6.283;
      const d = r * R(0.85, 1.15);
      return [hit.x + Math.cos(a) * d, hit.y + Math.sin(a) * d];
    }));
    for (let j = 0; j < rad.length - 1; j++) {
      for (let i = 0; i < S; i++) {
        const a = P[j][i], b = P[j][(i + 1) % S], c = P[j + 1][(i + 1) % S], d = P[j + 1][i];
        for (const t of [[a, b, c], [a, c, d]]) {
          const cx = (t[0][0] + t[1][0] + t[2][0]) / 3;
          const cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
          if (cx < rect.left || cx > rect.right || cy < rect.top || cy > rect.bottom) continue;
          const an = Math.atan2(cy - hit.y, cx - hit.x);
          const sp = R(1.5, 6);
          shards.push({
            t: t.map(pt => [pt[0] - cx, pt[1] - cy]),
            cx, cy, x: cx, y: cy,
            vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 1,
            a: 0, va: R(-0.06, 0.06), f: R(0.02, 0.09), d: j * 35, l: 1,
            c: ['#243f8f', '#e6c272', '#fff6dc'][i % 3]
          });
        }
      }
    }
  }

  function drawShard(s, age, dt) {
    if (!fxCtx || !canvasEl || !rect) return;
    if (age > s.d) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 0.09 * dt;
      s.a += s.va * dt;
      s.l -= dt / (70 + s.d / 6);
    }
    const k = Math.max(0, age - s.d) / 1000;
    const flip = Math.cos(k * s.f * 90);
    const z = 1 + k * 0.35;
    fxCtx.save();
    fxCtx.globalAlpha = Math.min(1, s.l * 1.8);
    fxCtx.translate(s.x, s.y);
    fxCtx.rotate(s.a);
    fxCtx.scale(z * (0.2 + 0.8 * Math.abs(flip)), z);
    fxCtx.beginPath();
    s.t.forEach((p, i) => (i ? fxCtx.lineTo(p[0], p[1]) : fxCtx.moveTo(p[0], p[1])));
    fxCtx.closePath();
    fxCtx.save();
    fxCtx.clip();
    if (rect.width > 0 && rect.height > 0 && canvasEl.width > 0 && canvasEl.height > 0) {
      fxCtx.drawImage(canvasEl, rect.left - s.cx, rect.top - s.cy, rect.width, rect.height);
    }
    if (k) {
      fxCtx.globalAlpha *= 0.3 * (1 - Math.abs(flip)) + 0.08;
      fxCtx.fillStyle = s.c;
      fxCtx.fill();
    }
    fxCtx.restore();
    fxCtx.strokeStyle = s.c;
    fxCtx.lineWidth = 0.8;
    fxCtx.stroke();
    fxCtx.restore();
    if (s.l < 0.45 && Math.random() < 0.04) {
      parts.push({ x: s.x, y: s.y, vx: R(-0.4, 0.4), vy: R(-0.8, 0), l: 1, r: R(0.6, 1.6) });
    }
  }

  let coverRunning = false;
  function coverFrame(t) {
    if (dead || !fxCtx || doc?.hidden) { coverRunning = false; return; }
    const dt = Math.min((t - lastT) / 16.7 || 1, 3);
    lastT = t;
    fxCtx.clearRect(0, 0, W, H);
    if ($('#cv')) {
      for (const m of dust) {
        m.y -= m.v * dt;
        if (m.y < 0) m.y = H;
        dot(fxCtx, m.x, m.y, m.r, 0.35 + 0.3 * Math.sin(t / 600 + m.p));
      }
    }
    const age = t0 ? Math.max(0, t - t0) : 0;
    for (let i = shards.length - 1; i >= 0; i--) {
      drawShard(shards[i], age - 850, dt);
      if (shards[i].l <= 0) shards.splice(i, 1);
    }
    if (t0 && age < 850) {
      fxCtx.globalAlpha = 0.9;
      fxCtx.lineWidth = 1.2;
      fxCtx.strokeStyle = '#fff';
      fxCtx.shadowColor = '#e9c56b';
      fxCtx.shadowBlur = 6;
      const n = Math.min(1, age / 500);
      for (const p of cracks) {
        fxCtx.beginPath();
        fxCtx.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < p.length * n; i++) fxCtx.lineTo(p[i][0], p[i][1]);
        fxCtx.stroke();
      }
      fxCtx.shadowBlur = 0;
    }
    if (t0 && age < 700 && hit) {
      const k = age / 700, r = 20 + k * 180;
      const gr = fxCtx.createRadialGradient(hit.x, hit.y, 0, hit.x, hit.y, r);
      gr.addColorStop(0, '#fffbe8');
      gr.addColorStop(1, 'rgba(255,217,122,0)');
      fxCtx.globalAlpha = 1 - k;
      fxCtx.fillStyle = gr;
      fxCtx.beginPath();
      fxCtx.arc(hit.x, hit.y, r, 0, 7);
      fxCtx.fill();
      fxCtx.strokeStyle = '#fff0bd';
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.arc(hit.x, hit.y, r * 0.7, 0, 7);
      fxCtx.stroke();
    }
    for (const f of flyers) {
      const fr = f.getBoundingClientRect?.();
      if (fr && fr.bottom > 0 && Math.random() < 0.7) {
        parts.push({ x: fr.left + fr.width / 2 + R(-8, 8), y: fr.top + fr.height * 0.7, vx: R(-0.5, 0.5), vy: R(0, 1), l: 1, r: R(0.8, 2) });
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.l -= dt / 60;
      if (p.l <= 0) parts.splice(i, 1);
      else dot(fxCtx, p.x, p.y, p.r, p.l);
    }
    fxCtx.globalAlpha = 1;
    if ($('#cv') || shards.length || parts.length || flyers.length) raf(coverFrame);
    else { coverRunning = false; fxCtx.clearRect(0, 0, W, H); }
  }
  const startCoverFx = () => {
    if (!fxCtx || dead || doc?.hidden || coverRunning) return;
    if ($('#cv') || shards.length || parts.length || flyers.length) {
      coverRunning = true;
      lastT = typeof performance !== 'undefined' ? performance.now() : Date.now();
      raf(coverFrame);
    }
  };
  startCoverFx();
  on(doc, 'visibilitychange', () => {
    if (!doc?.hidden) startCoverFx();
  });

  const doneCover = () => {
    cvEl?.remove?.();
    host.classList?.remove('t9-locked');
    flyers.forEach(f => f.remove?.());
    flyers = [];
    if (win && typeof win.__updateRoyalDockVisibility === 'function') {
      try { win.__updateRoyalDockVisibility(); } catch {}
    }
    fit();
  };

  let busy = false;
  function openCover(e, btn) {
    if (busy || !cvEl) return;
    busy = true;

    cvEl.classList?.add('o', 't9-open');
    if (cvEl.style) cvEl.style.pointerEvents = 'none';

    // Immediately unlock floating dock & start music (respecting explicit user mute)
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

    later(doneCover, 5000);
    if (RM || !canvasEl || typeof canvasEl.getBoundingClientRect !== 'function' || !fxCtx) {
      if (cvEl.style) cvEl.style.opacity = '0';
      later(doneCover, 600);
      return;
    }

    const activeDove = btn || doves[0];
    const br = activeDove?.getBoundingClientRect?.() || { left: W * 0.45, top: H * 0.25, width: 40, height: 40 };
    hit = { x: (e && e.clientX) || br.left + br.width / 2, y: (e && e.clientY) || br.top + br.height / 2 };
    const wing = activeDove?.querySelector?.('.w');
    if (wing?.style) wing.style.animationDuration = '.45s';
    activeDove?.animate?.({ scale: [1, 1.3, 1.12] }, { duration: 700, fill: 'forwards' });
    rect = canvasEl.getBoundingClientRect();
    makeCracks();
    t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

    later(() => {
      shatter();
      if (doc?.body) {
        flyers = doves.map((d, i) => {
          const r = d.getBoundingClientRect?.() || { left: W * 0.45, top: H * 0.25, width: 42, height: 42 };
          const f = d.cloneNode(true);
          Object.assign(f.style, {
            position: 'fixed', left: `${r.left}px`, top: `${r.top}px`,
            width: `${r.width}px`, height: `${r.height}px`,
            zIndex: 31, animation: 'none', pointerEvents: 'none'
          });
          const fw = f.querySelector?.('.w');
          if (fw?.style) fw.style.animationDuration = '.38s';
          doc.body.appendChild(f);
          const s = i ? 1 : -1;
          f.animate?.([
            { transform: 'none' },
            { transform: `translate(${s * W * 0.07}px,${-H * 0.14}px) scale(1.7)`, offset: 0.35 },
            { transform: `translate(${s * W * 0.35}px,${-r.top - r.height * 4}px) scale(2.8)` }
          ], { duration: 2400, easing: 'cubic-bezier(.45,0,.7,1)', fill: 'forwards' });
          return f;
        });
      }
      if (cvEl.style) cvEl.style.visibility = 'hidden';
      mainEl?.animate?.([{ transform: 'scale(.92)', filter: 'brightness(1.35) sepia(.3)' }, { transform: 'none', filter: 'none' }], { duration: 2200, easing: 'ease-out' });
      later(doneCover, 2500);
    }, 850);
  }

  on(cvEl, 'click', e => {
    const b = e?.target?.closest?.('.dv') || doves[((e?.clientX || 0) < W / 2 ? 0 : 1)];
    openCover(e, b);
  });
  on(cvEl, 'touchend', e => {
    const b = e?.target?.closest?.('.dv') || doves[0];
    openCover(e, b);
  }, { passive: true });
  on(cvEl, 'keydown', e => {
    if (e && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault?.();
      openCover(e, doves[0]);
    }
  });
  if (cardEl && cardEl !== cvEl) {
    on(cardEl, 'click', e => {
      e?.stopPropagation?.();
      const b = e?.target?.closest?.('.dv') || doves[((e?.clientX || 0) < W / 2 ? 0 : 1)];
      openCover(e, b);
    });
  }

  /* 4. Interactive Save the Date Hourglass & Vortex Reveal */
  const stdRoot = $('#dates-section');
  const stage = $('#std-stage');
  const hg = $('#std-hg');
  const drag = $('#std-drag');
  const art = $('#std-art');
  const glass = $('#std-glass');
  const sandW = $('#std-sand');
  const hand = $('#std-hand');
  const ring = $('#std-ring');
  const lg = $('#std-lglow');
  const plaque = $('#std-plaque');
  const stream = $('#stream');
  const sU = [$('#sU'), $('#sUg')];
  const sL = [$('#sL'), $('#sLg')];

  const whenTs = Number(ds.when);
  const validWhen = Boolean(whenTs && !Number.isNaN(whenTs));
  const p2d = n => String(n).padStart(2, '0');

  const tickStd = () => {
    const s = validWhen ? Math.max(0, Math.floor((whenTs - Date.now()) / 1000)) : 0;
    const dEl = $('#cd-d'), hEl = $('#cd-h'), mEl = $('#cd-m'), sEl = $('#cd-s');
    if (dEl) dEl.textContent = p2d(Math.floor(s / 86400));
    if (hEl) hEl.textContent = p2d(Math.floor((s % 86400) / 3600));
    if (mEl) mEl.textContent = p2d(Math.floor((s % 3600) / 60));
    if (sEl) sEl.textContent = p2d(s % 60);
  };

  if (stdRoot && hg && drag && glass && sandW) {
    const TH = 110;
    const D = RM ? 0.4 : 1;
    const SState = { rot: 0, ty: 0, locked: false };
    let flow = null, doneStd = false, activeStd = false, runningStd = false, lastStd = 0, dashOff = 0;

    const sinp = p => Math.sin(Math.min(p, 1) * Math.PI);
    const renderHg = () => {
      const p = SState.rot, s = sinp(p);
      drag.style.transform = `translate3d(0,${SState.ty}px,0) rotateY(${s * 14}deg) rotateX(${-s * 7}deg)`;
      glass.style.transform = `rotate(${p * 180}deg)`;
      sandW.style.opacity = String(1 - 0.6 * s);
      glass.style.setProperty?.('--so', String(Math.min(s * 1.4, 1)));
      glass.style.setProperty?.('--sy', `${Math.min(p, 1) * 100}%`);
    };
    const sandPath = f => {
      const y = 215 + f * 270, dip = 10 + f * 30, yE = 888 - f * 100, yP = 888 - f * 210;
      const u = `M100 ${y} Q316 ${y + dip} 540 ${y} V525 H100Z`;
      const l = `M100 960 V${yE} Q200 ${yE} 316 ${yP} Q432 ${yE} 540 ${yE} V960Z`;
      sU.forEach(e => e?.setAttribute?.('d', u));
      sL.forEach(e => e?.setAttribute?.('d', l));
      stream?.setAttribute?.('y2', String(yP));
      return yP;
    };
    sandPath(0);
    renderHg();

    const tween = (ms, ease, fn, end) => {
      const startTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const step = now => {
        if (dead) return;
        const k = Math.min((now - startTs) / (ms * D), 1);
        fn(ease(k));
        if (k < 1) raf(step);
        else end && end();
      };
      raf(step);
    };
    const outCubic = k => 1 - Math.pow(1 - k, 3);
    const outBack = k => { const c = 1.25, x = k - 1; return 1 + (c + 1) * x * x * x + c * x * x; };

    let y0 = 0, dy = 0, dragging = false;
    on(hg, 'pointerdown', e => {
      if (SState.locked) return;
      dragging = true;
      y0 = e?.clientY || 0;
      dy = 0;
      hg.setPointerCapture?.(e.pointerId);
      hand?.classList?.add('off');
    });
    on(hg, 'pointermove', e => {
      if (!dragging) return;
      dy = Math.max(0, (e?.clientY || 0) - y0);
      SState.rot = Math.min(dy / TH, 1);
      SState.ty = dy <= TH ? dy * 0.55 : TH * 0.55 + Math.min(dy - TH, 60) * 0.15;
      renderHg();
    });
    const back = () => {
      const r0 = SState.rot, t0Val = SState.ty;
      tween(450, outCubic, k => { SState.rot = r0 * (1 - k); SState.ty = t0Val * (1 - k); renderHg(); });
    };
    const finishHg = () => {
      if (SState.locked) return;
      SState.locked = true;
      hg.classList?.add('locked');
      hand?.classList?.add('off');
      const r0 = SState.rot, t0Val = SState.ty;
      tween(950, outBack, k => {
        SState.rot = r0 + (1 - r0) * k;
        SState.ty = t0Val * (1 - k);
        renderHg();
      }, () => {
        SState.rot = 1;
        SState.ty = 0;
        renderHg();
        stdRoot.classList?.add('flowing');
        flow = { t0: null };
      });
    };
    on(hg, 'pointerup', () => {
      if (!dragging) return;
      dragging = false;
      if (dy >= TH || dy < 8) finishHg();
      else back();
    });
    on(hg, 'pointercancel', () => {
      if (!dragging) return;
      dragging = false;
      back();
    });
    on(hg, 'click', () => { if (!dragging) finishHg(); });
    on(hg, 'keydown', e => {
      if (!SState.locked && e && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault?.();
        finishHg();
      }
    });

    const stdCv = $('#std-fx');
    const stdCtx = stdCv && typeof stdCv.getContext === 'function' ? stdCv.getContext('2d') : null;
    let CW = 0, CH = 0, motes = [];
    const grains = [], vort = [], burst = [];
    let vc = {};
    const COLS = ['#f3dd9c', '#e1bf68', '#cfa54d'];

    const sizeStd = () => {
      if (!stdCv || !stdCtx || !stage) return;
      const r = stage.getBoundingClientRect?.() || { width: 390, height: 700 };
      const dpr = Math.min(win?.devicePixelRatio || 1, 2);
      CW = r.width || 390;
      CH = r.height || 700;
      stdCv.width = CW * dpr;
      stdCv.height = CH * dpr;
      stdCtx.setTransform?.(dpr, 0, 0, dpr, 0, 0);
      const n = CW < 500 ? 16 : 26;
      motes = [];
      for (let i = 0; i < n; i++) {
        motes.push({ x: Math.random() * CW, y: Math.random() * CH, r: 0.8 + Math.random() * 1.4, vy: -(0.1 + Math.random() * 0.22), ph: Math.random() * 6.28 });
      }
    };
    if (stdCtx) {
      sizeStd();
      on(win, 'resize', sizeStd, { passive: true });
    }

    const geo = () => {
      const r = art?.getBoundingClientRect?.() || { left: 100, top: 180, height: 340 };
      const s = stage?.getBoundingClientRect?.() || { left: 0, top: 0 };
      const sc = (r.height || 340) / 1011;
      return { sc, cx: (r.left - s.left) + 316 * sc, y: v => (r.top - s.top) + v * sc };
    };

    const startVortex = () => {
      const g = geo();
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const Rd = Math.min((CW || 390) * 0.36, 150);
      vc = { x: g.cx, y: g.y(505), fade: 0 };
      for (let i = 0; i < 64; i++) {
        vort.push({ sx: g.cx + (Math.random() - 0.5) * 220 * g.sc, sy: g.y(700 + Math.random() * 180), th: Math.random() * 6.283, Rt: Rd * (0.92 + Math.random() * 0.16), t0: now + Math.random() * 350, dur: 1000 * D, r: 1 + Math.random() * 1.2, w: 0.0022 + Math.random() * 0.0012 });
      }
      if (ring?.style) {
        Object.assign(ring.style, { left: `${vc.x}px`, top: `${vc.y}px`, width: `${2 * Rd}px`, height: `${0.64 * Rd}px` });
      }
      later(() => ring?.classList?.add('on'), 600 * D);
    };

    const emerge = () => {
      doneStd = true;
      ring?.classList?.add('out');
      vc.fade = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 300;
      stdRoot.classList?.add('revealed');
      plaque?.classList?.add('em');
      plaque?.removeAttribute?.('aria-hidden');
      hg.removeAttribute?.('role');
      hg.tabIndex = -1;
      hg.removeAttribute?.('aria-label');
      tickStd();
      intervals.push(setInterval(tickStd, 1000));
    };

    const finale = () => {
      stdRoot.classList?.add('sweep');
      const r = plaque?.getBoundingClientRect?.() || { left: 40, top: 200, width: 300, height: 180 };
      const s = stage?.getBoundingClientRect?.() || { left: 0, top: 0 };
      const cx = r.left - s.left + r.width / 2;
      const cy = r.top - s.top + r.height / 2;
      for (let i = 0; i < 36; i++) {
        const a = Math.random() * 6.283, sp = 0.8 + Math.random() * 1.8;
        burst.push({ x: cx + Math.cos(a) * r.width * 0.5, y: cy + Math.sin(a) * r.height * 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1.6 + Math.random(), r: 0.8 + Math.random() * 1.1 });
      }
    };

    const beginReveal = () => {
      lg?.classList?.add('on');
      later(startVortex, 500 * D);
      later(() => lg?.classList?.remove('on'), 900 * D);
      later(emerge, 2000 * D);
      later(() => stdRoot.classList?.add('txt'), 3100 * D);
      later(finale, 5300 * D);
      later(() => stdRoot.classList?.add('cd', 'end'), 6300 * D);
    };

    const stdFrame = t => {
      if (dead || !activeStd || !stdCtx || doc?.hidden) { runningStd = false; return; }
      const dt = Math.min((t - lastStd) / 16.7 || 1, 3);
      lastStd = t;
      stdCtx.clearRect(0, 0, CW, CH);
      for (const m of motes) {
        m.y += m.vy * dt;
        m.x += Math.sin(t / 1800 + m.ph) * 0.12 * dt;
        if (m.y < -6) { m.y = CH + 6; m.x = Math.random() * CW; }
        dot(stdCtx, m.x, m.y, m.r, (0.3 + 0.3 * Math.sin(t / 900 + m.ph)) * (doneStd ? 0.6 : 1), '#d9b45e');
      }
      if (flow) {
        if (flow.t0 == null) flow.t0 = t;
        const tt = Math.min((t - flow.t0) / (3200 * (RM ? 0.5 : 1)), 1);
        const f = 1 - Math.pow(1 - tt, 1.7);
        const yP = sandPath(f);
        const g = geo();
        stream?.setAttribute?.('opacity', String(Math.min(1, (1 - tt) * 8)));
        dashOff -= 2 * dt;
        if (stream?.style) stream.style.strokeDashoffset = String(dashOff);
        flow.acc = (flow.acc || 0) + dt * (3 * (1 - tt) + 0.4);
        for (let i = 0; flow.acc >= 1 && grains.length < 90; i++, flow.acc--) {
          grains.push({ x: g.cx + (Math.random() - 0.5) * 6 * g.sc, y: g.y(510), vx: (Math.random() - 0.5) * 0.15, vy: 1 + Math.random() * 1.5, r: 0.7 + Math.random() * 0.9, stop: g.y(yP) + Math.random() * 4 * g.sc, c: COLS[i % 3] });
        }
        if (tt >= 1) { flow = null; beginReveal(); }
      }
      for (let i = grains.length - 1; i >= 0; i--) {
        const p = grains[i];
        p.vy += 0.22 * dt;
        p.y += p.vy * dt;
        p.x += p.vx * dt;
        if (p.y >= p.stop) { grains.splice(i, 1); continue; }
        stdCtx.globalAlpha = 0.95;
        stdCtx.fillStyle = p.c;
        stdCtx.beginPath();
        stdCtx.arc(p.x, p.y, p.r, 0, 6.283);
        stdCtx.fill();
      }
      for (let i = vort.length - 1; i >= 0; i--) {
        const p = vort[i];
        const k = Math.min(Math.max((t - p.t0) / p.dur, 0), 1);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const th = p.th + e * 5 + (k >= 1 ? (t - p.t0 - p.dur) * p.w : 0);
        const tx = vc.x + p.Rt * Math.cos(th), ty = vc.y + p.Rt * 0.32 * Math.sin(th), sw = Math.sin(e * 3.1416) * 12;
        const fa = vc.fade ? 1 - Math.min(Math.max((t - vc.fade) / 900, 0), 1) : 1;
        if (fa <= 0) { vort.splice(i, 1); continue; }
        dot(stdCtx, p.sx + (tx - p.sx) * e + Math.cos(th * 2) * sw, p.sy + (ty - p.sy) * e + Math.sin(th * 2) * sw, p.r, fa, '#f3dd9c');
      }
      for (let i = burst.length - 1; i >= 0; i--) {
        const p = burst[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.l -= dt / 75;
        if (p.l <= 0) { burst.splice(i, 1); continue; }
        dot(stdCtx, p.x, p.y, p.r, Math.min(p.l, 1) * 0.9, '#ecd085');
      }
      stdCtx.globalAlpha = 1;
      raf(stdFrame);
    };

    const startStd = () => {
      if (activeStd && !runningStd && stdCtx && !dead && !doc?.hidden) {
        runningStd = true;
        lastStd = typeof performance !== 'undefined' ? performance.now() : Date.now();
        raf(stdFrame);
      }
    };
    if (typeof IntersectionObserver !== 'undefined' && stage) {
      const io = new IntersectionObserver(es => {
        activeStd = Boolean(es[0]?.isIntersecting);
        startStd();
      });
      io.observe(stage);
      undo.push(() => io.disconnect());
    } else if (stage) {
      activeStd = true;
      startStd();
    }
    on(doc, 'visibilitychange', () => {
      if (!doc?.hidden) startStd();
    });
  }

  /* 5. Add to Calendar (.ics download) */
  const calBtn = $('#std-cal');
  on(calBtn, 'click', () => {
    if (!validWhen || typeof Blob === 'undefined' || !doc?.createElement) return;
    const f = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const escIcs = s => String(s).replace(/([,;\\])/g, '\\$1');
    const startDt = new Date(whenTs);
    const endDt = new Date(whenTs + 3 * 36e5);
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Prime eCard//Wedding//EN', 'BEGIN:VEVENT',
      `UID:${f(startDt)}@primeecard`, `DTSTAMP:${f(new Date())}`,
      `DTSTART:${f(startDt)}`, `DTEND:${f(endDt)}`,
      `SUMMARY:${escIcs(`${firstLabel} & ${secondLabel} · ${ds.ceremony || 'Wedding Ceremony'}`)}`,
      ds.venue ? `LOCATION:${escIcs(ds.venue)}` : '',
      'END:VEVENT', 'END:VCALENDAR'
    ].filter(Boolean).join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = doc.createElement('a');
    a.href = url;
    a.download = 'wedding.ics';
    doc.body?.appendChild?.(a);
    a.click?.();
    a.remove?.();
    later(() => URL.revokeObjectURL?.(url), 4000);
  });

  /* 6. Inline RSVP Trigger (delegated fallback in addition to index.html) */
  const rsvpBtn = $('#open-rsvp-modal-btn');
  on(rsvpBtn, 'click', e => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (win && typeof win.__openRoyalRsvpModal === 'function') {
      win.__openRoyalRsvpModal();
    } else {
      doc?.getElementById?.('royalDockRsvp')?.click?.();
    }
  });

  const cleanup = () => {
    dead = true;
    rafIds.forEach(id => { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); });
    timers.forEach(clearTimeout);
    intervals.forEach(clearInterval);
    undo.forEach(fn => { try { fn(); } catch {} });
    flyers.forEach(f => f.remove?.());
    host.classList?.remove('t9-js', 't9-locked');
    delete host._t9Cleanup;
  };
  host._t9Cleanup = cleanup;
  return cleanup;
}
