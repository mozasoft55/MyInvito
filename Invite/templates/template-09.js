/* ==========================================================================
   Template 09 — Royal Navy, Gold & Parchment Brooch-Ribbon Wedding Invitation
   Contract:
     export default function render({ guest, wedding, events }) -> html string
     export function mount(root, { guest, wedding, events }) -> cleanup()
   ========================================================================== */
import { PRIME_FOOTER_CSS, renderPrimeFooter } from './promo-footer.js';
import { getCoupleNameAttrs, fitCoupleNames } from './couple-layout.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const clean = v => String(v ?? '').trim();

const safeUrl = u => (/^https?:\/\//i.test(clean(u)) ? esc(clean(u)) : '');
const safeAudioUrl = u => {
  const s = clean(u);
  if (!s || /^(javascript|vbscript):/i.test(s)) return '';
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|data:audio\/|music\/|user-music\/|[a-z0-9_.-]+\.mp3)/i.test(s)) return esc(s);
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
const MONTHS_UP = MONTHS.map(m => m.toUpperCase());
const DAYS_UP = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&family=Great+Vibes&display=swap';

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

const weekdayUp = p => DAYS_UP[new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay()];
const shortDate = p => `${pad(p.d)} ${MONTHS[p.mo - 1].slice(0, 3)} ${p.y}`;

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
  { re: /haldi|ubtan|pithi|gaye\s*holud/i, src: './assets/template-06-gaye-holud.webp', icon: '🌼' },
  { re: /mehdi|mehendi|mehndi|henna/i, src: './assets/template-06-mehendi.webp', icon: '🌿' },
  { re: /milad/i, src: './assets/template-06-milad-sharif.webp', icon: '🌙' },
  { re: /sangeet|cocktail|music|garba|dandiya/i, src: './assets/template-06-sangeet.webp', icon: '🎶' },
  { re: /baraat|barat|procession/i, src: './assets/baraat.webp', icon: '🐎' },
  { re: /jaimala|varmala|engagement|sagai|tilak|ring|ashirbad/i, src: './assets/template-06-jaimala.webp', icon: '💐' },
  { re: /phere|pheras|nikah|wedding|vivah|shaadi|biye|ceremony|saptapadi/i, src: './assets/template-06-phere.webp', icon: '🔥' },
  { re: /reception|walima|dinner|boubhat|aashirbaad|aashirvad|blessing/i, src: './assets/template-06-reception.webp', icon: '✨' }
];
const eventArtOf = name => EVENT_ART.find(k => k.re.test(clean(name))) || { src: './assets/template-06-shubho-bibaho.webp', icon: '✦' };

const PCS = [
  ['E', [[182, 579], [174, 588], [169, 623], [140, 634], [117, 656], [107, 675], [102, 705], [91, 701], [75, 715], [24, 737], [28, 747], [47, 749], [50, 892], [59, 898], [72, 892], [72, 811], [84, 814], [73, 902], [77, 931], [70, 944], [60, 936], [49, 942], [53, 960], [49, 972], [55, 977], [40, 1013], [39, 1031], [63, 1071], [73, 1078], [83, 1074], [86, 1081], [77, 1087], [77, 1095], [87, 1102], [90, 1120], [79, 1116], [70, 1122], [70, 1147], [79, 1153], [72, 1161], [75, 1175], [89, 1181], [91, 1190], [100, 1196], [185, 1195], [188, 1213], [180, 1232], [201, 1244], [226, 1231], [228, 1147], [231, 1174], [238, 1182], [233, 1191], [237, 1240], [247, 1265], [260, 1274], [272, 1260], [280, 1265], [293, 1263], [288, 1271], [291, 1291], [317, 1320], [331, 1327], [344, 1320], [349, 1299], [382, 1240], [388, 1222], [389, 1183], [373, 1142], [336, 1091], [321, 1040], [324, 1029], [280, 835], [284, 831], [318, 857], [350, 895], [364, 890], [363, 873], [333, 769], [293, 695], [308, 679], [275, 659], [264, 638], [246, 624], [221, 588]]],
  ['F', [[140, 1555], [142, 1571], [155, 1587], [169, 1589], [170, 1596], [180, 1603], [193, 1599], [212, 1612], [221, 1608], [243, 1633], [255, 1626], [279, 1637], [299, 1623], [321, 1624], [330, 1618], [326, 1590], [308, 1569], [264, 1557], [229, 1563], [213, 1555], [194, 1564], [164, 1546]]],
  ['F', [[602, 1472], [594, 1493], [609, 1497], [610, 1507], [619, 1513], [649, 1484], [649, 1476], [640, 1470], [624, 1479], [609, 1470]]],
  ['F', [[674, 1443], [665, 1449], [669, 1484], [680, 1490], [702, 1475], [702, 1467]]],
  ['F', [[574, 1442], [563, 1448], [551, 1446], [540, 1454], [544, 1466], [555, 1468], [553, 1481], [563, 1488], [574, 1482], [583, 1448]]],
  ['F', [[377, 1441], [377, 1465], [393, 1477], [391, 1484], [377, 1493], [377, 1533], [387, 1543], [391, 1558], [404, 1567], [398, 1572], [398, 1584], [409, 1594], [479, 1597], [489, 1589], [499, 1589], [509, 1598], [755, 1596], [808, 1600], [824, 1597], [830, 1586], [861, 1586], [825, 1599], [841, 1638], [858, 1646], [905, 1647], [928, 1626], [929, 1616], [920, 1610], [910, 1611], [889, 1591], [931, 1595], [940, 1589], [936, 1577], [904, 1569], [846, 1536], [791, 1514], [759, 1511], [732, 1517], [705, 1512], [629, 1527], [591, 1525], [551, 1511], [435, 1449], [412, 1446], [405, 1438], [388, 1435]]],
  ['F', [[895, 1438], [880, 1432], [855, 1445], [840, 1462], [833, 1481], [821, 1488], [821, 1496], [831, 1503], [846, 1504], [852, 1499], [856, 1480], [871, 1491], [881, 1490], [897, 1476], [892, 1452]]],
  ['A', [[50, 232], [50, 242], [56, 247], [70, 242], [80, 254], [91, 248], [91, 239], [85, 234], [72, 238], [61, 226]]],
  ['A', [[295, 0], [121, 1], [116, 159], [103, 165], [102, 191], [90, 190], [77, 203], [77, 212], [86, 218], [101, 208], [113, 308], [58, 284], [36, 287], [19, 300], [24, 327], [18, 334], [7, 393], [0, 403], [0, 468], [15, 482], [56, 499], [76, 489], [182, 491], [188, 487], [193, 463], [228, 415], [225, 404], [234, 369], [229, 356], [249, 271], [257, 206], [271, 199], [266, 186], [271, 166], [266, 158], [296, 23]]],
  ['C', [[185, 481], [133, 476], [74, 478], [50, 492], [50, 504], [78, 522], [34, 555], [0, 594], [0, 628], [36, 653], [41, 716], [24, 735], [27, 743], [48, 739], [87, 720], [101, 706], [108, 679], [119, 679], [128, 660], [146, 643], [179, 630], [191, 547], [190, 493]]],
  ['D', [[181, 483], [177, 586], [212, 595], [273, 673], [306, 685], [321, 663], [358, 637], [358, 625], [346, 603], [283, 533], [326, 531], [332, 523], [275, 508], [230, 485]]],
  ['B', [[381, 500], [381, 486], [345, 399], [347, 381], [328, 364], [277, 383], [232, 422], [231, 413], [220, 408], [182, 459], [177, 480], [181, 492], [230, 496], [269, 517], [327, 531], [359, 524]]]
];
const BR = { x: 12.43, y: 42.08, w: 15.09, h: 48.14 };

