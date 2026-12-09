/* ==========================================================================
   PARI & PARAM — Crimson Velvet & Illuminated Royal Book Suite (Template 10)
   Interactive Architectural Book Edition:
   - Act I: Front Entry Overlay (.t10-gate / #book):
     - Starts immediately visible at opacity: 1 (zero blocking preloader) with
       high-priority cover book artwork (`./assets/template-10-book.webp`), golden
       medallion crest, couple calligraphy, family/person invite note & pulsing CTA.
     - Click/tap/Enter/Space anywhere on cover flips the 3D hardcover (`-158deg`),
       zooms smoothly into the inner card, showers rose petals, syncs music &
       global royal dock (`invitation-unveiled`), and unlocks scroll.
   - Act II..VII: Illustrated Heritage Suite:
     - Section 1 (`#couple`): Scalloped arch frame, couple portrait shields (or
       monograms), optional parents/addresses (no fake defaults), closing quote.
     - Section 2 (`#muhurat`): Interactive Tassel-Pull Scroll unveiling the sacred
       date, live countdown timer, & .ics Calendar download button.
     - Section 3 (`#events`): 3D perspective swipeable Festivities carousel with lazy
       procedural ceremony artwork painters (`ART.event`) + custom event photos.
     - Section 4 (`#story`): 3D perspective Story photographs / sacred arch gallery.
     - Section 5 (`#reception`): Deep crimson velvet showcase frame with sparkles.
     - Section 6 (`#location`): Illustrated palace route map, Google Maps directions,
       Copy Address button, & unified RSVP launcher (`#open-rsvp-modal-btn`).
     - Section 7 (`#closing`): Floating petals, glowing halo & family sign-off.
   Contract:
     export default function render({ guest, wedding, events }) -> html string
     export function mount(root, { guest, wedding, events }) -> cleanup()
   ========================================================================== */