const PG_SLICES = [
  ['top:0;height:60.6cqw', '100% 177.78cqw', '0 0'],
  ['bottom:0;height:105cqw', '100% 177.78cqw', '0 100%'],
  ['top:60.4cqw;bottom:104.9cqw', '100% 1428.57%', '0 36.56%']
];
const PG_GLINTS = [
  [49.7, 'top:calc(17.3cqw - 6.5cqw)'],
  [6.4, 'bottom:calc(89.5cqw - 6.5cqw)'],
  [93.7, 'bottom:calc(89.5cqw - 6.5cqw)'],
  [49.7, 'bottom:calc(11cqw - 6.5cqw)']
];
const RB_GLINTS = [
  [19.66, 50.8],
  [22.9, 73.3],
  [19.8, 85.5],
  [17.9, 69.1],
  [22, 67]
];

const STYLE = `
@property --a{syntax:'<angle>';initial-value:0deg;inherits:false}
.t9,.t9 *{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}
.t9{
  --f1:url('./assets/template-09-cover.webp');
  --f2:url('./assets/template-09-page.webp');
  --rb:url('./assets/template-09-ribbon.webp');
  --bro:url('./assets/template-09-brooch.webp');
  --gold:#d9a93f;--lt:#fff3bf;--deep:#0c1d4d;--ink:#6b4a0e;color-scheme:dark;
  position:relative;width:100%;min-height:100vh;min-height:100dvh;display:grid;place-items:center;
  background:#120c05;overflow:hidden;font-family:'Cormorant Garamond',Georgia,serif;color:var(--ink);
  overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-text-size-adjust:100%;
  -webkit-font-smoothing:antialiased
}
.t9.t9-locked{height:100vh!important;height:100dvh!important;max-height:100vh!important;overflow:hidden!important}
.t9 .stage{position:relative;width:min(100vw,56.25dvh);height:100vh;height:100dvh;container-type:size;overflow:hidden;background:#e9d5a6;perspective:150cqw;touch-action:pan-y}
.t9 .scroll{position:absolute;inset:0;overflow-y:hidden;scroll-snap-type:y mandatory;scrollbar-width:none}
.t9 .scroll::-webkit-scrollbar{display:none}
.t9 .scroll.on{overflow-y:auto}
.t9 .pg{height:100%;position:relative;scroll-snap-align:start;scroll-snap-stop:always;background:#e9d5a6;overflow:hidden}
.t9 .pg::after{content:"";position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;background:linear-gradient(110deg,transparent 42%,rgba(255,236,170,.3) 50%,transparent 58%);transform:translateX(-100%);animation:t9-sh 7s ease-in-out infinite}
@keyframes t9-sh{0%,50%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
.t9 .in{position:absolute;left:13cqw;right:13cqw;top:23cqw;bottom:25cqw;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:clamp(6px,1.8cqw,12px);text-align:center;transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .25s;overflow-y:auto;scrollbar-width:none;z-index:2}
.t9 .in::-webkit-scrollbar{display:none}
.t9 .in>*{opacity:0;transform:translateY(5cqw) translateZ(0)}
.t9 .vis .in>*,.t9:not(.t9-js) .in>*{opacity:1;transform:none;transition:opacity 1s,transform 1.1s cubic-bezier(.2,.9,.2,1);transition-delay:calc(var(--i,0)*.14s)}
.t9 .k{font:600 3cqw Cinzel,serif;letter-spacing:.15em;color:var(--ink)}
.t9 .t2{font:600 4.6cqw Cinzel,serif;letter-spacing:.12em;color:var(--deep)}
.t9 .fam{font:italic 500 4.2cqw 'Cormorant Garamond',serif;color:var(--ink)}
.t9 .sm{font:italic 500 3.6cqw 'Cormorant Garamond',serif;color:#3d2a06}
.t9 .dv{width:58cqw;height:.4cqw;background:linear-gradient(90deg,transparent,var(--gold),transparent);position:relative;overflow:hidden;flex:none}
.t9 .dv::after{content:"";position:absolute;inset:0;width:28%;background:linear-gradient(90deg,transparent,#fff,transparent);animation:t9-sl 2.8s ease-in-out infinite}
@keyframes t9-sl{from{transform:translateX(-120%)}to{transform:translateX(420%)}}
.t9 .orn{font-size:5cqw;color:var(--gold);text-shadow:0 0 3cqw rgba(255,200,80,.8)}
.t9 .cp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);width:100%;gap:2.5cqw;align-items:start}
.t9 .col{width:100%;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1cqw}
.t9 .rg{border-radius:50%;padding:.9cqw;background:conic-gradient(from var(--a),#b8862b,#fff0b0,#b8862b,#8a5f12,#f6dc8a,#b8862b);animation:t9-rot 6s linear infinite;box-shadow:0 2cqw 4cqw rgba(0,0,0,.35),0 0 4cqw rgba(255,200,80,.4);flex:none}
@keyframes t9-rot{to{--a:360deg}}
.t9 .ph{width:24cqw;height:24cqw;border-radius:50%;background:#f3e3b5 center/cover no-repeat;display:grid;place-items:center;font:700 10cqw 'Great Vibes',cursive;color:var(--deep);overflow:hidden;position:relative}
.t9 .ph img{width:100%;height:100%;object-fit:cover;display:block}
.t9 .nm-slot{width:100%;min-height:clamp(42px,14cqw,68px);display:flex;align-items:center;justify-content:center;margin-top:1cqw}
.t9 .nm{font:calc(clamp(16px,8.8cqw,38px) * var(--nm-scale, 1))/1.12 'Great Vibes',cursive;color:var(--deep);white-space:normal;text-wrap:balance;overflow-wrap:break-word;word-break:normal;hyphens:none;max-width:100%;width:100%;text-align:center}
.t9 .rl{font:600 2.6cqw Cinzel,serif;letter-spacing:.25em;color:#b8862b;margin-top:1.2cqw}
.t9 .lb{font:italic 500 3.4cqw 'Cormorant Garamond',serif}
.t9 .pa{font:700 clamp(12.5px,4cqw,18px)/1.2 'Cormorant Garamond',serif;color:#2b1c04;max-width:100%;text-wrap:balance;overflow-wrap:break-word}
.t9 .ad{font:500 clamp(11px,3cqw,15px)/1.2 'Cormorant Garamond',serif;color:#3d2a06;max-width:100%;text-wrap:balance;overflow-wrap:break-word}
.t9 .sc{position:relative;width:64cqw;height:24cqw;border-radius:2cqw;background:linear-gradient(#fffaf0,#f6e6bb);border:.5cqw solid var(--gold);box-shadow:0 1.5cqw 4cqw rgba(0,0,0,.25);display:grid;place-items:center;overflow:hidden;flex:none;cursor:pointer}
.t9 .sc canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;transition:opacity 1s;cursor:grab}
.t9 .sc.rv canvas{opacity:0;pointer-events:none}
.t9 .dt b{display:block;font:600 11cqw Cinzel,serif;color:var(--deep);line-height:1}
.t9 .dt span{font:600 3.2cqw Cinzel,serif;letter-spacing:.18em}
.t9 .dt i{display:block;font-size:3.6cqw;color:#3d2a06}
.t9 .lk{filter:blur(1.2cqw);opacity:.5;transition:all 1.4s;display:flex;flex-direction:column;align-items:center;gap:2cqw;width:100%}
.t9 .rvd .lk,.t9:not(.t9-js) .lk{filter:none;opacity:1}
.t9 .cd{display:flex;gap:2.2cqw}
.t9 .cd div{width:15cqw;padding:1cqw 0;border-radius:1.6cqw;background:linear-gradient(160deg,#22408a,#0a1638);border:.35cqw solid var(--gold);color:var(--lt);box-shadow:0 1cqw 2cqw rgba(0,0,0,.3)}
.t9 .cd b{display:block;font:600 5cqw Cinzel,serif}
.t9 .cd span{font:2.2cqw Cinzel,serif;letter-spacing:.15em;color:#e8c878}
.t9 .cal{width:min(68cqw,260px);display:grid;grid-template-columns:repeat(7,1fr);font:600 clamp(10.5px,3cqw,13px)/1.2 'Cormorant Garamond',serif;color:#2b1c04}
.t9 .cal .h{grid-column:1/8;font:600 clamp(11.5px,3.2cqw,14.5px) Cinzel,serif;letter-spacing:.15em;color:var(--deep);margin-bottom:.6cqw}
.t9 .cal span{height:clamp(20px,4.5cqw,28px);display:grid;place-items:center}
.t9 .cal .on{background:radial-gradient(#ffe9a0,#d9a93f);border-radius:50%;color:#2b1204;font-weight:700;box-shadow:0 0 3cqw rgba(255,190,60,.9);animation:t9-pu 1.8s infinite}
@keyframes t9-pu{50%{transform:scale(1.18)}}
.t9 .btn{display:inline-block;padding:2cqw 7cqw;border-radius:9cqw;font:600 3cqw Cinzel,serif;letter-spacing:.15em;color:var(--lt);text-decoration:none;background:linear-gradient(160deg,#22408a,#0a1638);border:.4cqw solid var(--gold);box-shadow:0 1cqw 3cqw rgba(0,0,0,.35),inset 0 0 2cqw rgba(255,210,100,.3);cursor:pointer}
.t9 .tl{width:100%;display:flex;flex-direction:column;gap:2.2cqw;position:relative}
.t9 .tl::before{content:"";position:absolute;left:9.6cqw;top:10.6cqw;bottom:10.6cqw;width:.4cqw;background:linear-gradient(var(--gold),#8a5f12,var(--gold))}
.t9 .tl::after{content:"";position:absolute;left:8.8cqw;top:10.6cqw;width:1.6cqw;height:1.6cqw;border-radius:50%;background:#fff;box-shadow:0 0 3cqw 1cqw #ffd36a;animation:t9-dr 3.5s ease-in-out infinite}
@keyframes t9-dr{to{top:calc(100% - 12.2cqw)}}
.t9 .ev{display:flex;align-items:center;gap:4cqw;text-align:left;position:relative;z-index:1}
.t9 .ev>div:last-child{flex:1;min-width:0;overflow-wrap:break-word}
.t9 .ev .ph{width:18cqw;height:18cqw;font-size:8cqw}
.t9 .ev .rg{padding:.6cqw}
.t9 .ev b{display:block;font:600 4.2cqw Cinzel,serif;color:var(--deep)}
.t9 .ev span{display:block;font:700 3.4cqw 'Cormorant Garamond',serif;color:#3d2a06}
.t9 .ev small{display:block;font:italic 500 3cqw 'Cormorant Garamond',serif;color:#6b4a0e;line-height:1.2}
.t9 .bq{width:46cqw;height:clamp(120px,25cqw,165px);padding:.9cqw;border-radius:25cqw 25cqw 2cqw 2cqw;background:conic-gradient(from var(--a),#b8862b,#fff0b0,#b8862b,#8a5f12,#f6dc8a,#b8862b);animation:t9-rot 6s linear infinite;box-shadow:0 2cqw 4cqw rgba(0,0,0,.35);flex:none}
.t9 .bq div{width:100%;height:100%;border-radius:24cqw 24cqw 1.4cqw 1.4cqw;background:linear-gradient(160deg,#22408a,#0a1638) center/cover no-repeat;display:grid;place-items:center;color:var(--gold);font-size:9cqw;overflow:hidden}
.t9 .bq img{width:100%;height:100%;object-fit:cover;display:block}
.t9 .sg{font:9cqw 'Great Vibes',cursive;color:var(--deep);line-height:1.05}
.t9 .t9-rsvp-btn{margin:1cqw 0;padding:1.8cqw 5cqw;border-radius:9cqw;font:600 2.8cqw Cinzel,serif;letter-spacing:.14em;color:#1a1004;background:linear-gradient(135deg,#f6dc8a,#d9a93f);border:.35cqw solid #fff3bf;box-shadow:0 1cqw 3cqw rgba(0,0,0,.28);cursor:pointer;display:inline-flex;align-items:center;gap:1.5cqw}
.t9 .t9-contacts{display:flex;flex-wrap:wrap;justify-content:center;gap:1.2cqw;font:600 3.1cqw 'Cormorant Garamond',serif}
.t9 .t9-contacts a{color:var(--deep);text-decoration:none}

/* cover */
.t9 #cv,.t9 .t9-gate{position:absolute;inset:0;z-index:20;opacity:1;transition:opacity 1s;overflow:hidden;perspective:150cqw;cursor:pointer;touch-action:manipulation}
.t9 #cv.rdy,.t9:not(.t9-js) #cv{opacity:1}
.t9 #l0{position:absolute;left:0;top:0;width:100%;height:177.6cqw;background:var(--f1) 0 0/100% 100%;transition:opacity 1.4s ease .7s,transform 3.2s ease .5s}
.t9 .ext{position:absolute;left:0;right:0;top:177.5cqw;bottom:0;overflow:hidden;background:linear-gradient(90deg,rgb(239,200,155) 0%,rgb(210,169,133) 14%,rgb(206,164,127) 28%,rgb(226,190,155) 42%,rgb(227,192,156) 57%,rgb(248,216,176) 71%,rgb(237,198,153) 85%,rgb(227,185,141) 100%);transition:opacity 1.4s ease .7s}
.t9 .ext::before{content:"";position:absolute;left:0;right:0;top:0;height:70cqw;background:var(--f1) 0 100%/100% 177.6cqw no-repeat;transform:scaleY(-1);filter:blur(1.5px);-webkit-mask:linear-gradient(transparent,#000 0);mask:linear-gradient(#000 25%,transparent)}
.t9 .o #l0{opacity:0;transform:scale(1.05)}
.t9 .o .ext{opacity:0}
.t9 .ct{position:absolute;left:44cqw;right:8cqw;top:40cqw;bottom:40cqw;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.3cqw;text-align:center;pointer-events:none;transition:opacity .9s,transform 1.2s}
.t9 .o .ct{opacity:0;transform:translateY(-4cqw) scale(.96)}
.t9 .cn{font:15cqw 'Great Vibes',cursive;color:var(--deep);line-height:1;white-space:nowrap}
.t9 .amp{font:7cqw 'Great Vibes',cursive;color:#b8862b;line-height:.8}
.t9 .rb{position:absolute;left:0;top:0;width:99.68cqw;height:174.81cqw;pointer-events:none}
.t9 .o .rb{opacity:0;transition:opacity .5s ease 3.3s}
.t9 .rp{position:absolute;left:0;top:0;width:99.68cqw;height:174.81cqw;background:var(--rb) 0 0/100% 100% no-repeat;will-change:transform;animation:t9-idl 5s ease-in-out infinite alternate;animation-delay:calc(var(--i,0)*-.43s)}
@keyframes t9-idl{from{transform:rotate(-.3deg)}to{transform:rotate(.3deg)}}
.t9 .gA{transform-origin:22cqw 0}
.t9 .gB,.t9 .gD{transform-origin:19.7cqw 50.8cqw}
.t9 .gC{transform-origin:15cqw 62cqw}
.t9 .gE{transform-origin:20cqw 66cqw}
.t9 .gF{transform-origin:50cqw 170cqw}
.t9 .bro{position:absolute;background:var(--bro) 0 0/100% 100% no-repeat;transform-origin:50% 10%;will-change:transform}
.t9 .o .bro{animation:t9-kG 2.8s cubic-bezier(.45,0,.75,.35) forwards}
.t9 .o .gB,.t9 .o .gD{animation:t9-kL 2.4s cubic-bezier(.5,0,.8,.5) .3s forwards}
.t9 .o .gC{animation:t9-kC 2.5s cubic-bezier(.5,0,.8,.5) .45s forwards}
.t9 .o .gA{animation:t9-kA 2.7s cubic-bezier(.5,0,.75,.5) .6s forwards}
.t9 .o .gF{animation:t9-kF 2.3s cubic-bezier(.6,0,.9,.6) .55s forwards}
.t9 .o .gE{animation:t9-kE 2.5s cubic-bezier(.5,0,.8,.5) .9s forwards}
@keyframes t9-kG{0%{transform:none;opacity:1}16%{transform:translateY(-4cqw) scale(1.2) rotate(-5deg)}100%{transform:translateY(190cqw) rotate(38deg);opacity:0}}
@keyframes t9-kL{0%{transform:none}45%{transform:translate(-5cqw,1cqw) scale(.3,.6) rotate(-14deg)}100%{transform:translate(-14cqw,170cqw) scale(.25) rotate(-60deg);opacity:0}}
@keyframes t9-kC{0%{transform:none}45%{transform:translate(4cqw,-3cqw) scale(.35,.55) rotate(18deg)}100%{transform:translate(18cqw,170cqw) scale(.3) rotate(60deg);opacity:0}}
@keyframes t9-kA{0%{transform:none}25%{transform:rotate(3deg) translateY(2cqw)}100%{transform:translate(-34cqw,200cqw) rotate(-38deg)}}
@keyframes t9-kE{0%{transform:none}15%{transform:translateY(-2cqw)}100%{transform:translate(-28cqw,190cqw) rotate(-30deg)}}
@keyframes t9-kF{0%{transform:none}100%{transform:translate(85cqw,6cqw) rotate(7deg)}}
.t9 .o .rb .gl{animation:none;opacity:0;transition:opacity .3s}
.t9 .sh{position:absolute;inset:0;-webkit-mask:var(--rb) 0 0/100% 100% no-repeat;mask:var(--rb) 0 0/100% 100% no-repeat;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.45) 50%,transparent 60%) 0 0/300% 100%;mix-blend-mode:screen;animation:t9-ss 4.5s ease-in-out infinite}
@keyframes t9-ss{0%{background-position:100% 0}100%{background-position:0 0}}
.t9 .o .sh{opacity:0}
.t9 #sl{position:absolute;z-index:25;left:19.7cqw;top:50.8cqw;width:19cqw;height:19cqw;margin:-9.5cqw 0 0 -9.5cqw;border:0;border-radius:50%;background:radial-gradient(circle,rgba(255,240,190,.25),transparent 65%);cursor:pointer;animation:t9-bt 2.2s infinite;transition:opacity .5s,transform .5s}
.t9 #sl::before{content:"";position:absolute;inset:.5cqw;border-radius:50%;background:conic-gradient(from var(--a),transparent 0 65%,#fff6c0);-webkit-mask:radial-gradient(circle,transparent 66%,#000 68%);mask:radial-gradient(circle,transparent 66%,#000 68%);animation:t9-rot 2.4s linear infinite}
@keyframes t9-bt{50%{box-shadow:0 0 0 2cqw rgba(255,215,120,.15),0 0 5cqw rgba(255,215,120,.7)}}
.t9 .o #sl{opacity:0;transform:scale(1.8);pointer-events:none}
.t9 .fl{position:absolute;left:19.7cqw;top:50.8cqw;width:10cqw;height:10cqw;margin:-5cqw;border-radius:50%;background:radial-gradient(circle,#fff,rgba(255,210,100,.6) 40%,transparent 70%);opacity:0;mix-blend-mode:screen;z-index:24;pointer-events:none}
.t9 .o .fl{animation:t9-fb 1.3s ease-out}
@keyframes t9-fb{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(9)}}
.t9 .gl{position:absolute;width:13cqw;height:13cqw;border-radius:50%;background:radial-gradient(circle,rgba(255,246,205,.95),rgba(255,200,90,.35) 35%,transparent 68%);mix-blend-mode:screen;pointer-events:none;animation:t9-tw 3.2s ease-in-out infinite}
@keyframes t9-tw{0%,100%{opacity:.1;transform:scale(.55)}50%{opacity:.95;transform:scale(1.1)}}
.t9 .sb{position:absolute;left:0;right:0;background-repeat:no-repeat;pointer-events:none}
.t9 #fx{position:absolute;inset:0;width:100%;height:100%;z-index:30;pointer-events:none;mix-blend-mode:screen}
.t9 .hint{position:absolute;left:0;right:0;bottom:24cqw;text-align:center;z-index:5;font:4cqw Cinzel,serif;color:var(--gold);animation:t9-hb 1.6s infinite;pointer-events:none;transition:opacity .5s}
@keyframes t9-hb{50%{transform:translateY(1.2cqw)}}
.t9 .t9-music{position:fixed;z-index:950;right:16px;top:16px;width:42px;height:42px;border-radius:50%;border:1.5px solid var(--gold);background:rgba(12,29,77,.88);color:var(--lt);font-size:18px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.5)}
.t9 .t9-music.t9-playing{background:var(--gold);color:#1a1004}
body.invitation-unveiled .t9 .t9-music{display:none!important}
@media(prefers-reduced-motion:reduce){.t9 .rp,.t9 .sh,.t9 .gl,.t9 .pg::after,.t9 .rg,.t9 .bq,.t9 .dv::after,.t9 .tl::after{animation:none!important}}
@media print{.t9 #cv,.t9 .hint,.t9 .t9-music,.t9 #fx{display:none!important}.t9 .scroll{overflow:visible!important;position:static!important}.t9 .pg{height:auto!important;page-break-inside:avoid}.t9 .in>*{opacity:1!important;transform:none!important}.t9 .lk{filter:none!important;opacity:1!important}}
`;