/* ---------- Sanitization & Formatting Helpers ---------- */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const clean = v => String(v ?? '').trim();
const safeUrl = u => (/^https?:\/\//i.test(clean(u)) ? esc(clean(u)) : '');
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
const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap';

/** Parse date strings (YYYY-MM-DD, DD-Mon-YYYY, DD/MM/YYYY) into calendar components. */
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

/** Format time string into 12-hour uppercase display format. */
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

/* ---------- Event Theme Mapping & Icons ---------- */
const EVENT_PROFILES = [
  { re: /mata|ganesh|puja|pujan/i, art: 'mata', dress: 'Traditional · Beige', colors: ['#d9c29a', '#efe0c2'], tone: '#7d5a2c' },
  { re: /haldi|ubtan|pithi|holud/i, art: 'haldi', dress: 'Sunny Yellow', colors: ['#f6c518'], tone: '#8f5d00' },
  { re: /mehendi|mehndi|henna/i, art: 'mehendi', dress: 'Emerald Green', colors: ['#3f7d3a'], tone: '#23552a' },
  { re: /sangeet|cocktail|music|garba|dandiya/i, art: 'sangeet', dress: 'Purple & Pink', colors: ['#6d2a8c', '#e4559c'], tone: '#6a2379' },
  { re: /phere|pheras|nikah|wedding|vivah|shaadi|biye|bibaho|baraat|barat/i, art: 'pheras', dress: 'Red & Gold', colors: ['#a8132f', '#d6b36a'], tone: '#8e0f27' },
  { re: /reception|walima|dinner|boubhat|aashirbaad|blessing/i, art: 'reception', dress: 'Royal Formal', colors: ['#6e1f2f', '#d6b36a'], tone: '#6e1f2f' }
];
const profileOf = name => EVENT_PROFILES.find(p => p.re.test(clean(name))) || EVENT_PROFILES[4];

const ICONS = {
  mata: '<path d="M12 3c3 4 4 6 4 8a4 4 0 01-8 0c0-2 1-4 4-8zM4 17q8 7 16 0z"/>',
  haldi: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
  mehendi: '<path d="M5 20C4 10 10 4 20 4c0 10-6 16-15 16zM5 20L15 9"/>',
  sangeet: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  pheras: '<path d="M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-5 3-6c0 3 1 4 2 4c2-3-1-6 2-11z"/>',
  reception: '<path d="M7 3h10l-1 6a4 4 0 01-8 0zM12 13v7M8 21h8"/>'
};

/* ---------- Tiny Inline Textures (<1KB total to avoid HTTP roundtrips) ---------- */
const PAPER_DATA_URI = 'data:image/webp;base64,UklGRuIAAABXRUJQVlA4INYAAACQDQCdASrwALQAPu12t1appyUjoCgBMB2JaW7gkg2CAAnsBHe+C1CC7SoKCoFku16W3NyCs2Hl44EA99snIfbf7eZnxZnlM3k64k5xFP1e+3NMvpotVhSXfbJziIuTkPfbKBl4uTkPfbJyq8IO4xAsnoetBIAA/u8+P/VVPX01+U25eIpT2mGhqxON0pMkIVCtNiJSsO5cqdkRyNx3FPjAYXoB8XmojmSR6zZkjlSiSo19KHKQJjkXo4sdo4xAVdtod9S4gVr3w10x45l7Jj5C9Hz0AAAA';
const PETAL_DATA_URI = 'data:image/webp;base64,UklGRroCAABXRUJQVlA4WAoAAAAQAAAALwAAFwAAQUxQSNAAAAARb6CgbRsWF8HbjYiA72rm+ofTgCPbtmlrPb9Q0cvet23b7INt+2c3/7Z/A+zMOPnH3b255+zbhIj+TwDkIS3tGRbwPaOfOontLAvHc0bG3VbGCclnrUpLpJqnkvyvJGwKz6SeL7E06wxhgycCSPO+Ejcfy0+25scxYosWneLO6ZtHOlHfM5ncd2RWw+C3OVPO5M9PM3Yt8Ky3mBEAkBL6w9u1AIDnmOeGYck/Zw7SS4ZwyJJv1GKgGFzVZaIayp6RL6PHaDA9qWOapk1U+iEFVlA4IMQBAADwCQCdASowABgAPrVInUmnJCKhKq344BaJbACdMxx/uPL/S+TgAbcTnpPPg30neUCIa3e3kACCT+KD5LFCnmwJxedSuIq7b7tpU811R+yf+CIJX5ENakrAANb7zJsxIYx46BJT0N6737OpnpHUCz1NYR3aW6r+6h2LbdOkulSmzwRrLhvtiN/2jhL7tL5Ku9zdNic1+uJaU3ysptcqk1+J02pdI2lEofVHOWu+2bzWStgyS1W75xb1bm6dtkfEVSXCJYaK4DRQYpzkEvY8AF2iRTsmBtwULtbOkNt57zv/mNg7xRNc4of05Ie/0fbeBLUblJW5dUsP+8YV4lpztTZWFNzhCdVk2zLcpN1Ei7wBUd5rmmECWL8RwJw6kj8pAIelg8Qf94UsvzDGjvWc/t/WdWQ7vInGAxzM8gNl8Dx4G3mhJJhVGWN1gvP3N5WWeCKiqBju6n/eAFC6ygie3zFQIS5g5mTMEHS49D1W8+uoDa3YrBVKHrAasx/BqPTzy1eAmcHmSc8Hzjvz56oFcrdddpJv3/oMt8rEKbOsRErjGKQ4obJgA8E764fKnrV5iCzu/pSZi2dn/0vPih1Dkr9TfAMAAA==';

/* ---------- Scoped CSS ---------- */
const STYLE = `
.t10,.t10 *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
.t10{
  --book:url('./assets/template-10-book.webp');
  --bookbg:url('./assets/template-10-bookbg.webp');
  --curtain:url('./assets/template-10-curtain.webp');
  --flora:url('./assets/template-10-flora.webp');
  --lantern:url('./assets/template-10-lantern.webp');
  --palace:url('./assets/template-10-palace.webp');
  --floor:url('./assets/template-10-floor.webp');
  --paper:url('${PAPER_DATA_URI}');
  --petal0:url('${PETAL_DATA_URI}');
  --flora-ratio:250/387;
  --wine:#6e1f2f;--deep:#4a101d;--gold:#d6b36a;--antique:#b08a45;--ivory:#fff8ed;
  --blush:#f6e4df;--cream:#f5ead8;--champ:#fbe6c4;--ink:#4a1a22;--w:min(100vw,430px);
  --head:'Playfair Display',Georgia,serif;
  --body:'Montserrat','Segoe UI',system-ui,sans-serif;
  --serif:'Cormorant Garamond',Georgia,serif;
  --goldtext:linear-gradient(100deg,#9c7330,#f7e3a1 35%,#c79b46 55%,#fff0bd 75%,#a67c36);
  position:relative;width:100%;min-height:100vh;min-height:100dvh;font-family:var(--body);color:var(--ink);background:#2a0811;
  overflow-x:hidden;-webkit-text-size-adjust:100%;text-size-adjust:100%;-webkit-font-smoothing:antialiased
}
.t10.t10-locked{height:100vh!important;height:100svh!important;height:100dvh!important;max-height:100vh!important;overflow:hidden!important}
.t10 button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.t10 button:focus-visible,.t10 [tabindex]:focus-visible{outline:2px solid #fff;outline-offset:3px;box-shadow:0 0 0 5px var(--wine)}
.t10 .app{width:var(--w);margin:0 auto;position:relative;overflow:hidden;background:var(--champ);box-shadow:0 0 70px #0009}
.t10 .sec{position:relative;overflow:hidden;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.t10 .paper{background:var(--champ) var(--paper) center/400px 300px}
.t10.t10-js .sec:not(.live) *{animation-play-state:paused!important}
.t10 .gold{background:var(--goldtext);-webkit-background-clip:text;background-clip:text;color:transparent}
.t10 .h2{font:600 clamp(26px,8vw,34px)/1.15 var(--head);color:var(--wine);padding:0 14px}
.t10 .sub{font:italic 600 clamp(17px,5vw,20px) var(--serif);color:#8a6326;margin-top:4px}
.t10 .divider{width:170px;height:16px;margin:8px auto;flex:none;color:var(--antique);display:block}
.t10 .curtain{position:absolute;top:0;left:0;width:100%;aspect-ratio:1024/300;background:var(--curtain) top/100% 100% no-repeat;pointer-events:none;z-index:3}
.t10 .flora{position:absolute;aspect-ratio:var(--flora-ratio);background:var(--flora) center/100% 100% no-repeat;pointer-events:none;z-index:4;filter:drop-shadow(0 6px 7px rgba(80,30,0,.28))}
.t10 .flora.br{right:-3px;bottom:0}
.t10 .flora.tl{left:-3px;top:0;transform:rotate(180deg)}
.t10 .palace{position:absolute;top:30%;width:27%;aspect-ratio:276/915;background:var(--palace) center/100% 100% no-repeat;opacity:.75;pointer-events:none}
.t10 .palace.l{left:0}
.t10 .palace.r{right:0;transform:scaleX(-1)}
.t10 .floor{position:absolute;left:0;bottom:0;width:100%;aspect-ratio:1040/248;background:var(--floor) center/100% 100% no-repeat;pointer-events:none}
.t10 .btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:0 26px;border-radius:40px;font:600 12px var(--body);letter-spacing:.16em;color:#ffeab4;text-decoration:none;background:linear-gradient(180deg,#85273a,#4a101d);border:1.5px solid var(--gold);box-shadow:inset 0 0 0 3px #5c1626,inset 0 0 0 4px #d6b36a8c,0 8px 18px #4a101d59;transition:transform .15s}
.t10 .btn:active{transform:scale(.96)}
.t10 .btn svg{width:17px;height:17px;flex:none}
.t10 .btn.light{background:var(--ivory);color:var(--wine);box-shadow:0 6px 14px #4a101d1f}
.t10 .reveal{opacity:0;transform:translateY(18px);transition:opacity .9s ease,transform .9s ease}
.t10 .sec.seen .reveal,.t10:not(.t10-js) .reveal{opacity:1;transform:none}

/* Front Book Cover Gate (.t10-gate) */
.t10-gate{cursor:pointer;position:fixed;z-index:900;top:0;left:50%;width:var(--w);height:100vh;height:100svh;height:100dvh;transform:translate(-50%);overflow:hidden;background:#d9b787 var(--bookbg) center/cover;opacity:1;transition:opacity .9s ease;touch-action:manipulation}
.t10 #bookCurtain{z-index:2;transition:opacity .8s}
.t10 .open #bookCurtain{opacity:0}
@media (max-aspect-ratio:1/1){@media (min-height:700px){.t10 #bookCurtain{display:block}}}
@media (max-height:699px){.t10 #bookCurtain{display:none}}
.t10-gate.gone{opacity:0;pointer-events:none}
.t10 #stage{position:absolute;left:50%;top:50%;width:min(100%,66.6vh);width:min(100%,66.6svh);aspect-ratio:2/3;transform:translate(-50%,-50%);perspective:1500px;transform-origin:53% 48%;transition:transform 1.5s cubic-bezier(.6,0,.25,1) 1s}
.t10 #plate{position:absolute;inset:0;overflow:hidden;background:var(--book) center/100% 100%;-webkit-mask-image:linear-gradient(transparent,#000 7%,#000 93%,transparent);mask-image:linear-gradient(transparent,#000 7%,#000 93%,transparent)}
.t10 .t10-plate-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.t10 #inner,.t10 #cover{position:absolute;left:16.95%;top:13.46%;width:72.1%;height:69.27%}
.t10 #inner{background:var(--champ) var(--paper) center/300px;border-radius:2px 4px 4px 2px;opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;box-shadow:inset 18px 0 24px -14px #50230073;padding:0 8%}
.t10 #inner:before{content:"";position:absolute;inset:4.5%;border:1.5px solid var(--antique);outline:1px solid var(--gold);outline-offset:3px;pointer-events:none}
.t10 #inner .ganesh{width:28%}
.t10 #inner b{font:600 clamp(20px,7.5vw,32px)/1.15 var(--head);color:var(--wine);margin-top:8px;max-width:100%;white-space:nowrap}
.t10 #inner span{font:italic 600 clamp(12.5px,4vw,16.5px)/1.3 var(--serif);padding:0 10%;color:#8a6326;margin-top:4px}
.t10 #inner .t10-cover-guest{margin-top:10px;padding:4px 12px;border-top:1px solid rgba(176,138,69,.45);font:600 clamp(10px,2.9vw,12px)/1.35 var(--body);color:var(--ink)}
.t10 #cover{transform-style:preserve-3d;transform-origin:left center;transition:transform 2s cubic-bezier(.55,.05,.25,1);cursor:pointer;z-index:2}
.t10 .face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:2px 5px 5px 2px;overflow:hidden}
.t10 .front{background:var(--book) 60.75% 43.8%/138.7% 144.4%;box-shadow:6px 10px 22px #3c0a0059;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 8%}
.t10 .front:after{content:"";position:absolute;inset:-20% -60%;background:linear-gradient(105deg,transparent 42%,rgba(255,230,170,.17) 50%,transparent 58%);animation:t10-sheen 5.5s ease-in-out infinite}
@keyframes t10-sheen{0%,20%{transform:translate(-45%)}80%,to{transform:translate(45%)}}
.t10 .back{transform:rotateY(180deg);background:linear-gradient(90deg,#3a0914,#681a2a);box-shadow:inset 0 0 0 7px #4a101d,inset 0 0 0 9px var(--antique),inset 0 0 40px #00000080}
.t10 .medal{width:46%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;border:2px solid #d8b366;box-shadow:0 0 0 4px #4a0610e6,0 0 0 5px #b8903f,0 7px 16px #00000073,inset 0 0 22px #00000073;background:radial-gradient(circle at 40% 30%,#8a1c2c,#4d0712);flex:none}
.t10 .medal .ganesh{width:72%;filter:drop-shadow(0 2px 1px rgba(0,0,0,.6))}
.t10 .front .t1{font:600 clamp(9.5px,2.8vw,12px) var(--body);letter-spacing:.28em;margin-top:8%;text-transform:uppercase}
.t10 .front .t2{font:600 clamp(21px,7.2vw,30px)/1.25 var(--head);margin-top:2%;white-space:nowrap;max-width:100%}
.t10 .front .t3-guest{margin-top:6%;padding:4px 12px;border:1px solid rgba(214,179,106,.42);border-radius:20px;background:rgba(42,8,17,.45);font:500 clamp(9.5px,2.6vw,11px)/1.3 var(--body);color:#ffefc9;max-width:92%}
.t10 .open #inner,.t10-open #inner{opacity:1}
.t10 .open #cover,.t10-open #cover{transform:rotateY(-158deg)}
.t10 .open #stage,.t10-open #stage{transform:translate(-50%,-50%) scale(1.75)}
.t10 .open #tap,.t10-open #tap{opacity:0}
.t10 #tap{position:absolute;z-index:3;left:50%;bottom:max(3.5%,env(safe-area-inset-bottom));transform:translate(-50%);white-space:nowrap;animation:t10-breathe 2.4s ease-in-out infinite;transition:opacity .3s}
@keyframes t10-breathe{50%{transform:translate(-50%) scale(1.045)}}

/* Couple Arch Section */
.t10 #couple{height:100vh;height:100svh;min-height:530px;justify-content:flex-start;--s:min(1vh,2.16vw);--s:min(1svh,2.16vw)}
@media (min-width:430px){.t10 #couple{--s:min(1vh,9.3px);--s:min(1svh,9.3px)}}
.t10 .archframe{position:absolute;left:3.5%;right:3.5%;top:calc(var(--w)*.075);bottom:10px;pointer-events:none;display:flex;flex-direction:column}
.t10 .archframe svg{display:block;width:100%;aspect-ratio:400/96;flex:none;overflow:visible}
.t10 .archframe div{flex:1;margin-top:-1px;border:solid var(--antique);border-width:0 2px 2px;position:relative}
.t10 .archframe div:after{content:"";position:absolute;inset:0 4px 4px;border:solid var(--gold);border-width:0 1px 1px}
.t10 .cbody{position:relative;z-index:5;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:calc(var(--w)*.2) 7.5% max(14px,env(safe-area-inset-bottom))}
.t10 .cbody h1{font:600 clamp(17px,6vw,26px)/1.2 var(--head);color:var(--wine);white-space:nowrap}
.t10 .cbody .with{font:italic 600 clamp(14px,2.4svh,19px) var(--serif);color:#855f22}
.t10 .cbody .journey{font:500 clamp(8px,2.35vw,10px) var(--body);letter-spacing:.14em;text-transform:uppercase;margin-top:3px;color:#70464a}
.t10 .duo{display:grid;grid-template-columns:1fr 1fr;column-gap:7%;width:100%;position:relative;text-align:center}
.t10 .person{display:flex;flex-direction:column;align-items:center;min-width:0}
.t10 .role{font:600 10px var(--body);letter-spacing:.32em;color:#855f22;margin-bottom:11px;text-indent:.32em}
.t10 .frame{position:relative;width:min(100%,calc(var(--s)*25));height:calc(var(--s)*33);padding:4px;border:1.5px solid var(--antique);border-radius:50% 50% 8px 8px/32% 32% 8px 8px;background:linear-gradient(135deg,#fff3c9,#c79b4a 45%,#fff0bd 70%,#a77b32);box-shadow:0 10px 20px #6e3c0a40}
.t10 .frame>.shot{width:100%;height:100%;border-radius:inherit;overflow:hidden;background:radial-gradient(circle at 50% 35%,#fffaf0,#f2dcb8);border:1px solid #8d6728;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.t10 .shot img{width:100%;height:100%;object-fit:cover;display:block}
.t10 .shot em{font:italic 600 calc(var(--s)*7.5) var(--head);color:var(--antique);line-height:1}
.t10 .shot small{font:500 9px var(--body);letter-spacing:.14em;text-transform:uppercase;color:#80603a}
.t10 .crest{position:absolute;left:50%;top:-11px;width:42px;height:16px;transform:translate(-50%);color:var(--antique)}
.t10 .name{font:600 clamp(22px,calc(var(--s)*4.3),36px)/1.15 var(--head);color:var(--wine);margin-top:calc(var(--s)*1.2);max-width:100%;white-space:nowrap}
.t10 .rel{font:italic 600 clamp(13px,calc(var(--s)*2),16px) var(--serif);color:#855f22}
.t10 .parents{font:500 clamp(11px,calc(var(--s)*1.55),13px)/1.45 var(--body);overflow-wrap:anywhere}
.t10 .addr{font:400 clamp(9.5px,calc(var(--s)*1.3),11px)/1.45 var(--body);color:#74504f;margin-top:3px;overflow-wrap:anywhere}
.t10 .amp{position:absolute;left:50%;transform:translate(-50%);top:calc(var(--s)*34.5 + 21px);font:italic 500 clamp(24px,calc(var(--s)*4.5),36px) var(--head)}
.t10 .closeline{font:italic 600 clamp(15px,calc(var(--s)*2.45),21px)/1.3 var(--serif);color:var(--wine);max-width:80%}
.t10 .arrow{width:44px;height:30px;color:var(--antique);display:grid;place-items:center;flex:none}
.t10 .arrow svg{width:22px;height:22px;animation:t10-nudge 1.8s ease-in-out infinite}
@keyframes t10-nudge{50%{transform:translateY(6px)}}
.t10 #couple .flora.tl{width:21%;top:calc(var(--w)*.02)}
.t10 #couple .flora.br{width:17%}
@media (max-height:620px){.t10 #couple .role{margin-bottom:9px}.t10 .cbody .journey{display:none}.t10 .arrow{height:20px}}

/* Muhurat Tassel Scroll */
.t10 #muhurat{justify-content:flex-start;padding:calc(var(--w)*.25) 0 34px}
.t10 #muhurat .lantern{position:absolute;top:0;width:7%;z-index:4;transform-origin:top;animation:t10-sway 6s ease-in-out infinite}
.t10 .lantern:before{content:"";display:block;height:calc(var(--w)*.02);width:2px;margin:0 auto;background:repeating-linear-gradient(#f5dc98 0 5px,#9c7330 5px 8px)}
.t10 .lantern:after{content:"";display:block;aspect-ratio:85/248;background:var(--lantern) center/100% 100%;margin-top:-2px}
.t10 .lantern.l{left:2.5%}.t10 .lantern.r{right:2.5%;animation-delay:-3s}
@keyframes t10-sway{0%,to{transform:rotate(-1.8deg)}50%{transform:rotate(1.8deg)}}
.t10 .scroll{--p:0;--h:400px;--rod:calc(var(--w)*.86*.125);position:relative;z-index:5;width:86%;height:calc(var(--h) + var(--rod)*1.45 + 142px);flex:none;margin-top:10px}
.t10 .rod{position:absolute;left:0;width:100%;aspect-ratio:8/1;background:var(--rod-img,linear-gradient(90deg,#9c7330,#ffe9a6,#9c7330)) center/100% 100% no-repeat;z-index:3}
.t10 .rod.top{top:0}
.t10 .finial{position:absolute;left:50%;transform:translate(-50%);top:-24px;width:46%;height:30px;color:var(--antique);z-index:2}
.t10 .parch{position:absolute;left:8.5%;right:8.5%;top:calc(var(--rod)*.5);height:var(--h);background:var(--champ) var(--paper) center/330px;clip-path:inset(0 0 calc((1 - var(--p))*100%) 0);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px 16px;border-inline:1px solid var(--antique);box-shadow:inset 14px 0 20px -14px #78460a8c,inset -14px 0 20px -14px #78460a8c}
.t10:not(.t10-js) .parch{clip-path:none}
.t10 .parch:before{content:"";position:absolute;inset:calc(var(--rod)*.5 + 4px) 9px;border:1px solid rgba(176,138,69,.65);pointer-events:none}
.t10 .parch .medal{width:72px;flex:none;background:radial-gradient(circle at 40% 30%,#fff6da,#e9c987);box-shadow:0 0 0 4px #fbe9c6,0 0 0 5px var(--antique),0 5px 12px #78460a4d}
.t10 .parch .medal .ganesh{width:76%;filter:drop-shadow(0 1px 0 rgba(255,255,255,.7))}
.t10 .parch h2{font:600 clamp(12px,3.5vw,15px)/1.5 var(--body);letter-spacing:.16em;text-transform:uppercase;color:var(--wine);margin-top:10px}
.t10 .parch .sacred{font:italic 600 18px var(--serif);color:#855f22}
.t10 .bigday{font:700 66px/1 var(--head);color:var(--deep);font-variant-numeric:lining-nums}
.t10 .monthyear{font:600 clamp(21px,6.4vw,27px) var(--head);color:var(--deep);font-variant-numeric:lining-nums}
.t10 .fulldate{font:600 18px/1.45 var(--serif);color:var(--wine);font-variant-numeric:lining-nums}
.t10 .parch .divider{margin:6px auto}
.t10 .roll{position:absolute;left:0;right:0;top:0;transform:translateY(calc(var(--p)*(var(--h) - var(--rod)*.05)));z-index:3;will-change:transform}
.t10 .roll .rod{top:calc(var(--rod)*.62);filter:drop-shadow(0 6px 8px rgba(90,45,0,.3))}
.t10 #tassel{position:absolute;left:50%;top:calc(var(--rod)*1.45);width:64px;height:132px;margin-left:-32px;touch-action:none;cursor:grab;z-index:2;user-select:none;-webkit-user-select:none}
.t10 #tassel i{display:block;width:100%;height:100%;background:var(--tassel,radial-gradient(circle at 50% 25%,#ffe89e,#9c7330 40%,#7a1c2c 70%)) top center/auto 100% no-repeat;transform-origin:top;animation:t10-sway 4s ease-in-out infinite;filter:drop-shadow(0 5px 5px rgba(60,10,0,.3))}
.t10 #finger{position:absolute;left:58%;top:calc(var(--rod)*1.45 + 66px);width:46px;pointer-events:none;animation:t10-pull 1.8s ease-in-out infinite;transition:opacity .3s}
@keyframes t10-pull{0%{transform:translateY(-14px);opacity:0}25%{opacity:1}75%{transform:translateY(34px);opacity:1}to{transform:translateY(40px);opacity:0}}
.t10 .pullhint{position:absolute;left:0;right:0;top:calc(var(--rod) + 200px);font:italic 600 20px var(--serif);color:var(--wine);transition:opacity .4s}
.t10 .scroll .flora{opacity:0;transition:opacity .9s ease,scale .9s ease;scale:.85}
.t10 .scroll .flora.tl{width:30%;left:-8.2%;top:-6px}
.t10 .scroll .flora.br{width:30%;right:-8.2%;bottom:auto;top:calc(var(--h) - var(--w)*.35)}
.t10 .revealed .scroll .flora{opacity:1;scale:1}
.t10 .revealed #finger,.t10 .revealed .pullhint,.t10 .dragging #finger,.t10 .dragging .pullhint{opacity:0;animation:none}
.t10 .after{position:relative;z-index:5;opacity:0;visibility:hidden;transition:opacity .9s ease .2s,visibility 0s .2s;display:flex;flex-direction:column;align-items:center;gap:18px;margin-top:0;width:100%}
.t10 .revealed .after,.t10:not(.t10-js) .after{opacity:1;visibility:visible}
.t10 .count{display:flex;justify-content:center;width:100%;padding:0 12px}
.t10 .count div{flex:1;max-width:84px;border-right:1px solid rgba(176,138,69,.55)}
.t10 .count div:last-child{border:0}
.t10 .count b{display:block;font:600 clamp(24px,7.5vw,31px) var(--head);color:var(--deep);font-variant-numeric:lining-nums tabular-nums}
.t10 .count span{font:500 9px var(--body);letter-spacing:.17em;text-transform:uppercase;color:#80552c}

/* 3D Carousels: Festivities & Story */
.t10 #events{background-color:#f7e6d2;padding:44px 0 36px}
.t10 #events:before,.t10 #story:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 0,rgba(255,255,255,.75),transparent 55%),radial-gradient(ellipse at 50% 100%,rgba(110,31,47,.14),transparent 55%)}
.t10 .carousel{position:relative;width:100%;perspective:1100px;touch-action:pan-y;margin-top:18px;user-select:none;-webkit-user-select:none;outline-offset:-4px!important}
.t10 .track{position:relative;height:var(--ch);transform-style:preserve-3d}
.t10 .slide{position:absolute;left:50%;top:0;width:var(--cw);height:var(--ch);margin-left:calc(var(--cw)/-2);transition:transform .45s cubic-bezier(.25,.8,.25,1),opacity .45s;cursor:grab}
.t10 .dragging-c .slide{transition:none;cursor:grabbing}
.t10 .slide:after{content:"";position:absolute;inset:0;border-radius:inherit;background:#f7e6d2;opacity:var(--dim,0);pointer-events:none;transition:opacity .6s}
.t10 .nav{display:flex;align-items:center;justify-content:center;gap:4px;margin-top:16px;position:relative;z-index:2}
.t10 .nav .arr{width:44px;height:44px;border-radius:50%;border:1px solid var(--antique);color:var(--wine);background:#fff8ed;display:grid;place-items:center;flex:none}
.t10 .nav .arr svg{width:18px;height:18px}
.t10 .dots{display:flex;margin:0 6px}
.t10 .dots button{width:24px;height:44px;display:grid;place-items:center}
.t10 .dots button:before{content:"";width:7px;height:7px;border-radius:4px;background:#6e1f2f47;transition:.3s}
.t10 .dots button[aria-current=true]:before{width:18px;background:var(--wine)}
.t10 #evc{--cw:min(76vw,312px);--ch:calc(var(--cw)*.833 + 178px)}
.t10 .ev{border-radius:22px;padding:6px;background:linear-gradient(145deg,#fbeab0,#b88a3c 35%,#f7df9b 65%,#9c7330);box-shadow:0 18px 30px #4a101d40}
.t10 .ev .in{height:100%;border-radius:17px;overflow:hidden;background:var(--ivory);display:flex;flex-direction:column;position:relative}
.t10 .ev .art{width:100%;aspect-ratio:720/600;background:var(--cream);flex:none;overflow:hidden;position:relative}
.t10 .ev .art canvas,.t10 .ev .art img{display:block;width:100%;height:100%;object-fit:cover}
.t10 .ev .info{flex:1;position:relative;padding:27px 12px 9px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;border-top:3px solid var(--gold)}
.t10 .ev .icon{position:absolute;top:-23px;left:50%;margin-left:-22px;width:44px;height:44px;border-radius:50%;background:var(--tone);color:#ffeab4;border:2px solid var(--gold);display:grid;place-items:center}
.t10 .ev .icon svg{width:23px;height:23px;animation:t10-float 3s ease-in-out infinite}
@keyframes t10-float{50%{transform:translateY(-2px) rotate(6deg) scale(1.08)}}
.t10 .ev h3{font:600 clamp(18px,5.6vw,23px) var(--head);color:var(--tone);line-height:1.15}
.t10 .ev dl{font:500 12px/1.55 var(--body)}
.t10 .ev dl div{overflow-wrap:anywhere}
.t10 .ev .t10-ev-note{font:italic 500 11px/1.35 var(--body);color:#70464a;margin-top:2px}
.t10 .ev .dress{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:3px 8px;border-top:1px solid rgba(176,138,69,.45);width:100%;padding-top:7px;font:500 11px var(--body)}
.t10 .ev .dress small{font:600 9px var(--body);letter-spacing:.18em;text-transform:uppercase;color:#855f22;width:100%}
.t10 .sw{display:flex;gap:4px}
.t10 .sw i{width:17px;height:17px;border-radius:50%;border:1.5px solid #fff;box-shadow:0 0 0 1px var(--antique)}

.t10 #story{background:var(--blush);padding:44px 0 36px}
.t10 #stc{--cw:min(74vw,304px);--ch:min(118vw,486px,calc(100svh - 232px))}
.t10 #story .slide:after{background:var(--blush)}
.t10 .photo{border-radius:24px;padding:7px;background:linear-gradient(145deg,#fbeab0,#b88a3c 35%,#f7df9b 65%,#9c7330);box-shadow:0 18px 30px #4a101d40}
.t10 .photo figure{height:100%;border-radius:18px;background:var(--ivory);padding:9px;display:flex;flex-direction:column}
.t10 .photo .shot{flex:1;min-height:0;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:var(--champ) var(--paper) center/280px;border:1px solid rgba(176,138,69,.6)}
.t10 .photo .shot img{width:100%;height:100%;object-fit:cover;pointer-events:none}
.t10 .photo .shot svg{width:46%;color:var(--antique)}
.t10 .photo figcaption{font:italic 600 18px/1.3 var(--serif);color:var(--wine);padding:11px 6px 4px;min-height:60px;display:grid;place-items:center}
@media (max-height:660px){.t10 #events,.t10 #story{padding:18px 0 10px;justify-content:center}.t10 #events .carousel,.t10 #story .carousel{margin-top:8px}.t10 #events .divider,.t10 #story .divider{margin:3px auto}.t10 #events .nav,.t10 #story .nav{margin-top:6px}.t10 #evc{--ch:calc(var(--cw)*.583 + 188px)}.t10 #evc .art{aspect-ratio:720/420}}

/* Reception, Location & Closing */
.t10 #reception{background:#4a101d var(--book) 50% 45%/330% auto;color:#fbe7b4;padding:34px 0}
.t10 #reception:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#821e3240,#28030cd1 85%)}
.t10 .rframe{position:relative;width:calc(100% - 34px);min-height:min(640px,calc(100svh - 68px));border:2px solid var(--antique);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:70px 24px;box-shadow:inset 0 0 0 5px #4a101de6,inset 0 0 0 6px var(--gold),0 20px 40px #0006}
.t10 .rframe .ganesh{width:66px}
.t10 .rframe h2{font:700 clamp(34px,11vw,46px)/1.12 var(--head);letter-spacing:.06em;margin-top:12px}
.t10 .rframe .when{font:600 clamp(21px,6.4vw,26px)/1.45 var(--serif)}
.t10 .rframe .venue{font:600 clamp(18px,5.4vw,22px) var(--head);color:#fff3d2;overflow-wrap:anywhere}
.t10 .rframe .raddr{font:400 12px/1.7 var(--body);color:#eed5bd;max-width:230px;overflow-wrap:anywhere}
.t10 .rframe .code{margin-top:18px;border:1px solid var(--antique);border-radius:30px;padding:9px 18px;font:500 11px var(--body);letter-spacing:.1em}
.t10 .rframe .divider{color:var(--gold);margin:12px auto}
.t10 .rframe .flora{width:38%;scale:.7;opacity:0;transition:scale 1.8s cubic-bezier(.2,.7,.2,1),opacity 1.4s}
.t10 .rframe .flora.tl{left:-17px;top:-17px;transform-origin:center}
.t10 .rframe .flora.br{right:-17px;bottom:-17px}
.t10 .seen .rframe .flora,.t10:not(.t10-js) .rframe .flora{scale:1;opacity:1}
.t10 .spark{position:absolute;width:9px;height:9px;background:radial-gradient(circle,#fff7d6 0 12%,rgba(255,215,120,.6) 30%,transparent 70%);opacity:0;animation:t10-twinkle 3.6s ease-in-out infinite}
@keyframes t10-twinkle{50%{opacity:1;transform:scale(1.7)}}
.t10 .ray{position:absolute;top:-20%;left:-40%;width:60%;height:140%;background:linear-gradient(90deg,transparent,rgba(255,220,160,.09),transparent);animation:t10-ray 9s ease-in-out infinite;pointer-events:none}
@keyframes t10-ray{0%{transform:translate(0) rotate(14deg)}to{transform:translate(330%) rotate(14deg)}}

.t10 #location{padding:48px 0 44px}
.t10 .loc{width:calc(100% - 40px);margin-top:22px;border-radius:180px 180px 20px 20px;padding:6px;background:linear-gradient(145deg,#fbeab0,#b88a3c 35%,#f7df9b 65%,#9c7330);box-shadow:0 20px 36px #4a101d38}
.t10 .loc>div{background:var(--ivory);border-radius:174px 174px 15px 15px;overflow:hidden;padding-bottom:22px}
.t10 .map{display:block;width:100%;height:auto}
.t10 .route{stroke-dasharray:8 8;animation:t10-march 1.4s linear infinite}
@keyframes t10-march{to{stroke-dashoffset:-16}}
.t10 .pin{animation:t10-bob 2.6s ease-in-out infinite}
@keyframes t10-bob{50%{transform:translateY(-7px)}}
.t10 .loc h3{font:600 24px var(--head);color:var(--wine);padding:14px 18px 4px;overflow-wrap:anywhere}
.t10 .loc address{font:400 13px/1.7 var(--body);font-style:normal;padding:0 22px;overflow-wrap:anywhere}
.t10 .actions{display:flex;flex-direction:column;gap:12px;align-items:center;margin-top:18px}
.t10 .actions .btn{width:min(230px,82%)}
.t10 .t10-contacts{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:14px;font:600 12px var(--body)}
.t10 .t10-contacts a{color:var(--wine);text-decoration:none}

.t10 #closing{padding:calc(var(--w)*.28) 22px 130px}
.t10 #closing .glow{position:absolute;left:50%;top:38%;width:130%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(255,240,190,.95),rgba(255,214,130,.25) 38%,transparent 65%);animation:t10-glow 5s ease-in-out infinite}
@keyframes t10-glow{50%{opacity:.6}}
.t10 #closing>*:not(.curtain,.glow,.flora,.floor,.petalfield,.palace){position:relative;z-index:5}
.t10 #closing .ganesh{width:96px}
.t10 #closing .love{font:italic 600 clamp(21px,6.4vw,26px)/1.35 var(--serif);margin-top:16px}
.t10 #closing h2{font:700 clamp(28px,9vw,38px)/1.2 var(--head);color:var(--wine)}
.t10 #closing .wait{font:600 12px/1.9 var(--body);letter-spacing:.18em;text-transform:uppercase;color:#80552c;max-width:280px}
.t10 #closing .flora{width:30%}
.t10 #closing .flora.bl{left:-3px;bottom:0;transform:scaleX(-1)}
.t10 #closing .reveal{transition-duration:1.8s}
.t10 .petalfield{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4}
.t10 #fx{position:fixed;z-index:920;top:0;left:50%;width:var(--w);height:100%;transform:translate(-50%);pointer-events:none;overflow:hidden}
.t10 .petal{position:absolute;top:-40px;background:var(--petal0) center/contain no-repeat;animation:t10-fall linear forwards;will-change:transform}
.t10 .petal.p1{scale:-1 1}.t10 .petal.p2{scale:.8 1.15}
@keyframes t10-fall{0%{transform:translateZ(0) rotate(0) rotateX(0)}to{transform:translate3d(var(--dx),110vh,0) rotate(var(--rot)) rotateX(520deg)}}
.t10 .petalfield .petal{animation-iteration-count:infinite}
.t10 #music{position:fixed;z-index:950;right:max(10px,calc((100vw - var(--w))/2 + 10px));top:max(10px,env(safe-area-inset-top));min-width:44px;height:44px;border-radius:30px;display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#4a101df0;border:1.5px solid var(--gold);color:#ffeab4;font:600 16px var(--body);padding:0 11px;box-shadow:0 5px 14px #00000059}
.t10 #music.t10-playing{background:var(--gold);color:#4a101d}
body.invitation-unveiled .t10 #music{display:none!important}
.t10 #toast{position:fixed;z-index:960;left:50%;bottom:76px;transform:translate(-50%,10px);opacity:0;pointer-events:none;background:#3d0b17;color:#ffeab4;border:1px solid var(--gold);border-radius:12px;padding:11px 18px;font:500 12px/1.5 var(--body);width:max-content;max-width:calc(var(--w) - 40px);text-align:center;transition:.35s}
.t10 #toast.show{opacity:1;transform:translate(-50%)}
@media (prefers-reduced-motion:reduce){.t10 *{animation-duration:.01ms!important;animation-iteration-count:1!important}.t10 #finger{animation:none!important}.t10 .reveal{opacity:1;transform:none;transition:none}}
@media print{.t10-gate,.t10 #fx,.t10 #music,.t10 #toast{display:none!important}.t10.t10-locked{height:auto!important;max-height:none!important;overflow:visible!important}.t10 .reveal{opacity:1!important;transform:none!important}.t10 .parch{clip-path:none!important}.t10 .after{opacity:1!important;visibility:visible!important}}
`;

/* ---------- Render Function ---------- */
/** Render Template 10 SSR HTML string from guest, wedding, and events payloads. */
export default function render({ guest = {}, wedding = {}, events = [] } = {}) {
  const w = wedding || {};
  const g = guest || {};
  const orderRef = clean(w.order_reference) || clean(w.ref) || '';
  const isT10Match = !w.template_id || w.template_id === 'template-10' || w.template_id === '10';

  const rawBride = clean(w.bride_name) || 'Pari';
  const rawGroom = clean(w.groom_name) || 'Param';
  const brideFirst = clean(w.name_order) !== 'groom_first';
  const [firstRaw, secondRaw] = brideFirst ? [rawBride, rawGroom] : [rawGroom, rawBride];

  const brideParents = clean(w.bride_parents || w.bride_father || '');
  const groomParents = clean(w.groom_parents || w.groom_father || '');
  const brideAddr = clean(w.bride_address || '');
  const groomAddr = clean(w.groom_address || '');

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

  // Guest name & family invite handling
  const rawGuest = clean(g.name) || 'Honoured Guest';
  const baseGuest = rawGuest.replace(/\s*(?:&|and)?\s*Family\s*$/i, '').trim() || 'Honoured Guest';
  const isFamily = Boolean(g.with_family || /\bfamily\b/i.test(rawGuest) || /family/i.test(clean(g.category)));
  const guestLine = isFamily ? (/\bfamily\b/i.test(rawGuest) ? esc(rawGuest) : `${esc(baseGuest)} &amp; Family`) : esc(baseGuest);
  const personsCount = Math.max(1, parseInt(g.persons || g.family_members || 1, 10) || 1);
  const personsLabel = isFamily ? 'Family Invitation' : `${personsCount} ${personsCount === 1 ? 'Person' : 'Persons'}`;

  // Wedding date, scroll values & countdown timestamp
  const offset = clean(w.timezone_offset) || '+05:30';
  const day = dparts(w.event_date || w.date);
  const targetTs = parseWhen(w.event_date || w.date, w.time, offset) ?? parseWhen(w.event_date || w.date, '', offset);
  const dayNum = day ? String(day.d) : '--';
  const monthYear = day ? `${MONTHS[day.mo - 1]} ${day.y}` : 'Date Soon';
  const fullDateStr = day ? `${weekday(day)}, ${longDate(day)}` : 'Auspicious Date';
  const timeText = fmtTime(w.time);

  // Venue & map resolution
  const venueName = clean(w.venue_name || w.venue_title || w.venue || w.banquet_name) || 'Royal Heritage Palace';
  const venueAddr = clean(w.venue_address || w.address || w.city) || 'Kolkata';
  const mapUrl = safeUrl(w.map_url) || esc(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName} ${venueAddr}`)}`);

  // Events list with ceremony art profiles
  const evsList = Array.isArray(events) && events.length ? events : [
    { event_name: 'Mata Pujan', event_date: '2027-02-12', event_time: '10:00 AM', venue: venueName, dress: 'Traditional · Beige' },
    { event_name: 'Haldi', event_date: '2027-02-13', event_time: '11:00 AM', venue: venueName, dress: 'Yellow' },
    { event_name: 'Mehendi', event_date: '2027-02-13', event_time: '4:00 PM', venue: venueName, dress: 'Green' },
    { event_name: 'Sangeet', event_date: '2027-02-13', event_time: '7:30 PM', venue: venueName, dress: 'Purple & Pink' },
    { event_name: 'Baraat & Pheras', event_date: w.event_date || w.date || '2027-02-14', event_time: w.time || '9:00 PM', venue: venueName, dress: 'Red & Gold' },
    { event_name: 'Reception', event_date: '2027-02-15', event_time: '7:30 PM', venue: venueName, dress: 'Royal Formal' }
  ];

  const eventCardsHtml = evsList.map(ev => {
    const evName = clean(ev.event_name || ev.name) || 'Celebration';
    const prof = profileOf(evName);
    const artKey = clean(ev.art) || prof.art;
    const tone = clean(ev.tone) || prof.tone;
    const customImg = safeImg(ev.image_url || ev.photo || ev.event_photo);
    const ep = dparts(ev.event_date || ev.date);
    const et = fmtTime(ev.event_time || ev.time);
    const timing = [ep ? shortDate(ep) : clean(ev.event_date || ev.date), et].filter(Boolean).join(' · ');
    const evPlace = clean(ev.venue || ev.location || ev.place) || venueName;
    const evNote = clean(ev.note || ev.comment || ev.description || ev.event_comment);
    const dress = clean(ev.dress || ev.dress_code) || prof.dress;
    const swatches = Array.isArray(ev.colors) ? ev.colors : prof.colors;

    return `
      <article class="slide ev" style="--tone:${esc(tone)}">
        <div class="in">
          <div class="art" data-art="${esc(customImg ? '' : artKey)}" role="img" aria-label="${esc(evName)} decoration">
            ${customImg ? `<img src="${esc(customImg)}" alt="${esc(evName)}" loading="lazy" decoding="async">` : ''}
          </div>
          <div class="info">
            <span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[artKey] || ICONS.pheras}</svg></span>
            <h3>${esc(evName)}</h3>
            <dl>
              ${timing ? `<div>${esc(timing)}</div>` : ''}
              ${evPlace ? `<div>${esc(evPlace)}</div>` : ''}
              ${evNote ? `<div class="t10-ev-note">${esc(evNote)}</div>` : ''}
            </dl>
            <div class="dress">
              <small>Dress code</small>
              ${swatches.length ? `<span class="sw">${swatches.map(c => `<i style="background:${esc(c)}"></i>`).join('')}</span>` : ''}
              <span>${esc(dress)}</span>
            </div>
          </div>
        </div>
      </article>`;
  }).join('');

  // Story photo gallery (custom uploads when present, plus romantic frames)
  const storyItems = [
    { src: clean(w.image3) || venuePhoto, caption: 'Where our story began' },
    { src: bridePhoto, caption: 'The day we said yes' },
    { src: groomPhoto, caption: 'Two families, one celebration' },
    { src: '', caption: 'Hand in hand, always' }
  ];
  const archSvg = '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 90V46Q22 30 38 28Q44 20 50 10Q56 20 62 28Q78 30 80 46V90Z"/><path d="M50 70C36 60 36 46 44 46q5 0 6 6q1-6 6-6c8 0 8 14-6 24z"/></svg><small>Cherished memory</small>';
  const storySlidesHtml = storyItems.map(item => `
    <div class="slide photo">
      <figure>
        <div class="shot">${item.src ? `<img loading="lazy" decoding="async" src="${esc(item.src)}" alt="${esc(item.caption)}" draggable="false" onerror="this.parentNode.innerHTML='${archSvg.replace(/'/g, '&#39;')}'">` : archSvg}</div>
        <figcaption>${esc(item.caption)}</figcaption>
      </figure>
    </div>`).join('');

  // Reception showcase details (resolve from matching Reception event if passed, else main wedding)
  const recEv = evsList.find(e => /reception|walima|boubhat/i.test(clean(e.event_name || e.name))) || {};
  const rDatePart = dparts(recEv.event_date || recEv.date);
  const rDate = rDatePart ? longDate(rDatePart) : (day ? longDate(day) : 'Evening Celebration');
  const rTime = fmtTime(recEv.event_time || recEv.time) || timeText || '7:30 PM';
  const rVenue = clean(recEv.venue || recEv.location) || venueName;
  const rAddr = clean(recEv.address) || venueAddr;
  const rDress = clean(recEv.dress || recEv.dress_code) || 'Royal Traditional / Formal';

  const coupleCols = brideFirst
    ? [
        { name: rawBride, role: 'Bride', rel: 'd/o', parents: brideParents, addr: brideAddr, photo: bridePhoto },
        { name: rawGroom, role: 'Groom', rel: 's/o', parents: groomParents, addr: groomAddr, photo: groomPhoto }
      ]
    : [
        { name: rawGroom, role: 'Groom', rel: 's/o', parents: groomParents, addr: groomAddr, photo: groomPhoto },
        { name: rawBride, role: 'Bride', rel: 'd/o', parents: brideParents, addr: brideAddr, photo: bridePhoto }
      ];

  const signature = clean(w.footer_text) || clean(w.families) || `The ${firstRaw} & ${secondRaw} Families`;
  const contacts = lines(w.rsvp_contacts);
  const defaultMusic = safeAudioUrl(w.music_url) || 'invitation.mp3';

  return `
<link rel="stylesheet" href="${FONT_HREF}" media="print" onload="this.media='all'">
<style>${STYLE}</style>
<noscript><style>.t10-gate,.t10 #fx,.t10 #music{display:none!important}.t10.t10-locked{height:auto!important;max-height:none!important;overflow:visible!important}.t10 .reveal{opacity:1!important;transform:none!important}.t10 .parch{clip-path:none!important}.t10 .after{opacity:1!important;visibility:visible!important}</style></noscript>
<div class="t10 t10-js t10-locked" data-template="template-10" data-when="${esc(String(targetTs ?? ''))}" data-venue="${esc(venueName)}" data-address="${esc(venueAddr)}" data-map="${mapUrl}" data-couple="${esc(`${rawBride} & ${rawGroom}`)}" data-music="${esc(defaultMusic)}">
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <defs>
      <linearGradient id="t10-gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b4"/><stop offset=".35" stop-color="#d2a54c"/><stop offset=".6" stop-color="#ffe9a4"/><stop offset="1" stop-color="#9a6d22"/></linearGradient>
      <linearGradient id="t10-gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a97b2c"/><stop offset=".5" stop-color="#7a5214"/><stop offset="1" stop-color="#a97b2c"/></linearGradient>
    </defs>
    <symbol id="t10-ganesha" viewBox="0 0 200 220">
      <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <path stroke-width="4.5" d="M68 55Q100 43 132 55M72 52L70 33Q82 41 86 30Q93 34 100 12Q107 34 114 30Q118 41 130 33L128 52"/>
        <path stroke-width="6" d="M70 62C57 70 56 90 63 102M130 62C143 70 144 90 137 102"/>
        <path stroke-width="6" d="M64 70C42 52 12 62 12 94C12 120 30 130 42 127C38 143 54 156 70 143"/>
        <path stroke-width="6" d="M136 70C158 52 188 62 188 94C188 120 170 130 158 127C162 143 146 156 130 143"/>
        <path stroke-width="2.5" d="M52 78C34 70 24 82 25 96C26 108 36 116 46 113M148 78C166 70 176 82 175 96C174 108 164 116 154 113"/>
        <path stroke-width="4" d="M70 94Q79 86 89 94M111 94Q121 86 130 94"/>
        <path stroke-width="7" d="M87 104C90 130 108 142 110 163C112 184 98 198 80 196C64 194 58 178 68 170C76 164 86 170 83 178"/>
        <path stroke-width="7" d="M113 104C113 124 133 140 134 164C135 196 112 213 84 210C68 209 54 200 50 188"/>
        <path stroke-width="2.5" d="M100 133Q112 130 120 124M107 148Q119 146 128 141M111 164Q122 165 133 161"/>
        <path stroke-width="5" d="M81 118C72 132 60 137 49 133M119 118Q128 128 140 128"/>
      </g>
      <g fill="currentColor"><circle cx="79" cy="96" r="3.5"/><circle cx="121" cy="96" r="3.5"/><circle cx="100" cy="90" r="4.5"/><path d="M92 64Q100 92 108 64Q104 74 100 74Q96 74 92 64Z"/><circle cx="100" cy="40" r="4"/><circle cx="152" cy="190" r="8"/></g>
    </symbol>
    <symbol id="t10-divider" viewBox="0 0 170 16"><g fill="none" stroke="currentColor" stroke-width="1.2"><path d="M4 8H66M104 8H166M66 8q6-7 11 0q-5 7-11 0M104 8q-6-7-11 0q5 7 11 0"/></g><path fill="currentColor" d="M85 1l6 7-6 7-6-7z"/><circle cx="4" cy="8" r="2" fill="currentColor"/><circle cx="166" cy="8" r="2" fill="currentColor"/></symbol>
    <symbol id="t10-crest" viewBox="0 0 84 32"><path fill="currentColor" d="M42 0c3 7 7 9 6 14c6-7 13-4 11 2c-1 4-7 4-7 0c-3 5 3 11 11 7c6-3 12 0 21 7H0c9-7 15-10 21-7c8 4 14-2 11-7c0 4-6 4-7 0c-2-6 5-9 11-2c-1-5 3-7 6-14z"/><circle cx="42" cy="22" r="3.5" fill="#fff3cf"/></symbol>
  </svg>

  <main class="app" id="app">
    <!-- Front Book Cover Entry Overlay (Starts immediately visible; full overlay opens) -->
    <div class="t10-gate" id="book" role="dialog" tabindex="0" aria-label="Wedding invitation book" data-open>
      <div class="floor" aria-hidden="true"></div>
      <div id="stage">
        <div id="plate">
          <img class="t10-plate-img" src="./assets/template-10-book.webp" alt="" width="570" height="855" fetchpriority="high" decoding="async" aria-hidden="true">
        </div>
        <div id="inner" aria-hidden="true">
          <svg class="ganesh" viewBox="0 0 200 220" style="color:#8a5f1c"><use href="#t10-ganesha"/></svg>
          <b class="t10-fit">${esc(firstRaw)} &amp; ${esc(secondRaw)}</b>
          <span>request the honour of your presence</span>
          <div class="t10-cover-guest">Dear ${guestLine} · ${esc(personsLabel)}</div>
        </div>
        <div id="cover" data-open>
          <div class="face front">
            <div class="medal"><svg class="ganesh" viewBox="0 0 200 220" style="color:#f1d184"><use href="#t10-ganesha"/></svg></div>
            <p class="t1 gold">Wedding Invitation</p>
            <p class="t2 gold t10-fit">${esc(firstRaw)} &amp; ${esc(secondRaw)}</p>
            <p class="t3-guest">${guestLine}</p>
          </div>
          <div class="face back"></div>
        </div>
      </div>
      <div class="curtain" id="bookCurtain" aria-hidden="true"></div>
      <button type="button" class="btn" id="tap" data-open>TAP THE BOOK TO OPEN</button>
    </div>

    <!-- Section 1: Couple & Families -->
    <section class="sec paper" id="couple">
      <div class="curtain" aria-hidden="true"></div>
      <div class="archframe" aria-hidden="true">
        <svg viewBox="0 0 400 96" preserveAspectRatio="xMidYMax meet">
          <path fill="none" stroke="#b08a45" stroke-width="2.4" d="M1 97V84Q3 62 36 60Q40 36 84 36C130 36 176 28 200 2C224 28 270 36 316 36Q360 36 364 60Q397 62 399 84V97"/>
          <path fill="none" stroke="#d6b36a" stroke-width="1.2" d="M6 97V85Q9 67 41 65Q45 41 86 41C132 41 176 34 200 11C224 34 268 41 314 41Q355 41 359 65Q391 67 394 85V97"/>
        </svg>
        <div></div>
      </div>
      <div class="flora tl" aria-hidden="true"></div>
      <div class="cbody">
        <header>
          <h1>Two Hearts · One Destiny</h1>
          <p class="with">Together with their Families</p>
          <p class="journey">The Journey of Love &amp; Togetherness</p>
        </header>
        <div class="duo" id="duo">
          ${coupleCols.map(c => `
            <div class="person">
              <p class="role">${esc(c.role.toUpperCase())}</p>
              <div class="frame">
                <svg class="crest" viewBox="0 0 84 32" aria-hidden="true"><use href="#t10-crest"/></svg>
                <div class="shot">${c.photo ? `<img src="${esc(c.photo)}" alt="${esc(c.name)}" style="object-position:50% 20%" loading="lazy" decoding="async" onerror="this.parentNode.innerHTML='<em>${esc(c.name[0] || '')}</em><small>${esc(c.role)} photo</small>'">` : `<em>${esc(c.name[0] || '')}</em><small>${esc(c.role)}'s photo</small>`}</div>
              </div>
              <h2 class="name t10-fit">${esc(c.name)}</h2>
              ${c.parents ? `<p class="rel">${esc(c.rel)}</p><p class="parents">${esc(c.parents)}</p>` : ''}
              ${c.addr ? `<p class="addr">${esc(c.addr)}</p>` : ''}
            </div>
          `).join('')}
          <span class="amp gold" aria-hidden="true">&amp;</span>
        </div>
        <p class="closeline">Two hearts, two families,<br>one beautiful beginning.</p>
        <button type="button" class="arrow" data-go="muhurat" aria-label="Go to wedding date">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 6l7 7 7-7M5 13l7 7 7-7"/></svg>
        </button>
      </div>
      <div class="flora br" aria-hidden="true"></div>
    </section>

    <!-- Section 2: Auspicious Muhurat & Tassel-Pull Scroll -->
    <section class="sec paper dates-section" id="muhurat">
      <div class="palace l" aria-hidden="true"></div>
      <div class="palace r" aria-hidden="true"></div>
      <div class="floor" aria-hidden="true"></div>
      <div class="curtain" aria-hidden="true"></div>
      <div class="lantern l" aria-hidden="true"></div>
      <div class="lantern r" aria-hidden="true"></div>
      <div class="scroll" id="scroll">
        <svg class="finial" viewBox="0 0 84 32" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><use href="#t10-crest"/></svg>
        <div class="parch" id="parch">
          <div class="medal"><svg class="ganesh" viewBox="0 0 200 220" style="color:#7a1c2c"><use href="#t10-ganesha"/></svg></div>
          <h2>Auspicious Wedding Muhurat</h2>
          <p class="sacred">The Sacred Wedding Date</p>
          <svg class="divider" aria-hidden="true"><use href="#t10-divider"/></svg>
          <p class="bigday">${esc(dayNum)}</p>
          <p class="monthyear">${esc(monthYear)}</p>
          <svg class="divider" aria-hidden="true"><use href="#t10-divider"/></svg>
          <p class="fulldate"><span>${esc(fullDateStr)}</span>${timeText ? `<br>Pheras at <span>${esc(timeText)}</span>` : ''}</p>
        </div>
        <div class="rod top" aria-hidden="true"></div>
        <div class="roll">
          <div class="rod" aria-hidden="true"></div>
          <button type="button" id="tassel" aria-label="Pull the tassel to reveal the wedding date" aria-expanded="false"><i></i></button>
          <svg id="finger" viewBox="0 0 48 56" aria-hidden="true"><path fill="#fff8ed" stroke="#6e1f2f" stroke-width="2.2" stroke-linejoin="round" d="M14 30V9a4.5 4.5 0 019 0v16l3-1c3-1 5 0 6 2c3-1 5 0 6 2c3-1 6 1 6 5v8c0 8-5 13-13 13h-6c-5 0-8-3-11-8L6 35c-2-4 2-7 5-4z"/></svg>
        </div>
        <p class="pullhint">Pull the tassel to unveil<br>our wedding date</p>
        <div class="flora tl" aria-hidden="true"></div>
        <div class="flora br" aria-hidden="true"></div>
      </div>
      <div class="after">
        <div class="count" id="count" role="timer" aria-label="Countdown to the wedding">
          <div><b id="t10CdD">--</b><span>Days</span></div>
          <div><b id="t10CdH">--</b><span>Hours</span></div>
          <div><b id="t10CdM">--</b><span>Minutes</span></div>
          <div><b id="t10CdS">--</b><span>Seconds</span></div>
        </div>
        <button type="button" class="btn" id="calendar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>ADD TO CALENDAR</button>
      </div>
    </section>

    <!-- Section 3: Wedding Festivities 3D Carousel -->
    <section class="sec events-section" id="events">
      <header class="reveal" style="position:relative">
        <h2 class="h2">Wedding Festivities</h2>
        <p class="sub">Celebrate the Moments of Love</p>
        <svg class="divider" aria-hidden="true"><use href="#t10-divider"/></svg>
      </header>
      <div class="carousel" id="evc" tabindex="0" aria-roledescription="carousel" aria-label="Wedding functions">
        <div class="track">${eventCardsHtml}</div>
        <div class="nav"></div>
      </div>
    </section>

    <!-- Section 4: Our Story 3D Carousel -->
    <section class="sec" id="story">
      <header class="reveal" style="position:relative">
        <h2 class="h2">Our Story</h2>
        <p class="sub">Beautiful Moments, Forever Memories</p>
        <svg class="divider" aria-hidden="true"><use href="#t10-divider"/></svg>
      </header>
      <div class="carousel" id="stc" tabindex="0" aria-roledescription="carousel" aria-label="Our photographs">
        <div class="track">${storySlidesHtml}</div>
        <div class="nav"></div>
      </div>
    </section>

    <!-- Section 5: Grand Reception Crimson Velvet Frame -->
    <section class="sec" id="reception">
      <div class="ray" aria-hidden="true"></div>
      <div class="rframe" id="rframe">
        <div class="flora tl" aria-hidden="true"></div>
        <div class="flora br" aria-hidden="true"></div>
        <svg class="ganesh reveal" viewBox="0 0 200 220" style="color:#e9c87a;height:73px"><use href="#t10-ganesha"/></svg>
        <h2 class="gold reveal">GRAND<br>RECEPTION</h2>
        <svg class="divider" aria-hidden="true"><use href="#t10-divider"/></svg>
        <p class="when reveal">${esc(rDate)}<br>${esc(rTime)}</p>
        <svg class="divider" aria-hidden="true"><use href="#t10-divider"/></svg>
        <p class="venue reveal">${esc(rVenue)}</p>
        <p class="raddr reveal">${esc(rAddr)}</p>
        <p class="code reveal">Dress Code: ${esc(rDress)}</p>
      </div>
    </section>

    <!-- Section 6: Venue Location, Route Map & Unified RSVP -->
    <section class="sec paper venue-section" id="location">
      <header class="reveal">
        <h2 class="h2">Join Us at Our Celebration</h2>
        <svg class="divider" aria-hidden="true"><use href="#t10-divider"/></svg>
      </header>
      <div class="loc reveal">
        <div>
          <svg class="map" viewBox="0 -34 360 304" role="img" aria-label="Illustrated royal route map to the venue">
            <rect y="-34" width="360" height="304" fill="#f3e2bf"/>
            <g fill="none" stroke="#fffaf0" stroke-linecap="round"><path stroke-width="13" d="M-10 214C70 190 110 236 190 214S300 170 372 188"/><path stroke-width="8" d="M40 280C56 220 30 170 70 120S60 40 90 -40M290 280C270 220 330 170 300 110S320 40 300 -40M-10 120C60 140 90 100 130 130M230 130C280 110 310 140 372 112"/></g>
            <path d="M-10 250C60 232 130 268 220 250S320 232 372 244" fill="none" stroke="#b9d0c4" stroke-width="9" opacity=".7"/>
            <g fill="#c9b46f" opacity=".65"><circle cx="26" cy="168" r="9"/><circle cx="40" cy="176" r="7"/><circle cx="332" cy="150" r="9"/><circle cx="318" cy="160" r="6"/><circle cx="112" cy="252" r="6"/><circle cx="250" cy="226" r="6"/></g>
            <g stroke="url(#t10-gd)" stroke-width="1.4" stroke-linejoin="round">
              <g fill="#fdf0d2"><path d="M82 176V122H110V176M250 176V122H278V176M108 176V132H252V176M142 132V104H218V132"/></g>
              <g fill="url(#t10-gg)"><path d="M80 122Q78 108 96 100Q114 108 112 122ZM248 122Q246 108 264 100Q282 108 280 122ZM144 104C132 82 160 76 180 58C200 76 228 82 216 104ZM112 132Q112 118 126 114Q140 118 140 132ZM220 132Q220 118 234 114Q248 118 248 132Z"/><path d="M96 100V90M264 100V90M180 58V44M126 114v-7M234 114v-7" fill="none" stroke-width="2.2"/><rect x="76" y="176" width="208" height="7" rx="2"/></g>
              <g fill="#7a1c2c"><path d="M166 176V150Q166 140 180 132Q194 140 194 150V176Z"/><path d="M118 176V156Q118 149 126 145Q134 149 134 156V176ZM142 176V156Q142 149 150 145Q158 149 158 156V176ZM202 176V156Q202 149 210 145Q218 149 218 156V176ZM226 176V156Q226 149 234 145Q242 149 242 156V176ZM90 152V138Q96 130 102 138V152ZM258 152V138Q264 130 270 138V152ZM160 126v-10q5-7 10 0v10zM190 126v-10q5-7 10 0v10z"/></g>
            </g>
            <path class="route" d="M34 258C70 224 128 232 150 214S176 196 180 184" fill="none" stroke="#8a2438" stroke-width="3.2" stroke-linecap="round"/>
            <circle cx="34" cy="258" r="6" fill="#8a2438" stroke="#fff" stroke-width="2"/>
            <g class="pin"><path d="M180 52c-2-3-17-17-17-29a17 17 0 0134 0c0 12-15 26-17 29z" fill="url(#t10-gg)" stroke="#7a5214" stroke-width="1.5" transform="translate(0 -6)"/><circle cx="180" cy="17" r="6.5" fill="#6e1f2f"/></g>
          </svg>
          <h3>${esc(venueName)}</h3>
          <address>${esc(venueAddr)}</address>
          <div class="actions">
            <a class="btn" id="directions" href="${mapUrl}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 3L3 11l7 3 3 7z"/></svg>GET DIRECTIONS</a>
            <button type="button" class="btn light" id="copy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 5V4a1 1 0 00-1-1H5a1 1 0 00-1 1v12a1 1 0 001 1h1"/></svg>COPY ADDRESS</button>
            <button type="button" class="btn royal-rsvp-launch-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" aria-label="Respond to Invitation RSVP">💌 RESPOND · RSVP</button>
          </div>
          ${contacts.length ? `<div class="t10-contacts">${contacts.map(c => `<a href="tel:${esc(c.replace(/[^\d+]/g, ''))}">📞 ${esc(c)}</a>`).join('')}</div>` : ''}
        </div>
      </div>
    </section>

    <!-- Section 7: Closing Halo & Families -->
    <section class="sec paper" id="closing">
      <div class="glow" aria-hidden="true"></div>
      <div class="palace l" aria-hidden="true"></div>
      <div class="palace r" aria-hidden="true"></div>
      <div class="floor" aria-hidden="true"></div>
      <div class="curtain" aria-hidden="true"></div>
      <div class="petalfield" id="closingPetals" aria-hidden="true"></div>
      <svg class="ganesh reveal" viewBox="0 0 200 220" style="color:#9a6a1c;height:106px"><use href="#t10-ganesha"/></svg>
      <p class="love reveal">With love, affection,<br>and best wishes,</p>
      <svg class="divider" aria-hidden="true"><use href="#t10-divider"/></svg>
      <h2 class="reveal">${esc(signature)}</h2>
      <svg class="divider" aria-hidden="true"><use href="#t10-divider"/></svg>
      <p class="wait reveal">We Can't Wait to Celebrate With You!</p>
      <div class="flora bl" aria-hidden="true"></div>
      <div class="flora br" aria-hidden="true"></div>
    </section>
  </main>

  <div id="fx" aria-hidden="true"></div>
  <audio class="t10-audio" preload="none" src="${esc(defaultMusic)}"></audio>
  <button id="music" class="t10-music" type="button" aria-label="Toggle music" aria-pressed="false" title="Toggle music">♫</button>
  <div id="toast" role="status" aria-live="polite"></div>
</div>`;
}

/* ---------- Procedural Canvas Artwork Painter (Deferred per Carousel Card) ---------- */
function createArtworkEngine(doc) {
  let w = 1;
  const rnd = () => (w = (w * 16807) % 2147483647) / 2147483647;
  const span = (a, b) => a + rnd() * (b - a);
  const TAU = Math.PI * 2;
  const mkCanvas = (width, height) => {
    const c = doc.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  };
  const lg = (ctx, x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  };
  const rg = (ctx, x, y, r0, r1, stops) => {
    const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  };
  const GOLD = [[0, '#6b4a15'], [0.22, '#c89b45'], [0.42, '#fff0b8'], [0.6, '#d3a64d'], [0.85, '#8d6423'], [1, '#c9a055']];
  const goldGrad = (ctx, x0, x1) => lg(ctx, x0, 0, x1, 0, GOLD);
  const ell = (ctx, x, y, rx, ry, fill, rot = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const drawPath = (ctx, d, fill, stroke, lw = 2) => {
    if (typeof Path2D === 'undefined') return null;
    const p = new Path2D(d);
    if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(p); }
    return p;
  };
  const sh = (ctx, blur, col = 'rgba(30,5,0,.45)', oy = 8) => { ctx.shadowColor = col; ctx.shadowBlur = blur; ctx.shadowOffsetY = oy; };
  const unsh = ctx => { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; };
  const sparkles = (ctx, count, rgb, top = 0, bot = 600) => {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const x = span(0, 720); const y = span(top, bot); const r = span(3, 22);
      ell(ctx, x, y, r, r, rg(ctx, x, y, 0, r, [[0, `rgba(${rgb},${span(0.15, 0.55)})`], [0.7, `rgba(${rgb},.12)`], [1, `rgba(${rgb},0)`]]));
    }
    ctx.restore();
  };
  const halo = (ctx, x, y, r, rgb, alpha = 0.8) => {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ell(ctx, x, y, r, r, rg(ctx, x, y, 0, r, [[0, `rgba(${rgb},${alpha})`], [1, `rgba(${rgb},0)`]]));
    ctx.restore();
  };
  const marigold = (ctx, x, y, r, hue = 36) => {
    ctx.save();
    sh(ctx, r * 0.45, 'rgba(40,10,0,.4)', r * 0.18);
    ell(ctx, x, y, r * 0.82, r * 0.82, `hsl(${hue - 8},92%,34%)`);
    unsh(ctx);
    for (let ring = 0; ring < 7; ring++) {
      const rr = r * (1 - ring * 0.135);
      const cnt = Math.max(7, Math.round(rr * 0.55));
      for (let i = 0; i < cnt; i++) {
        const ang = (i / cnt) * TAU + ring * 0.7 + span(-0.12, 0.12);
        const px = x + Math.cos(ang) * rr * 0.7;
        const py = y + Math.sin(ang) * rr * 0.7 * 0.94;
        const pr = r * 0.25 * (1 - ring * 0.07);
        const lum = 40 + ring * 3.4 + span(-5, 9) - Math.sin(ang) * 7;
        ell(ctx, px, py, pr * 1.15, pr * 0.82, rg(ctx, px - Math.cos(ang) * pr, py - Math.sin(ang) * pr, 0, pr * 2, [
          [0, `hsl(${hue - 9},95%,${lum - 17}%)`],
          [0.55, `hsl(${hue},98%,${lum}%)`],
          [1, `hsl(${hue + 9},100%,${Math.min(74, lum + 16)}%)`]
        ]), ang);
      }
    }
    ctx.restore();
  };
  const leaf = (ctx, x, y, len, rot, c1 = '#1e5b2a', c2 = '#6fa33c') => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    sh(ctx, 6, 'rgba(0,20,0,.35)', 3);
    if (typeof Path2D !== 'undefined') {
      const p = new Path2D(`M0 0C${len * 0.25} ${-len * 0.28} ${len * 0.7} ${-len * 0.22} ${len} 0C${len * 0.7} ${len * 0.22} ${len * 0.25} ${len * 0.28} 0 0Z`);
      ctx.fillStyle = lg(ctx, 0, -len * 0.2, 0, len * 0.2, [[0, c2], [0.5, c1], [1, c2]]);
      ctx.fill(p);
    }
    unsh(ctx);
    ctx.strokeStyle = 'rgba(255,245,180,.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(len * 0.92, 0);
    for (let t = 0.2; t < 0.8; t += 0.15) {
      ctx.moveTo(len * t, 0); ctx.lineTo(len * (t + 0.12), -len * 0.1);
      ctx.moveTo(len * t, 0); ctx.lineTo(len * (t + 0.12), len * 0.1);
    }
    ctx.stroke();
    ctx.restore();
  };
  const jasmine = (ctx, x, y, r) => {
    ctx.save();
    sh(ctx, 5, 'rgba(40,10,0,.35)', 3);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + span(0, 0.2);
      ell(ctx, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.3, rg(ctx, x, y, 0, r * 1.1, [[0, '#f4e3a8'], [0.45, '#fffdf4'], [1, '#e9dfc8']]), a);
      unsh(ctx);
    }
    ell(ctx, x, y, r * 0.16, r * 0.16, '#d99a18');
    ctx.restore();
  };
  const garland = (ctx, x0, y0, x1, y1, sag, r, hues = [36, 44]) => {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 1.15));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      marigold(ctx, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag, r, hues[i % hues.length]);
    }
  };
  const diya = (ctx, x, y, r) => {
    ctx.save();
    sh(ctx, 14);
    drawPath(ctx, `M${x - r} ${y}Q${x} ${y + r * 1.05} ${x + r} ${y}Q${x} ${y + r * 0.35} ${x - r} ${y}Z`, goldGrad(ctx, x - r, x + r));
    unsh(ctx);
    ell(ctx, x, y + r * 0.06, r * 0.82, r * 0.17, '#5a3207');
    halo(ctx, x, y - r * 0.7, r * 3, '255,170,60', 0.7);
    flame(ctx, x, y + r * 0.02, r * 0.95);
    ctx.restore();
  };
  const flame = (ctx, x, y, h) => {
    const rw = h * 0.36;
    [[1, 'rgba(255,100,10,.92)'], [0.72, '#ffb42a'], [0.42, '#fff4c0']].forEach(([s, col]) => {
      drawPath(ctx, `M${x} ${y - h * s * 1.25}C${x + rw * s * 0.3} ${y - h * s * 0.75} ${x + rw * s} ${y - h * s * 0.5} ${x + rw * s * 0.8} ${y - h * s * 0.2}C${x + rw * s * 0.6} ${y + h * 0.08} ${x - rw * s * 0.6} ${y + h * 0.08} ${x - rw * s * 0.8} ${y - h * s * 0.2}C${x - rw * s} ${y - h * s * 0.55} ${x - rw * s * 0.1} ${y - h * s * 0.7} ${x} ${y - h * s * 1.25}Z`, col);
    });
  };
  const floorBand = (ctx, top, c1, c2) => {
    ctx.fillStyle = lg(ctx, 0, top, 0, 600, [[0, c1], [1, c2]]);
    ctx.fillRect(0, top, 720, 600 - top);
    ctx.fillStyle = 'rgba(255,225,150,.55)';
    ctx.fillRect(0, top, 720, 2.5);
    halo(ctx, 360, top + 30, 260, '255,220,150', 0.28);
  };
  const mandala = (ctx, x, y, r, col) => {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.3;
    for (let ring = 0; ring < 3; ring++) {
      const cnt = [28, 18, 12][ring]; const rr = r * [1, 0.74, 0.46][ring];
      ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke();
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * TAU;
        ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * rr * 0.88, y + Math.sin(a) * rr * 0.88, rr * 0.16, rr * 0.075, a, 0, TAU); ctx.stroke();
      }
    }
    ctx.restore();
  };
  const archPath = (cx, top, width, bot) => {
    const hw = width / 2;
    return `M${cx - hw} ${bot}V${top + hw * 0.95}Q${cx - hw} ${top + hw * 0.62} ${cx - hw * 0.74} ${top + hw * 0.6}Q${cx - hw * 0.72} ${top + hw * 0.28} ${cx - hw * 0.42} ${top + hw * 0.28}Q${cx - hw * 0.16} ${top + hw * 0.24} ${cx} ${top}Q${cx + hw * 0.16} ${top + hw * 0.24} ${cx + hw * 0.42} ${top + hw * 0.28}Q${cx + hw * 0.72} ${top + hw * 0.28} ${cx + hw * 0.74} ${top + hw * 0.6}Q${cx + hw} ${top + hw * 0.62} ${cx + hw} ${top + hw * 0.95}V${bot}`;
  };
  const backdrop = (ctx, c1, c2, c3, ringCol) => {
    ctx.fillStyle = rg(ctx, 360, 228, 20, 576, [[0, c1], [0.55, c2], [1, c3]]);
    ctx.fillRect(0, 0, 720, 600);
    mandala(ctx, 360, 255, 235, ringCol);
    drawPath(ctx, archPath(360, 34, 520, 600), null, 'rgba(214,179,106,.85)', 7);
    drawPath(ctx, archPath(360, 52, 484, 600), null, 'rgba(255,232,170,.5)', 2);
  };
  const kalash = (ctx, x, y, s) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    for (let i = -3; i <= 3; i++) leaf(ctx, i * 9, -192, 100 - Math.abs(i) * 3, -Math.PI / 2 + i * 0.36);
    sh(ctx, 22);
    ell(ctx, 0, -244, 43, 51, rg(ctx, -14, -262, 4, 70, [[0, '#d9a15a'], [0.5, '#8f5320'], [1, '#3d1f08']]));
    unsh(ctx);
    sh(ctx, 26);
    drawPath(ctx, 'M-48 -188H48C42 -170 40 -158 46 -146C112 -122 112 -50 54 -24L50 -16H-50L-54 -24C-112 -50 -112 -122 -46 -146C-40 -158 -42 -170 -48 -188Z', lg(ctx, -100, 0, 100, 0, [[0, '#5d3a0c'], [0.18, '#b7812c'], [0.34, '#ffe9a6'], [0.5, '#e0ac48'], [0.78, '#8a5a17'], [0.93, '#d6a548'], [1, '#6b440f']]));
    unsh(ctx);
    drawPath(ctx, 'M-46 -16H46L60 0H-60Z', lg(ctx, -60, 0, 60, 0, GOLD));
    ctx.fillStyle = '#8c1024';
    ctx.font = 'bold 46px serif';
    ctx.textAlign = 'center';
    ctx.fillText('श्री', 0, -70);
    ctx.restore();
  };
  const thali = (ctx, x, y, r) => {
    sh(ctx, 18);
    ell(ctx, x, y, r, r * 0.24, goldGrad(ctx, x - r, x + r));
    unsh(ctx);
    ell(ctx, x, y - 3, r * 0.86, r * 0.19, lg(ctx, 0, y - r * 0.2, 0, y + r * 0.2, [[0, '#7d5518'], [1, '#e8c370']]));
  };
  const pillar = (ctx, x, y0, y1, width) => {
    ctx.save();
    sh(ctx, 16);
    ctx.fillStyle = goldGrad(ctx, x - width / 2, x + width / 2);
    ctx.fillRect(x - width / 2, y0, width, y1 - y0);
    ctx.fillRect(x - width * 0.9, y0, width * 1.8, 16);
    ctx.fillRect(x - width, y1 - 20, width * 2, 20);
    unsh(ctx);
    ctx.restore();
  };

  const PAINTERS = {
    mata(ctx) {
      backdrop(ctx, '#f7e7c6', '#d9bb88', '#8d6a43', 'rgba(255,248,225,.4)');
      garland(ctx, -10, 28, 360, 28, 85, 17, [36, 46]);
      garland(ctx, 360, 28, 730, 28, 85, 17, [36, 46]);
      floorBand(ctx, 470, '#9c7448', '#4e3118');
      thali(ctx, 360, 505, 215);
      kalash(ctx, 360, 497, 1.28);
      diya(ctx, 170, 478, 38);
      diya(ctx, 550, 478, 38);
      [[70, 545, 34], [128, 572, 28], [650, 545, 34], [590, 572, 28]].forEach(o => marigold(ctx, o[0], o[1], o[2], 36));
      [[215, 560], [505, 556], [300, 578], [425, 580]].forEach(o => jasmine(ctx, o[0], o[1], 17));
      sparkles(ctx, 30, '255,230,170');
    },
    haldi(ctx) {
      backdrop(ctx, '#fff3ad', '#f3bd26', '#a86200', 'rgba(255,255,220,.55)');
      garland(ctx, 40, 40, 680, 40, 95, 21, [46, 33]);
      floorBand(ctx, 462, '#c77d0d', '#6c3a02');
      thali(ctx, 360, 515, 235);
      for (const [bx, by, br] of [[360, 430, 105], [190, 490, 62], [535, 490, 62]]) {
        sh(ctx, 20);
        drawPath(ctx, `M${bx - br} ${by}C${bx - br * 0.9} ${by + br * 0.95} ${bx + br * 0.9} ${by + br * 0.95} ${bx + br} ${by}Z`, goldGrad(ctx, bx - br, bx + br));
        unsh(ctx);
        ell(ctx, bx, by, br * 0.85, br * 0.24, '#ffd22e');
      }
      for (let i = 0; i < 12; i++) leaf(ctx, i < 6 ? span(0, 150) : span(560, 720), span(450, 590), span(60, 95), span(0, TAU));
      [[55, 520, 56, 36], [665, 520, 56, 36], [268, 565, 30, 30], [450, 566, 30, 48]].forEach(o => marigold(ctx, ...o));
      sparkles(ctx, 40, '255,250,200');
    },
    mehendi(ctx) {
      backdrop(ctx, '#d9e8b0', '#5c8a3c', '#123a1d', 'rgba(240,255,200,.38)');
      for (let i = 0; i < 56; i++) leaf(ctx, i % 2 ? span(640, 740) : span(-20, 80), span(0, 600), span(55, 110), i % 2 ? span(2.2, 4.1) : span(-1, 1), '#0f3f1c', '#4f8a30');
      garland(ctx, 70, 30, 650, 30, 48, 10, [46]);
      for (const [px, py, rot] of [[255, 315, 0.2], [465, 315, -0.2]]) {
        ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
        sh(ctx, 20, 'rgba(0,25,5,.45)', 10);
        ell(ctx, 0, 20, 64, 96, lg(ctx, -60, -80, 60, 120, [[0, '#f0c39b'], [0.5, '#dda477'], [1, '#b9784f']]));
        unsh(ctx);
        mandala(ctx, 0, 20, 42, '#5b1d0c');
        ctx.restore();
      }
      [[80, 545], [640, 545], [360, 566]].forEach(([x, y]) => jasmine(ctx, x, y, 32));
      sparkles(ctx, 35, '230,255,170');
    },
    sangeet(ctx) {
      ctx.fillStyle = rg(ctx, 360, 250, 10, 520, [[0, '#e56ab8'], [0.35, '#8d2a8e'], [0.75, '#3a1156'], [1, '#170526']]);
      ctx.fillRect(0, 0, 720, 600);
      mandala(ctx, 360, 235, 250, 'rgba(255,190,240,.28)');
      drawPath(ctx, archPath(360, 30, 540, 600), null, 'rgba(240,196,110,.9)', 6);
      for (let i = 0; i < 32; i++) {
        const t = i / 31; const lx = 30 + t * 660; const ly = 24 + Math.sin(t * Math.PI * 3) ** 2 * 34;
        halo(ctx, lx, ly, 16, '255,215,140', 1);
        ell(ctx, lx, ly, 3.4, 3.4, '#fff3d0');
      }
      floorBand(ctx, 470, '#51124f', '#14031f');
      halo(ctx, 360, 475, 280, '255,100,200', 0.45);
      // Dholak drum
      ctx.save(); ctx.translate(360, 485); ctx.rotate(-0.12);
      sh(ctx, 22);
      drawPath(ctx, 'M-90 -55Q0 -78 90 -55V55Q0 78 -90 55Z', lg(ctx, 0, -70, 0, 70, [[0, '#3a0818'], [0.3, '#c2385c'], [0.6, '#7d1535'], [1, '#2a0410']]));
      unsh(ctx);
      ell(ctx, -90, 0, 18, 52, goldGrad(ctx, -110, -70));
      ell(ctx, 90, 0, 18, 52, goldGrad(ctx, 70, 110));
      ctx.restore();
      ctx.fillStyle = 'rgba(255,224,160,.85)';
      [[120, 190, 46], [590, 160, 56], [160, 300, 32], [575, 300, 36], [360, 110, 34]].forEach(([nx, ny, sz]) => {
        ctx.font = `${sz}px serif`;
        ctx.fillText(sz % 4 ? '♫' : '♪', nx, ny);
      });
      sparkles(ctx, 60, '255,170,240');
    },
    pheras(ctx) {
      ctx.fillStyle = rg(ctx, 360, 330, 20, 520, [[0, '#ffb45a'], [0.22, '#c0332c'], [0.65, '#640d1d'], [1, '#25030a']]);
      ctx.fillRect(0, 0, 720, 600);
      mandala(ctx, 360, 300, 290, 'rgba(255,200,120,.2)');
      floorBand(ctx, 468, '#7c1420', '#2a0208');
      pillar(ctx, 142, 168, 500, 34);
      pillar(ctx, 578, 168, 500, 34);
      drawPath(ctx, 'M360 28C372 70 470 70 512 112Q552 128 590 164H130Q168 128 208 112C250 70 348 70 360 28Z', lg(ctx, 0, 28, 0, 170, [[0, '#d8354a'], [0.55, '#970f28'], [1, '#5e0616']]), '#e8c46c', 4);
      garland(ctx, 150, 196, 360, 196, 72, 12, [8, 40]);
      garland(ctx, 360, 196, 570, 196, 72, 12, [8, 40]);
      sh(ctx, 20);
      drawPath(ctx, 'M285 470H435L418 515H302Z', lg(ctx, 285, 0, 435, 0, [[0, '#5b1d0c'], [0.4, '#c1673a'], [1, '#4a1507']]), '#e8c46c', 3);
      drawPath(ctx, 'M270 455H450L440 474H280Z', goldGrad(ctx, 270, 450));
      unsh(ctx);
      halo(ctx, 360, 415, 230, '255,150,40', 0.85);
      flame(ctx, 335, 462, 62);
      flame(ctx, 388, 462, 70);
      flame(ctx, 360, 462, 108);
      diya(ctx, 215, 520, 24);
      diya(ctx, 505, 520, 24);
      sparkles(ctx, 35, '255,200,110');
    },
    reception(ctx) {
      ctx.fillStyle = lg(ctx, 0, 0, 0, 600, [[0, '#2c1a12'], [0.4, '#8a653c'], [0.75, '#e6cb97'], [1, '#8d6a42']]);
      ctx.fillRect(0, 0, 720, 600);
      [[130, 150, 150], [360, 110, 220], [590, 150, 150]].forEach(([ax, ay, aw]) => {
        const d = archPath(ax, ay, aw, 430);
        drawPath(ctx, `${d}Z`, lg(ctx, 0, ay, 0, 430, [[0, '#ffeec4'], [1, '#e2ad62']]), '#8b6328', 10);
        drawPath(ctx, d, null, '#ffe7ae', 3);
      });
      [38, 245, 475, 682].forEach(px => pillar(ctx, px, 120, 438, 26));
      floorBand(ctx, 438, '#d9bd8b', '#6d4c2b');
      halo(ctx, 360, 110, 190, '255,230,170', 0.75);
      diya(ctx, 130, 505, 28);
      diya(ctx, 590, 505, 28);
      sparkles(ctx, 70, '255,236,185');
    }
  };

  function makeRodUrl() {
    const c = mkCanvas(1200, 150);
    const ctx = c.getContext?.('2d');
    if (!ctx) return '';
    const r = 75;
    const bar = (x0, x1, hr, stops) => {
      ctx.fillStyle = lg(ctx, 0, r - hr, 0, r + hr, stops);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x0, r - hr, x1 - x0, hr * 2, 6);
      else ctx.rect(x0, r - hr, x1 - x0, hr * 2);
      ctx.fill();
    };
    const stops = [[0, '#6d4a14'], [0.18, '#d9ad54'], [0.32, '#fff2bd'], [0.55, '#c8973d'], [0.85, '#75501a'], [1, '#b58a3c']];
    sh(ctx, 16, 'rgba(70,35,0,.4)', 10);
    bar(112, 1088, 44, [[0, '#b98f55'], [0.16, '#f3dcae'], [0.34, '#fff6dc'], [0.62, '#e9ca95'], [0.88, '#b48a50'], [1, '#d2ac72']]);
    unsh(ctx);
    for (const side of [0, 1]) {
      ctx.save();
      if (side) { ctx.translate(1200, 0); ctx.scale(-1, 1); }
      bar(100, 132, 52, stops);
      bar(84, 102, 40, stops);
      bar(66, 86, 55, stops);
      bar(44, 68, 32, stops);
      ell(ctx, 36, r, 24, 36, rg(ctx, 28, r - 14, 2, 46, [[0, '#fff4c4'], [0.4, '#d5a648'], [1, '#5e3d0e']]));
      ell(ctx, 12, r, 10, 13, rg(ctx, 9, r - 5, 1, 15, [[0, '#fff4c4'], [0.5, '#c89a40'], [1, '#5e3d0e']]));
      ctx.restore();
    }
    return c.toDataURL?.() || '';
  }

  function makeTasselUrl() {
    const c = mkCanvas(220, 560);
    const ctx = c.getContext?.('2d');
    if (!ctx) return '';
    const cx = 110;
    ctx.strokeStyle = '#b98d3d'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, 90); ctx.stroke();
    for (const [cy, rx, ry] of [[66, 15, 13], [112, 33, 32], [150, 20, 10]]) {
      ell(ctx, cx, cy, rx, ry, rg(ctx, cx - rx * 0.35, cy - ry * 0.4, 2, rx * 1.5, [[0, '#fff6cb'], [0.35, '#e2b552'], [0.75, '#9a6d20'], [1, '#c99b45']]));
    }
    for (let i = 0; i < 420; i++) {
      const f = rnd();
      const x0 = cx + (f - 0.5) * 54;
      const x1 = cx + (f - 0.5) * 132 + span(-7, 7);
      const y1 = span(470, 540) - Math.abs(f - 0.5) * 20;
      ctx.strokeStyle = `hsl(${span(343, 354)},${span(68, 86)}%,${8 + (1 - Math.abs(f - 0.5) * 1.5) * 18}%)`;
      ctx.lineWidth = span(1.3, 2.7);
      ctx.beginPath(); ctx.moveTo(x0, 196);
      ctx.bezierCurveTo(x0 + (f - 0.5) * 40, 280, x1 - (f - 0.5) * 14, 380, x1, y1);
      ctx.stroke();
    }
    drawPath(ctx, 'M80 158Q110 146 140 158L145 204Q110 216 75 204Z', lg(ctx, 75, 0, 145, 0, [[0, '#3d0511'], [0.35, '#b5223d'], [0.7, '#6c0b1f'], [1, '#2f030c']]));
    return c.toDataURL?.() || '';
  }

  return {
    event(type) {
      if (!PAINTERS[type]) return null;
      w = 11 + type.length * 977;
      const c = mkCanvas(576, 480);
      const ctx = c.getContext?.('2d');
      if (!ctx) return null;
      ctx.scale?.(0.8, 0.8);
      PAINTERS[type](ctx);
      return c;
    },
    hardware(rootEl) {
      w = 5;
      const rodUrl = makeRodUrl();
      const tasselUrl = makeTasselUrl();
      if (rodUrl) rootEl?.style?.setProperty?.('--rod-img', `url(${rodUrl})`);
      if (tasselUrl) rootEl?.style?.setProperty?.('--tassel', `url(${tasselUrl})`);
    }
  };
}