function renderPageBg() {
  return PG_SLICES.map(([st, sz, py]) => `<div class="sb" style="${st};background-image:var(--f2);background-size:${sz};background-position:${py}" aria-hidden="true"></div>`).join('')
    + PG_GLINTS.map(([x, pos], i) => `<i class="gl" style="left:calc(${x}cqw - 6.5cqw);${pos};animation-delay:-${(i * 0.8).toFixed(1)}s" aria-hidden="true"></i>`).join('');
}

function renderRibbonPieces() {
  const pieces = PCS.map(([g, pts], i) => {
    const poly = pts.map(p => `${(p[0] * 0.10627).toFixed(1)}cqw ${(p[1] * 0.10627).toFixed(1)}cqw`).join(',');
    return `<i class="rp g${g}" style="clip-path:polygon(${poly});--i:${i}" aria-hidden="true"></i>`;
  }).join('');
  const brooch = `<i class="bro" style="left:${BR.x}cqw;top:${BR.y}cqw;width:${BR.w}cqw;height:${BR.h}cqw" aria-hidden="true"></i>`;
  const glints = RB_GLINTS.map(([x, y], i) => `<i class="gl" style="left:calc(${x}cqw - 6.5cqw);top:calc(${y}cqw - 6.5cqw);animation-delay:-${(i * 0.8).toFixed(1)}s" aria-hidden="true"></i>`).join('');
  return `${pieces}${brooch}<i class="sh" aria-hidden="true"></i>${glints}`;
}