/* ---------- Interactive Mount ---------- */
/** Mount Template 10 interactive book gate, tassel scroll, 3D carousels, countdown, and cleanup. */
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

  /* 1. Batched single-pass name fit */
  function fitNames() {
    const els = $$('.t10-fit').filter(el => el && el.style);
    if (!els.length) return;
    for (const el of els) el.style.fontSize = '';
    const updates = [];
    for (const el of els) {
      const mw = el.parentElement?.clientWidth || 260;
      const sw = el.scrollWidth;
      if (sw > mw && mw > 0) {
        const s = win && typeof win.getComputedStyle === 'function' ? parseFloat(win.getComputedStyle(el).fontSize || '24') : 24;
        updates.push({ el, next: Math.max(12, s * (mw / sw) * 0.94) });
      }
    }
    for (const u of updates) u.el.style.fontSize = `${u.next}px`;
  }
  on(win, 'resize', fitNames);
  if (doc?.fonts?.ready && typeof doc.fonts.ready.then === 'function') {
    doc.fonts.ready.then(fitNames).catch(() => {});
  }
  later(fitNames, 40);

  /* 2. Toast & Petal Shower */
  const toastEl = $('#toast');
  const fxLayer = $('#fx');
  let toastTid = 0;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList?.add('show');
    clearTimeout(toastTid);
    toastTid = later(() => toastEl.classList?.remove('show'), 2800);
  }
  function makePetal(target, { delay = 0, duration = 6, left = Math.random() * 100, size = 16 + Math.random() * 16 } = {}) {
    if (!target || !doc?.createElement) return null;
    const p = doc.createElement('i');
    p.className = `petal p${(Math.random() * 3) | 0}`;
    p.style.cssText = `left:${left}%;width:${size}px;height:${size * 0.62}px;animation-duration:${duration}s;animation-delay:${delay}s;--dx:${(Math.random() - 0.5) * 140}px;--rot:${(Math.random() - 0.5) * 600}deg`;
    target.appendChild(p);
    return p;
  }
  function petalShower(count) {
    if (reduceMotion || !fxLayer) return;
    for (let i = 0; i < count; i++) {
      const p = makePetal(fxLayer, { delay: Math.random() * 1.4, duration: 3.6 + Math.random() * 2.6 });
      if (p) on(p, 'animationend', () => p.remove?.());
    }
  }

  /* 3. Music (integrates with global dock player; standalone fallback) */
  const musicBtn = $('#music') || $('.t10-music');
  const audioEl = $('.t10-audio') || (typeof Audio !== 'undefined' ? new Audio(host.dataset?.music || 'invitation.mp3') : null);
  if (audioEl) {
    audioEl.loop = true;
    if (win && win.__t10Audio && win.__t10Audio !== audioEl) {
      try { win.__t10Audio.pause(); } catch {}
    }
    if (win) win.__t10Audio = audioEl;
  }
  const setMusicUI = playing => {
    if (!musicBtn) return;
    musicBtn.setAttribute?.('aria-pressed', String(playing));
    musicBtn.classList?.toggle('t10-playing', playing);
    musicBtn.textContent = playing ? '♪' : '♫';
  };
  on(musicBtn, 'click', () => {
    if (win && typeof win.__isWeddingMusicPlaying === 'function' && typeof win.__startWeddingMusic === 'function' && typeof win.__stopWeddingMusic === 'function') {
      if (win.__isWeddingMusicPlaying()) { win.__stopWeddingMusic(); setMusicUI(false); }
      else { win.__startWeddingMusic(true); setMusicUI(true); }
      return;
    }
    if (!audioEl) return;
    if (audioEl.paused) audioEl.play().then(() => setMusicUI(true)).catch(() => showToast('Tap music to play.'));
    else { audioEl.pause(); setMusicUI(false); }
  });
  if (audioEl) {
    on(audioEl, 'ended', () => setMusicUI(false));
    undo.push(() => {
      try { audioEl.pause(); } catch {}
      setMusicUI(false);
      if (win && win.__t10Audio === audioEl) win.__t10Audio = null;
    });
  }

  /* 4. Front Book Cover Gate (.t10-gate) */
  const gate = $('.t10-gate') || $('#book');
  const openTriggers = $$('[data-open]');
  let bookOpened = false;

  function openBook() {
    if (bookOpened || !gate) return;
    bookOpened = true;
    gate.classList?.add('open', 't10-open');

    if (win) {
      if (typeof win.__startWeddingMusic === 'function') {
        try { win.__startWeddingMusic(true); setMusicUI(true); } catch {}
      } else if (audioEl && audioEl.paused) {
        audioEl.play().then(() => setMusicUI(true)).catch(() => {});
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
    later(() => petalShower(16), 700 * durScale);
    later(() => {
      gate.classList?.add('gone');
      host.classList?.remove('t10-locked');
    }, 2500 * durScale);
    later(() => { if (gate) gate.hidden = true; }, 2500 * durScale + 950);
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

  /* 5. Defer Offscreen Canvas Hardware Painting & Stagger Event Cards */
  const artEngine = doc?.createElement ? createArtworkEngine(doc) : null;
  if (artEngine) {
    later(() => artEngine.hardware(host), 60);
    const evArts = $$('#evc .art').filter(el => el.dataset?.art);
    const evSection = $('#events');
    let artPainted = false;
    const paintAllArts = () => {
      if (artPainted || !evArts.length) return;
      artPainted = true;
      const order = [0, 1, evArts.length - 1, 2, evArts.length - 2, 3, 4, 5]
        .filter((idx, k, arr) => idx >= 0 && idx < evArts.length && arr.indexOf(idx) === k);
      const step = () => {
        const idx = order.shift();
        if (idx === undefined) return;
        const c = artEngine.event(evArts[idx].dataset.art);
        if (c) evArts[idx].appendChild?.(c);
        later(step, 30);
      };
      step();
    };
    if (typeof IntersectionObserver !== 'undefined' && evSection && evArts.length) {
      const ioArt = new IntersectionObserver(entries => {
        if (entries[0]?.isIntersecting) { paintAllArts(); ioArt.disconnect(); }
      }, { rootMargin: '120% 0px' });
      ioArt.observe(evSection);
      undo.push(() => ioArt.disconnect());
    } else {
      paintAllArts();
    }
  }

  /* 6. Tassel-Pull Scroll Mechanics */
  const muhurat = $('#muhurat');
  const scrollWrap = $('#scroll');
  const tassel = $('#tassel');
  const parch = $('#parch');
  if (muhurat && scrollWrap && tassel && parch) {
    let p = 0; let dragging = false; let sy = 0; let sp = 0; let maxMove = 0; let raf = 0; let revealed = false; let hVal = 430;
    const measureScroll = () => {
      if (!parch.style) return;
      parch.style.height = 'auto';
      hVal = Math.max(396, (parch.scrollHeight || 410) + 20);
      parch.style.height = '';
      scrollWrap.style?.setProperty?.('--h', `${hVal}px`);
    };
    const setProg = v => {
      p = v;
      scrollWrap.style?.setProperty?.('--p', v.toFixed(4));
    };
    const animateProg = (to, ms, done) => {
      if (raf) cancelAnimationFrame(raf);
      const from = p; const t0 = performance.now();
      const tick = now => {
        const u = clamp((now - t0) / Math.max(1, ms), 0, 1);
        const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        setProg(from + (to - from) * ease);
        if (u < 1) { raf = requestAnimationFrame(tick); rafs.add(raf); }
        else done?.();
      };
      raf = requestAnimationFrame(tick);
      rafs.add(raf);
    };
    const revealScroll = () => {
      if (revealed) return;
      revealed = true;
      tassel.setAttribute?.('aria-expanded', 'true');
      animateProg(1, reduceMotion ? 1 : 500 + 1100 * (1 - p), () => {
        muhurat.classList?.add('revealed');
        petalShower(22);
      });
    };
    on(tassel, 'pointerdown', e => {
      if (revealed) return;
      dragging = true; maxMove = 0; sy = e.clientY || 0; sp = p;
      if (raf) cancelAnimationFrame(raf);
      tassel.setPointerCapture?.(e.pointerId);
    });
    on(tassel, 'pointermove', e => {
      if (!dragging) return;
      const dy = (e.clientY || 0) - sy;
      maxMove = Math.max(maxMove, Math.abs(dy));
      if (maxMove > 5) muhurat.classList?.add('dragging');
      setProg(clamp(sp + dy / hVal, 0, 1));
    });
    const endDrag = e => {
      if (!dragging) return;
      dragging = false;
      muhurat.classList?.remove('dragging');
      if ((maxMove <= 5 && e.type === 'pointerup') || p > 0.22) revealScroll();
      else animateProg(0, 400);
    };
    on(tassel, 'pointerup', endDrag);
    on(tassel, 'pointercancel', endDrag);
    on(tassel, 'click', () => { if (!dragging && maxMove <= 5) revealScroll(); });
    on(tassel, 'keydown', e => { if (e && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault?.(); revealScroll(); } });
    on(win, 'resize', measureScroll);
    doc?.fonts?.ready?.then?.(measureScroll)?.catch?.(() => {});
    later(measureScroll, 60);
  }

  /* 7. Live Countdown */
  const rawWhen = host.dataset?.when ?? host.getAttribute?.('data-when');
  const targetWhen = Number(rawWhen);
  const cdNodes = { d: $('#t10CdD'), h: $('#t10CdH'), m: $('#t10CdM'), s: $('#t10CdS') };
  const countBox = $('#count');
  if (targetWhen && !Number.isNaN(targetWhen)) {
    const tick = () => {
      const rem = Math.max(0, targetWhen - Date.now());
      const s = Math.floor(rem / 1000);
      if (cdNodes.d) cdNodes.d.textContent = pad(Math.floor(s / 86400));
      if (cdNodes.h) cdNodes.h.textContent = pad(Math.floor(s / 3600) % 24);
      if (cdNodes.m) cdNodes.m.textContent = pad(Math.floor(s / 60) % 60);
      if (cdNodes.s) cdNodes.s.textContent = pad(s % 60);
      if (rem === 0 && countBox && countBox.innerHTML !== undefined) {
        countBox.innerHTML = '<p class="sub">The celebration has begun!</p>';
      }
    };
    tick();
    intervals.push(setInterval(tick, 1000));
  }

  /* 8. 3D Carousel Helper (Shared by Festivities & Story) */
  function setupCarousel(el) {
    if (!el) return;
    const slides = $$('.slide', el);
    const navEl = $('.nav', el);
    if (!slides.length || !navEl) return;
    const len = slides.length;
    let cur = 0; let sx = 0; let sy = 0; let dx = 0; let drag = false; let axis = null; let wheelLock = false; let wheelTid = 0;

    const arrowBtn = (dir, label, dPath) => `<button type="button" class="arr" data-dir="${dir}" aria-label="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${dPath}"/></svg></button>`;
    navEl.innerHTML = `${arrowBtn(-1, 'Previous', 'M15 5l-7 7 7 7')}<div class="dots">${slides.map((_, i) => `<button type="button" aria-label="Slide ${i + 1} of ${len}" data-i="${i}"></button>`).join('')}</div>${arrowBtn(1, 'Next', 'M9 5l7 7-7 7')}`;
    const dotBtns = $$('.dots button', navEl);

    const wrapDelta = (a, b) => {
      let d = (((a - b) % len) + len) % len;
      if (d > len / 2) d -= len;
      return d;
    };
    const layout = (offset = 0) => {
      const cw = slides[0].offsetWidth || 280;
      const base = cur + offset;
      slides.forEach((s, idx) => {
        const d = wrapDelta(idx, base);
        const ad = Math.abs(d);
        const xd = clamp(d, -2, 2);
        const jump = s._prevD !== undefined && Math.abs(d - s._prevD) > len / 2;
        if (s.style) {
          s.style.transition = jump ? 'none' : '';
          s.style.transform = `translate3d(${xd * cw * 0.78}px,0,${-Math.min(ad, 2) * 150}px) rotateY(${clamp(-d, -1, 1) * 30}deg)`;
          s.style.opacity = ad > 1.6 ? '0' : '1';
          s.style.visibility = ad > 2.2 ? 'hidden' : 'visible';
          s.style.zIndex = String(100 - Math.round(ad * 10));
          s.style.setProperty?.('--dim', String(Math.min(ad, 1) * 0.42));
        }
        s.setAttribute?.('aria-hidden', String(Math.round(ad) !== 0));
        s._prevD = d;
      });
      const activeIdx = ((Math.round(cur) % len) + len) % len;
      dotBtns.forEach((b, i) => b.setAttribute?.('aria-current', String(i === activeIdx)));
    };
    const step = delta => { cur = (((cur + delta) % len) + len) % len; layout(); };

    on(el, 'pointerdown', e => {
      if (e.target?.closest?.('.nav') || (e.button || 0) > 0) return;
      drag = true; axis = null; dx = 0; sx = e.clientX || 0; sy = e.clientY || 0;
    });
    on(el, 'pointermove', e => {
      if (!drag) return;
      dx = (e.clientX || 0) - sx;
      const dy = (e.clientY || 0) - sy;
      if (!axis && Math.hypot(dx, dy) > 7) {
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (axis === 'x') { el.setPointerCapture?.(e.pointerId); el.classList?.add('dragging-c'); }
      }
      if (axis === 'x') layout(clamp(-dx / (slides[0].offsetWidth || 280), -0.9, 0.9));
    });
    const endPtr = e => {
      if (!drag) return;
      drag = false; el.classList?.remove('dragging-c');
      if (axis === 'x') {
        step(e.type !== 'pointercancel' && Math.abs(dx) > 40 ? (dx < 0 ? 1 : -1) : 0);
        return;
      }
      if (!axis && e.type === 'pointerup' && !e.target?.closest?.('.nav')) {
        const rect = el.getBoundingClientRect?.();
        if (rect) {
          const off = (e.clientX || 0) - (rect.left + rect.width / 2);
          if (Math.abs(off) > (slides[0].offsetWidth || 280) / 2) step(off > 0 ? 1 : -1);
        }
      }
    };
    on(el, 'pointerup', endPtr);
    on(el, 'pointercancel', endPtr);
    on(el, 'wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault?.();
      clearTimeout(wheelTid);
      wheelTid = later(() => { wheelLock = false; }, 180);
      if (!wheelLock && Math.abs(e.deltaX) > 12) { wheelLock = true; step(e.deltaX > 0 ? 1 : -1); }
    }, { passive: false });
    on(navEl, 'click', e => {
      const btn = e.target?.closest?.('button');
      if (!btn) return;
      if (btn.dataset?.dir) step(+btn.dataset.dir);
      else if (btn.dataset?.i !== undefined) step(wrapDelta(+btn.dataset.i, cur));
    });
    on(el, 'keydown', e => {
      if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    });
    on(win, 'resize', () => layout());
    layout();
  }
  setupCarousel($('#evc'));
  setupCarousel($('#stc'));

  /* 9. Sections Reveal, Closing Petals & Reception Sparkles */
  const secs = $$('.sec');
  if (typeof IntersectionObserver !== 'undefined' && secs.length) {
    const ioSec = new IntersectionObserver(entries => {
      entries.forEach(e => {
        e.target.classList?.toggle('live', e.isIntersecting);
        if (e.isIntersecting) e.target.classList?.add('seen');
      });
    }, { threshold: 0.12 });
    secs.forEach(s => ioSec.observe(s));
    undo.push(() => ioSec.disconnect());
  } else {
    secs.forEach(s => s.classList?.add('live', 'seen'));
  }

  const closingPetals = $('#closingPetals');
  if (closingPetals && !reduceMotion) {
    for (let i = 0; i < 9; i++) {
      makePetal(closingPetals, { delay: -Math.random() * 12, duration: 9 + Math.random() * 6, left: 5 + i * 10 });
    }
  }
  const rframe = $('#rframe');
  if (rframe && doc?.createElement) {
    [[12, 30], [84, 18], [70, 9], [8, 62], [91, 55], [20, 86], [40, 6], [93, 78], [62, 93], [6, 45]].forEach(([x, y], i) => {
      const sp = doc.createElement('i');
      sp.className = 'spark';
      sp.style.cssText = `left:${x}%;top:${y}%;animation-delay:${(-i * 0.47).toFixed(2)}s`;
      rframe.appendChild(sp);
    });
  }

  /* 10. Buttons: Calendar (.ics), Copy Address, Go-To Section, RSVP Modal */
  const calBtn = $('#calendar');
  on(calBtn, 'click', () => {
    if (!targetWhen || Number.isNaN(targetWhen)) {
      showToast('The wedding date will be announced soon.');
      return;
    }
    const fmtUtc = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const escIcs = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const st = new Date(targetWhen);
    const en = new Date(targetWhen + 3 * 3600000);
    const coupleStr = host.dataset?.couple || 'Wedding';
    const vName = host.dataset?.venue || '';
    const vAddr = host.dataset?.address || '';
    const locStr = [vName, vAddr].filter(Boolean).join(', ');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MyInvito//Wedding Invitation//EN', 'BEGIN:VEVENT',
      `UID:${fmtUtc(st)}@myinvito`, `DTSTAMP:${fmtUtc(new Date())}`, `DTSTART:${fmtUtc(st)}`, `DTEND:${fmtUtc(en)}`,
      `SUMMARY:${escIcs(`Wedding of ${coupleStr}`)}`,
      locStr ? `LOCATION:${escIcs(locStr)}` : null,
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${escIcs(`Wedding of ${coupleStr}`)}`, 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].filter(Boolean).join('\r\n') + '\r\n';
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
      const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      const a = Object.assign(doc.createElement('a'), { href: url, download: `${coupleStr.replace(/[^a-z0-9]+/gi, '-')}-Wedding.ics` });
      doc.body?.appendChild?.(a);
      a.click?.();
      a.remove?.();
      later(() => URL.revokeObjectURL(url), 4000);
      showToast('Calendar file ready. Open it to save the date.');
    }
  });

  const copyBtn = $('#copy');
  on(copyBtn, 'click', async () => {
    const text = [host.dataset?.venue, host.dataset?.address].filter(Boolean).join(', ');
    let ok = false;
    try {
      if (win?.navigator?.clipboard?.writeText) { await win.navigator.clipboard.writeText(text); ok = true; }
    } catch {}
    if (!ok && doc?.createElement && doc?.execCommand) {
      const ta = doc.createElement('textarea');
      ta.value = text; ta.readOnly = true; ta.style.cssText = 'position:fixed;opacity:0';
      doc.body?.appendChild?.(ta);
      ta.select?.();
      try { ok = doc.execCommand('copy'); } catch {}
      ta.remove?.();
    }
    showToast(ok ? 'Address copied' : `Address: ${text}`);
  });

  $$('[data-go]').forEach(btn => {
    on(btn, 'click', () => {
      const target = $(`#${btn.dataset.go}`);
      target?.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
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
    rafs.forEach(id => { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); });
    rafs.clear();
    timers.forEach(clearTimeout);
    intervals.forEach(clearInterval);
    undo.forEach(fn => fn());
    host.classList?.remove('t10-js', 't10-locked');
    delete host._t10Cleanup;
  };
  host._t10Cleanup = cleanup;
  return cleanup;
}