export default function render({ guest = {}, wedding = {}, events = [] } = {}) {
  const w = wedding || {};
  const g = guest || {};
  const orderRef = clean(w.order_reference) || clean(w.ref) || '';
  const isT09Match = !w.template_id || w.template_id === 'template-09' || w.template_id === '09';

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
    || (isT09Match && orderRef ? getStoredPhoto(`wedding_bride_photo_${orderRef}`) : '')
  );
  const groomPhoto = safeImg(
    w.groom_photo || w.groom_photo_url || w.groom_image || w.photo_groom || w.image1
    || (isT09Match && orderRef ? getStoredPhoto(`wedding_groom_photo_${orderRef}`) : '')
  );
  const venuePhoto = safeImg(
    w.venue_photo || w.venue_photo_url || w.venue_image || w.banquet_photo || w.banquet_image || w.photo_venue || w.image4
    || (isT09Match && orderRef ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : '')
  );

  const rawGuest = clean(g.name) || 'Honoured Guest';
  const baseGuest = rawGuest.replace(/\s*(?:&|and)?\s*Family\s*$/i, '').trim() || 'Honoured Guest';
  const isFamily = Boolean(g.with_family || /\bfamily\b/i.test(rawGuest) || /family/i.test(clean(g.category)));
  const guestLine = isFamily ? `${esc(baseGuest)} &amp; Family` : esc(baseGuest);
  const personsCount = Math.max(1, parseInt(g.persons || g.family_members || 1, 10) || 1);
  const personsLabel = isFamily ? 'Family Invitation' : `${personsCount} ${personsCount === 1 ? 'Person' : 'Persons'}`;

  const offset = clean(w.timezone_offset) || '+05:30';
  const day = dparts(w.event_date || w.date);
  const targetTs = parseWhen(w.event_date || w.date, w.time, offset) ?? parseWhen(w.event_date || w.date, '', offset);
  const dayOfWeek = day ? weekdayUp(day) : 'AUSPICIOUS DAY';
  const dayNum = day ? pad(day.d) : '--';
  const monthYear = day ? `${MONTHS_UP[day.mo - 1]} ${day.y}` : 'DATE TO BE ANNOUNCED';
  const timeText = fmtTime(w.time);

  let calGridHtml = '';
  if (day) {
    const firstWeekday = new Date(Date.UTC(day.y, day.mo - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(day.y, day.mo, 0)).getUTCDate();
    for (let i = 0; i < firstWeekday; i++) calGridHtml += '<span></span>';
    for (let d = 1; d <= daysInMonth; d++) {
      calGridHtml += `<span class="${d === day.d ? 'on' : ''}">${d}</span>`;
    }
  }

  const venueName = clean(w.venue_name || w.venue_title || w.venue || w.banquet_name) || 'Royal Palace Banquet';
  const venueAddr = clean(w.venue_address || w.address || w.city) || 'Park Street, Kolkata';
  const where = [venueName, clean(w.city)].filter(Boolean).join(', ');
  const mapUrl = safeUrl(w.map_url) || esc(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName} ${venueAddr}`)}`);

  const stCal = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const calUrl = targetTs
    ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${rawBride} & ${rawGroom} Wedding`)}&dates=${stCal(targetTs)}/${stCal(targetTs + 4 * 3600 * 1000)}&location=${encodeURIComponent(`${venueName}, ${venueAddr}`)}`
    : '';

  const evsList = Array.isArray(events) && events.length ? events : [
    { event_name: 'Mehndi', event_date: '2027-02-18', event_time: '5:00 PM' },
    { event_name: 'Sangeet', event_date: '2027-02-19', event_time: '7:00 PM' },
    { event_name: 'Nikah', event_date: '2027-02-20', event_time: '7:00 PM' },
    { event_name: 'Reception', event_date: '2027-02-21', event_time: '8:00 PM' }
  ];

  const eventsHtml = evsList.map(ev => {
    const evName = clean(ev.event_name || ev.name) || 'Celebration';
    const art = eventArtOf(evName);
    const evImg = safeImg(ev.image_url || ev.photo || ev.event_photo) || art.src;
    const ep = dparts(ev.event_date || ev.date);
    const et = fmtTime(ev.event_time || ev.time);
    const timing = [ep ? shortDate(ep) : clean(ev.event_date || ev.date), et].filter(Boolean).join(' · ');
    const evLoc = clean(ev.venue || ev.location);
    const evNote = clean(ev.note || ev.comment || ev.description || ev.event_comment);
    const initial = esc(evName.charAt(0).toUpperCase() || art.icon);
    return `
      <div class="ev">
        <div class="rg"><div class="ph">${evImg ? `<img src="${esc(evImg)}" alt="${esc(evName)}" loading="lazy" decoding="async" onerror="this.remove()">` : ''}${initial}</div></div>
        <div>
          <b>${esc(evName)}</b>
          ${timing ? `<span>${esc(timing)}</span>` : ''}
          ${evLoc ? `<small>${esc(evLoc)}</small>` : ''}
          ${evNote ? `<small>${esc(evNote)}</small>` : ''}
        </div>
      </div>`;
  }).join('');

  const coupleCols = brideFirst
    ? [
        { name: rawBride, role: 'BRIDE', lb: 'd/o', parents: brideParents, addr: brideAddr, photo: bridePhoto },
        { name: rawGroom, role: 'GROOM', lb: 's/o', parents: groomParents, addr: groomAddr, photo: groomPhoto }
      ]
    : [
        { name: rawGroom, role: 'GROOM', lb: 's/o', parents: groomParents, addr: groomAddr, photo: groomPhoto },
        { name: rawBride, role: 'BRIDE', lb: 'd/o', parents: brideParents, addr: brideAddr, photo: bridePhoto }
      ];

  const signature = clean(w.footer_text) || clean(w.families) || `The ${rawBride} & ${rawGroom} Families`;
  const contacts = lines(w.rsvp_contacts);
  const defaultMusic = safeAudioUrl(w.music_url) || 'invitation.mp3';

  return `
<style>${STYLE}${PRIME_FOOTER_CSS}</style>
<noscript><style>.t9 #cv{display:none!important}.t9.t9-locked{height:auto!important;max-height:none!important;overflow:visible!important}.t9 .in>*{opacity:1!important;transform:none!important}.t9 .lk{filter:none!important;opacity:1!important}</style></noscript>
<div class="t9 t9-js t9-locked" data-when="${esc(String(targetTs ?? ''))}" data-music="${esc(defaultMusic)}">
  <div class="stage" id="st">
    <div class="scroll" id="scroller">
      <!-- Page 1: Couple & Families -->
      <section class="pg" id="t9-p1" data-screen="1">
        ${renderPageBg()}
        <div class="in">
          <div class="k">TWO HEARTS · ONE DESTINY</div>
          <div class="fam">Together with their Families</div>
          <div class="dv"></div>
          <div class="sm">The Journey of Love &amp; Togetherness</div>
          <div class="cp">
            ${coupleCols.map(c => `
              <div class="col">
                <div class="rg"><div class="ph">${c.photo ? `<img src="${esc(c.photo)}" alt="${esc(c.name)}" loading="eager" decoding="async" onerror="this.remove()">` : ''}${esc(c.name.charAt(0).toUpperCase() || '♥')}</div></div>
                <div class="rl">${c.role}</div>
                <div class="nm-slot"><div class="nm" ${getCoupleNameAttrs(c.name)}>${esc(c.name)}</div></div>
                ${c.parents ? `<div class="lb">${c.lb}</div><div class="pa">${esc(c.parents)}</div>` : ''}
                ${c.addr ? `<div class="ad">${esc(c.addr)}</div>` : ''}
              </div>
            `).join('')}
          </div>
          <div class="dv"></div>
          <div class="orn">❖</div>
          <div class="fam" style="white-space:pre-line">Two hearts, two families,
one beautiful beginning.</div>
        </div>
      </section>

      <!-- Page 2: Sacred Wedding Date, Scratch Card, Countdown & Calendar -->
      <section class="pg dates-section" id="dates-section" data-screen="2">
        ${renderPageBg()}
        <div class="in">
          <div class="k">AUSPICIOUS WEDDING MUHURAT</div>
          <div class="t2">The Sacred Wedding Date</div>
          <div class="sm" style="width:66cqw">Scratch below to reveal our sacred wedding date, followed by live countdown &amp; calendar</div>
          <div class="sc" id="t9-sc" role="button" tabindex="0" aria-label="Scratch or tap to reveal wedding date">
            <div class="dt">
              <span>${esc(dayOfWeek)}</span>
              <b>${esc(dayNum)}</b>
              <span>${esc(monthYear)}</span>
              ${timeText ? `<i>${esc(timeText)}</i>` : ''}
            </div>
            <canvas id="t9-cv-scratch"></canvas>
          </div>
          <div class="lk" id="t9-lk">
            <div class="cd">
              <div><b id="t9-cd-d" data-u="d">00</b><span>DAYS</span></div>
              <div><b id="t9-cd-h" data-u="h">00</b><span>HOURS</span></div>
              <div><b id="t9-cd-m" data-u="m">00</b><span>MINS</span></div>
              <div><b id="t9-cd-s" data-u="s">00</b><span>SECS</span></div>
            </div>
            ${day ? `<div class="cal"><div class="h">${esc(monthYear)}</div><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>${calGridHtml}</div>` : ''}
            ${calUrl ? `<a class="btn" href="${calUrl}" target="_blank" rel="noopener noreferrer">SAVE THE DATE</a>` : ''}
          </div>
        </div>
      </section>

      <!-- Page 3: Wedding Programme -->
      <section class="pg events-section" id="t9-p3" data-screen="3">
        ${renderPageBg()}
        <div class="in">
          <div class="k">WEDDING PROGRAMME</div>
          <div class="dv"></div>
          <div class="tl">${eventsHtml}</div>
          <div class="dv"></div>
        </div>
      </section>

      <!-- Page 4: The Banquet, Venue, RSVP & Families -->
      <section class="pg venue-section" id="map-section" data-screen="4">
        ${renderPageBg()}
        <div class="in">
          <div class="k">THE BANQUET</div>
          <div class="dv"></div>
          <div class="bq"><div>${venuePhoto ? `<img src="${esc(venuePhoto)}" alt="${esc(venueName)}" loading="lazy" decoding="async" onerror="this.remove()">` : '✦'}</div></div>
          <div class="t2" style="font-size:4.4cqw">${esc(venueName)}</div>
          <div class="sm">${esc(venueAddr || where)}</div>
          <a class="btn" href="${mapUrl}" target="_blank" rel="noopener noreferrer">VIEW LOCATION</a>
          <button type="button" class="royal-rsvp-launch-btn t9-rsvp-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" aria-label="Respond to Invitation RSVP">💌 RESPOND TO INVITATION · RSVP</button>
          ${contacts.length ? `<div class="t9-contacts">${contacts.map(c => `<a href="tel:${esc(c.replace(/[^\d+]/g, ''))}">📞 ${esc(c)}</a>`).join('')}</div>` : ''}
          <div class="dv"></div>
          <div class="fam">With love, affection, and best wishes,</div>
          <div class="sg">${esc(signature)}</div>
          ${renderPrimeFooter({ compact: true, color: '#2b1204' })}
        </div>
      </section>
    </div>

    <div class="hint" id="hn" style="opacity:0">⌄</div>

    <!-- Front Cover Overlay (Entire cover clickable & keyboard accessible) -->
    <div id="cv" class="t9-cv t9-gate" data-screen="0" role="button" tabindex="0" aria-label="Open invitation" data-open>
      <div class="ext" aria-hidden="true"></div>
      <div id="l0" aria-hidden="true"></div>
      <div class="ct">
        <div style="font-size:5cqw;color:#b8862b">❖</div>
        <div class="k" style="font-size:2.8cqw">THE WEDDING OF</div>
        <div class="cn" id="c1">${esc(firstRaw)}</div>
        <div class="amp">&amp;</div>
        <div class="cn" id="c2">${esc(secondRaw)}</div>
        <div class="fam" style="font-size:3.6cqw">Together with their Families</div>
        <div class="dv" style="width:34cqw;margin:1cqw 0"></div>
        <div class="k" style="font-size:2.6cqw">CORDIALLY INVITED</div>
        <div class="pa" id="gn" style="font-size:clamp(15px,6.8cqw,28px);white-space:normal;text-wrap:balance;max-width:100%;color:#2b1204">${guestLine}</div>
        <div class="sm" id="pp">${esc(personsLabel)}</div>
        <div class="k" style="margin-top:3cqw;font-size:2.4cqw;color:var(--deep)">TAP THE BROOCH TO OPEN</div>
      </div>
      <div class="rb" id="rb" aria-hidden="true">${renderRibbonPieces()}</div>
      <i class="fl" aria-hidden="true"></i>
      <button id="sl" type="button" data-open aria-label="Open invitation"></button>
    </div>

    <canvas id="fx" aria-hidden="true"></canvas>
  </div>
  <audio class="t9-audio" preload="none" src="${esc(defaultMusic)}"></audio>
  <button class="t9-music" type="button" aria-label="Toggle music" aria-pressed="false" title="Toggle music">♫</button>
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
  const later = (fn, ms) => {
    const tid = setTimeout(fn, ms);
    timers.push(tid);
    return tid;
  };
  const on = (tg, e, f, o) => {
    if (tg && typeof tg.addEventListener === 'function') {
      tg.addEventListener(e, f, o);
      undo.push(() => tg.removeEventListener?.(e, f, o));
    }
  };

  host.classList?.add('t9-js');
  const st = $('#st');
  const S = $('#scroller');
  const cvr = $('#cv') || $('.t9-gate');
  const sl = $('#sl') || $('[data-open]');
  const hn = $('#hn');
  const fx = $('#fx');
  const p1 = $('#t9-p1');
  const p2 = $('#dates-section');
  const p3 = $('#t9-p3');
  const p4 = $('#map-section');

  $$('.in').forEach(x => {
    [...(x.children || [])].forEach((ch, i) => ch.style?.setProperty?.('--i', i));
  });

  /* 1. Batched Auto-fit couple & guest names */
  function fit() {
    const els = $$('.cn,#gn').filter(el => el && el.style);
    if (els.length) {
      for (const el of els) el.style.fontSize = '';
      const updates = [];
      for (const el of els) {
        const mw = el.parentElement?.clientWidth || 280;
        const sw = el.scrollWidth;
        if (sw > mw && mw > 0) {
          const s = win && typeof win.getComputedStyle === 'function' ? parseFloat(win.getComputedStyle(el).fontSize || '16') : 16;
          updates.push({ el, next: Math.max(10, s * (mw / sw) * 0.98) });
        }
      }
      for (const u of updates) u.el.style.fontSize = `${u.next}px`;
    }
    fitCoupleNames(host, '.cp .nm', { maxLines: 2, minPx: 14 });
  }

  /* 2. Music (defers to global player inside index.html; standalone fallback otherwise) */
  const musicBtn = $('.t9-music');
  const audioEl = $('.t9-audio') || (typeof Audio !== 'undefined' ? new Audio(host.dataset?.music || 'invitation.mp3') : null);
  if (audioEl) {
    audioEl.loop = true;
    if (win && win.__t9Audio && win.__t9Audio !== audioEl) {
      try { win.__t9Audio.pause(); } catch {}
    }
    if (win) win.__t9Audio = audioEl;
  }
  const setMusic = p => {
    if (!musicBtn) return;
    musicBtn.setAttribute?.('aria-pressed', String(p));
    musicBtn.classList?.toggle('t9-playing', p);
    musicBtn.textContent = p ? '♪' : '♫';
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
      if (win && win.__t9Audio === audioEl) win.__t9Audio = null;
    });
  }

  /* 3. Golden Sparkles Canvas */
  const DR = win ? Math.min(win.devicePixelRatio || 1, 2) : 1;
  const ctxFx = fx && typeof fx.getContext === 'function' ? fx.getContext('2d') : null;
  let particles = [];
  let fxRaf = 0;
  let dead = false;

  function rs() {
    if (!fx || !st) return;
    fx.width = (st.clientWidth || 390) * DR;
    fx.height = (st.clientHeight || 844) * DR;
  }
  rs();
  on(win, 'resize', rs);

  function sp(x, y, v) {
    particles.push({
      x, y,
      r: Math.random() * 2.6 + 0.6,
      vx: (Math.random() - 0.5) * (v ? 3 : 0.3),
      vy: -Math.random() * (v ? 3 : 0.6) - 0.2,
      l: 1,
      d: Math.random() * 0.004 + 0.003
    });
  }
  function burst(n) {
    if (!fx) return;
    const w = fx.width || 390, hh = fx.height || 844;
    for (let i = 0; i < n; i++) sp(Math.random() * w, hh * (0.45 + Math.random() * 0.1), 1);
  }

  if (ctxFx && fx && typeof requestAnimationFrame === 'function') {
    const loop = () => {
      if (dead) return;
      ctxFx.clearRect(0, 0, fx.width, fx.height);
      if (particles.length < 45 && Math.random() < 0.3) sp(Math.random() * fx.width, fx.height + 5, 0);
      particles = particles.filter(p => p.l > 0 && p.y > -10);
      particles.forEach(p => {
        p.x += p.vx + Math.sin(p.y / 40) * 0.3;
        p.y += p.vy * DR;
        p.l -= p.d;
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

  /* 4. Live Countdown */
  const when = Number(host.dataset?.when);
  const cdEls = { d: $('#t9-cd-d'), h: $('#t9-cd-h'), m: $('#t9-cd-m'), s: $('#t9-cd-s') };
  if (when && !Number.isNaN(when)) {
    const tick = () => {
      const s = Math.max(0, Math.floor((when - Date.now()) / 1000));
      if (cdEls.d) cdEls.d.textContent = pad(Math.floor(s / 86400));
      if (cdEls.h) cdEls.h.textContent = pad(Math.floor((s % 86400) / 3600));
      if (cdEls.m) cdEls.m.textContent = pad(Math.floor((s % 3600) / 60));
      if (cdEls.s) cdEls.s.textContent = pad(s % 60);
    };
    tick();
    intervals.push(setInterval(tick, 1000));
  }

  /* 5. Scratch Card */
  const sc = $('#t9-sc');
  const cvSc = $('#t9-cv-scratch');
  const lk = $('#t9-lk');
  let sx = null, dn = 0, rvl = 0, moved = 0, ct = 0;

  function revealScratch() {
    if (rvl) return;
    rvl = 1;
    sc?.classList?.add('rv');
    p2?.classList?.add('rvd');
    lk?.parentElement?.classList?.add('rvd');
    burst(60);
  }

  function si() {
    if (!sc || !cvSc || typeof cvSc.getContext !== 'function' || rvl) return;
    const r = typeof sc.getBoundingClientRect === 'function' ? sc.getBoundingClientRect() : { width: 250, height: 94 };
    const w = r.width || 250, hh = r.height || 94;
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
    sx.font = `600 ${Math.max(11, w * 0.06)}px Cinzel,serif`;
    sx.textAlign = 'center';
    sx.textBaseline = 'middle';
    sx.fillText('✦ SCRATCH HERE ✦', w / 2, hh / 2);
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
        let c = 0, n = 0;
        for (let i = 3; i < d.length; i += 160) { n++; if (!d[i]) c++; }
        if (n > 0 && c / n > 0.35) revealScratch();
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

  /* 6. 3D Pointer Tilt */
  if (st) {
    on(st, 'pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = st.getBoundingClientRect?.();
      if (!r || !r.width || !r.height) return;
      st.style?.setProperty?.('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
      st.style?.setProperty?.('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 6}deg`);
    });
  }

  /* 7. Cover Open Sequence */
  let opened = false;
  function open() {
    if (opened || !cvr) return;
    opened = true;
    cvr.classList?.add('o', 't9-open');
    if (cvr.style) cvr.style.pointerEvents = 'none';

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

    burst(70);
    later(() => burst(90), 800);
    later(() => { p1?.classList?.add('vis'); }, 2100);
    later(() => burst(60), 2700);
    later(() => {
      cvr.remove?.();
      S?.classList?.add('on');
      if (hn?.style) hn.style.opacity = '1';
      host.classList?.remove('t9-locked');
      fit();
      si();
    }, 4200);
  }

  on(cvr, 'click', open);
  on(cvr, 'touchend', open, { passive: true });
  on(cvr, 'keydown', e => {
    if (e && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault?.();
      open();
    }
  });
  on(sl, 'click', e => { e?.stopPropagation?.(); open(); });
  on(sl, 'touchend', e => { e?.stopPropagation?.(); open(); }, { passive: true });

  /* 8. Scroll Hint & Section Reveals */
  if (S) {
    on(S, 'scroll', () => {
      if (hn?.style) hn.style.opacity = S.scrollTop < (S.clientHeight || 800) * 0.2 ? '1' : '0';
    }, { passive: true });
  }

  if (typeof IntersectionObserver !== 'undefined' && S) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting && opened) e.target.classList.add('vis');
      });
    }, { root: S, threshold: 0.35 });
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

  /* 10. Font & Cover Readiness */
  if (doc?.fonts?.ready && typeof doc.fonts.ready.then === 'function') {
    doc.fonts.ready.then(() => { fit(); si(); }).catch(() => {});
  }
  on(win, 'resize', () => { fit(); si(); });
  later(() => { fit(); si(); }, 60);

  if (cvr) {
    cvr.classList?.add('rdy');
  }

  const cleanup = () => {
    dead = true;
    if (fxRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(fxRaf);
    timers.forEach(clearTimeout);
    intervals.forEach(clearInterval);
    undo.forEach(fn => fn());
    host.classList?.remove('t9-js', 't9-locked');
    delete host._t9Cleanup;
  };
  host._t9Cleanup = cleanup;
  return cleanup;
}
