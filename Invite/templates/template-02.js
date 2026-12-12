// ============================================================================
// TEMPLATE-02 · ROYAL HERITAGE (FINAL PRODUCTION SUITE)
// ZERO TIMEZONE SHIFT • SUPPORTS "27-Oct-2026" & "YYYY-MM-DD" • 100dvh ZERO SCROLL
// ============================================================================
import { PRIME_FOOTER_CSS, renderPrimeFooter } from './promo-footer.js';
import { computeNameScale, bindCoupleNameFit } from './couple-layout.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

const safeUrl = u => /^https?:\/\//i.test(String(u || '').trim()) ? esc(String(u).trim()) : '';

const clean = s => String(s ?? '').trim();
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

const THEMES = {
  maroon:  {primary:'#7a1426', primary_dark:'#3f0713', accent:'#b98a2f', paper_top:'#FFFDF8', paper_bottom:'#F2DFBF', text:'#3b1a1f'},
  emerald: {primary:'#0f4d3a', primary_dark:'#052b20', accent:'#b98a2f', paper_top:'#FBFFF9', paper_bottom:'#E4EFD9', text:'#14291f'},
  navy:    {primary:'#1b2f5e', primary_dark:'#0a1633', accent:'#b98a2f', paper_top:'#FCFDFF', paper_bottom:'#E3E8F2', text:'#16203a'},
  rose:    {primary:'#9c2f55', primary_dark:'#55132d', accent:'#b98a2f', paper_top:'#FFFBFC', paper_bottom:'#F5DDE3', text:'#3a1824'}
};

const MON_FULL = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const MON_SHORT = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const DAYS_FULL = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];

const MONTH_MAP = {
  jan:1, feb:2, mar:3, apr:4, may:5, jun:6,
  jul:7, aug:8, sep:9, oct:10, nov:11, dec:12
};

// ============================================================================
// 100% FAIL-SAFE DATE PARSER (SUPPORTS 27-Oct-2026, YYYY-MM-DD, AND ISO-UTC)
// ============================================================================
function parseYMD(value) {
  if (value === null || value === undefined || value === '') return null;
  const str = String(value).trim();
  if (!str) return null;

  let y, mo, d;

  // Case 1: DD-MMM-YYYY or DD MMM YYYY (e.g. "27-Oct-2026", "24-Oct-2026")
  let m = str.match(/^(\d{1,2})[\s\-\/]+([A-Za-z]+)[\s\-\/]+(\d{4})/);
  if (m) {
    d = Number(m[1]);
    const mStr = m[2].toLowerCase().slice(0, 3);
    y = Number(m[3]);
    mo = MONTH_MAP[mStr];
    if (mo) return buildDateParts(y, mo, d);
  }

  // Case 2: Pure YYYY-MM-DD (e.g. "2026-10-27")
  m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    y = Number(m[1]);
    mo = Number(m[2]);
    d = Number(m[3]);
    return buildDateParts(y, mo, d);
  }

  // Case 3: DD/MM/YYYY or DD-MM-YYYY (Numeric)
  m = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) {
    d = Number(m[1]);
    mo = Number(m[2]);
    y = Number(m[3]);
    return buildDateParts(y, mo, d);
  }

  // Case 4: ISO timestamp (e.g. "2026-10-26T18:30:00.000Z") -> Convert to IST
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
    const dt = new Date(str);
    if (!isNaN(dt.getTime())) {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(dt);

      const map = {};
      parts.forEach(p => { if (p.type !== 'literal') map[p.type] = p.value; });
      y = Number(map.year);
      mo = Number(map.month);
      d = Number(map.day);
      return buildDateParts(y, mo, d);
    }
  }

  return null;
}

function buildDateParts(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(0);
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;

  return {
    year,
    month,
    day,
    weekday: DAYS_FULL[date.getUTCDay()],
    monthLong: MON_FULL[month - 1],
    monthShort: MON_SHORT[month - 1]
  };
}

function fmtTime(t) {
  if (!t) return '';
  const s = String(t).trim();
  if (/T|1899-/.test(s)) {
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata'
      }).toUpperCase();
    }
  }
  return s.toUpperCase();
}

function fmtDate(value) {
  const p = parseYMD(value);
  if (!p) return String(value || '').toUpperCase();
  return `${p.day} ${p.monthShort} ${p.year}`;
}

function parseWhen(dateStr, timeStr) {
  const p = parseYMD(dateStr);
  if (!p) return null;

  let hh = 21, mi = 30;
  const time = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/);
  if (time) {
    hh = Number(time[1]);
    mi = Number(time[2]);
    const ap = String(time[3] || '').toUpperCase();
    if (ap === 'PM' && hh !== 12) hh += 12;
    if (ap === 'AM' && hh === 12) hh = 0;
  }

  const iso = `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}T${String(hh).padStart(2, '0')}:${String(mi).padStart(2, '0')}:00+05:30`;
  const timestamp = new Date(iso).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

function saveTheDate(dateStr) {
  const p = parseYMD(dateStr);
  if (!p) return { wd: '', day: '—', sf: '', mon: 'DATE TO BE CONFIRMED', yr: '' };

  const j = p.day % 10;
  const k = p.day % 100;
  let sf = 'th';
  if (j === 1 && k !== 11) sf = 'st';
  else if (j === 2 && k !== 12) sf = 'nd';
  else if (j === 3 && k !== 13) sf = 'rd';

  return {
    wd: p.weekday,
    day: p.day,
    sf,
    mon: p.monthLong,
    yr: String(p.year)
  };
}

// Laurel medallion crest
function crest(ini, h = 6.4) {
  const leaf = (th, mir) => {
    const a = mir ? 180 - th : th, r = 37, x = 100 + r * Math.cos(a * Math.PI / 180), y = 48 - r * Math.sin(a * Math.PI / 180);
    const rot = -(a + 90) + (mir ? -28 : 28);
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7.5" ry="2.8" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  };
  const L = [112, 138, 164, 190, 216, 242].map(t => leaf(t, 0)).join('');
  const R = [112, 138, 164, 190, 216, 242].map(t => leaf(t, 1)).join('');
  return `<svg viewBox="0 0 200 98" style="height:${h}em;width:auto;display:block;margin:0 auto" aria-hidden="true">
   <g fill="var(--ox)" opacity=".88">${L}${R}</g>
   <path d="M100 8l4 5-4 5-4-5z" fill="var(--gold)"/><path d="M100 80l3 4-3 4-3-4z" fill="var(--gold)"/>
   <circle cx="100" cy="48" r="27" fill="#fffaf0" stroke="var(--ox)" stroke-width="1.8"/><circle cx="100" cy="48" r="23.5" fill="none" stroke="var(--gold)" stroke-width="1"/>
   <text x="100" y="57" text-anchor="middle" font-family="'Playfair Display',serif" font-size="25" font-weight="700" fill="var(--ox)">${esc(ini)}</text></svg>`;
}

const fl = (w = 12) => `<svg viewBox="0 0 160 16" style="width:${w}em;height:${w / 10}em;display:block;margin:0 auto" aria-hidden="true"><use href="#fl"/></svg>`;

// ============================================================================
// MAIN RENDER TEMPLATE
// ============================================================================
export default function render({ guest, wedding: rawWedding, events = [] } = {}) {
  const w = rawWedding || {};
  const orderRef = String(w.order_reference || w.ref || '').trim();
  const isT02Match = !w.template_id || w.template_id === 'template-02' || w.template_id === '02';
  const storedCouple = (isT02Match && orderRef) ? getStoredPhoto(`wedding_couple_photo_${orderRef}`) : '';
  const storedVenue = (isT02Match && orderRef) ? getStoredPhoto(`wedding_venue_photo_${orderRef}`) : '';
  const wedding = w;
  const g = guest || {};
  const evsList = Array.isArray(events) ? events : [];
  const rawB = String(wedding.bride_name || 'Bride').trim();
  const rawG = String(wedding.groom_name || 'Groom').trim();
  const bride = esc(rawB), groom = esc(rawG);
  const ini = ((rawB[0] || 'B') + (rawG[0] || 'G')).toUpperCase();
  const brideFull = esc(wedding.bride_full || rawB), groomFull = esc(wedding.groom_full || rawG);
  const brideParents = clean(w.bride_parents || w.bride_father || '');
  const groomParents = clean(w.groom_parents || w.groom_father || '');
  const brideAddr = clean(w.bride_address || '');
  const groomAddr = clean(w.groom_address || '');
  const gName = esc(g.name || 'Respected Guest');

  // Mutual Exclusive Guest Rules:
  // f=1 -> Person='—', Family='✓'
  // f=0 -> Person=Count, Family='✕'
  const isFam = Boolean(g.with_family);
  const fam = isFam ? '✓' : '✕';
  const persons = isFam ? '—' : esc(g.persons || 1);

  const th = (wedding.theme_colors && typeof wedding.theme_colors === 'object')
    ? { ...THEMES.maroon, ...w.theme_colors }
    : (THEMES[String(wedding.theme || wedding.theme_name || '').toLowerCase()] || THEMES.maroon);

  const sd = saveTheDate(wedding.date);
  const contacts = lines(wedding.rsvp_contacts);
  const map = safeUrl(wedding.map_url);

  const coverNameScale = computeNameScale(`${bride} & ${groom}`, { minScale: 0.6 });
  const names = `<span class="sc" data-couple-name="1" style="--nm-scale:${coverNameScale};font-size:calc(clamp(1.2em, 5.4vw, 1.9em) * var(--nm-scale, 1));white-space:normal;text-wrap:balance;line-height:1.15;display:inline-block;max-width:100%">${bride}<span class="amp"> &amp; </span>${groom}</span>`;
  const msg = (wedding.message && String(wedding.message).trim())
    ? esc(wedding.message)
    : `With immense joy, we invite you to celebrate the wedding union of ${names}`;

  const dots = i => `<div class="dots" role="tablist" aria-label="Section navigation">${[0, 1, 2, 3, 4].map(k => `<button type="button" class="dot-btn ${k === i ? 'on' : ''}" data-next="${k}" role="tab" aria-selected="${k === i}" aria-label="Go to section ${k + 1}"></button>`).join('')}</div>`;
  const next = (to, label) => `<button class="btn" type="button" data-next="${to}"><span>${label}</span><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>`;
  const P = (i, inner, btn, cls = '') => `<section class="sp${i ? '' : ' on'}" data-index="${i}"${i ? '' : ' tabindex="0" aria-label="Open invitation" data-open'}>${dots(i)}<div class="bd ${cls}">${inner}</div>${btn}</section>`;

  const evs = (evsList.length ? evsList : []).map(e => `
    <div class="ev">
      <div>
        <b>${esc(e.event_name)}</b>
        <small>${esc(fmtDate(e.event_date))}${clean(e.note || e.comment || e.description || e.event_comment) ? ' · ' + esc(clean(e.note || e.comment || e.description || e.event_comment)) : ''}</small>
      </div>
      <span>${esc(fmtTime(e.event_time))}</span>
    </div>
  `).join('');

  return `<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,500;0,600;1,500&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<style>
:root{--ox:${esc(th.primary)};--ox2:${esc(th.primary_dark)};--gold:${esc(th.accent)};--gl:#f4d896;--pt:${esc(th.paper_top)};--pb:${esc(th.paper_bottom)};--ink:${esc(th.text)}}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.ru{position:absolute;inset:0;overflow:hidden;display:flex;justify-content:center;background:radial-gradient(circle at 50% 15%,var(--ox2),#120104 72%);font-family:'Lora',Georgia,serif;color:var(--ink)}
.vp{position:relative;width:100%;max-width:430px;height:100%}
.sp{position:absolute;inset:max(6px,env(safe-area-inset-top)) 6px calc(68px + max(12px,env(safe-area-inset-bottom,12px))) 6px;font-size:clamp(11px,min(2.2dvh,4.6vw),19px);line-height:1.4;
 border-radius:min(44vw,190px) min(44vw,190px) 24px 24px;background:linear-gradient(180deg,var(--pt) 45%,var(--pb));border:3px solid #dfc384;
 box-shadow:0 20px 60px rgba(0,0,0,.75),0 0 30px rgba(185,138,47,.2),inset 0 0 30px rgba(212,175,55,.12);display:flex;flex-direction:column;align-items:center;text-align:center;
 padding:1.1em clamp(18px,6vw,28px) 1.5em;visibility:hidden;opacity:0;transform:scale(.97) translateY(10px);transition:opacity .45s,transform .45s,visibility .45s}
.sp.on{visibility:visible;opacity:1;transform:none;z-index:5}.sp.out{opacity:0;transform:scale(1.02) translateY(-8px)}.sp[data-index="0"]{cursor:pointer}
.sp:before{content:"";position:absolute;inset:6px;border:2px solid #b78a2f;border-radius:inherit;box-shadow:inset 0 0 0 4px #faf0dc,inset 0 0 0 6px #cfab55;pointer-events:none}
.sp:after{content:"";position:absolute;inset:16px;border:1px dashed rgba(183,138,47,.45);border-radius:inherit;pointer-events:none}
.bd{flex:1;min-height:0;width:100%;display:flex;flex-direction:column;justify-content:space-evenly;gap:clamp(8px,1.6dvh,14px);align-items:center;overflow-y:auto;scrollbar-width:none;padding:clamp(12px,2.2dvh,20px) .4em .8em}.bd::-webkit-scrollbar{display:none}
.bd.t{padding-top:clamp(16px,3.2dvh,28px)}
.dots{display:flex;gap:.5em;margin:.2em 0 .3em;flex-shrink:0;z-index:10}.dots i,.dot-btn{width:.55em;height:.55em;border-radius:50%;background:rgba(183,138,47,.35);border:none;padding:0;cursor:pointer;transition:.3s;-webkit-tap-highlight-color:transparent}.dots i.on,.dot-btn.on{width:1.8em;border-radius:.3em;background:var(--gold)}.dot-btn:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.cap{font-family:'Cinzel',serif;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--ox)}
.sc{font-family:'Great Vibes',cursive;color:var(--ox);line-height:1.12;font-weight:400}.amp{font-family:'Lora',serif;font-size:.5em;font-style:italic;vertical-align:middle}
.nm{font-family:'Playfair Display',serif;font-weight:700;color:var(--ox);line-height:1.18;max-width:100%;text-wrap:balance;overflow-wrap:break-word;word-break:normal}
.tx{font-weight:500;line-height:1.5}.it{font-style:italic}small{display:block;font-size:.86em;opacity:.85}
.t02-parents{font-size:clamp(12px,.92em,16px);color:#4a3215;margin-top:.15em;letter-spacing:.02em;max-width:100%;text-wrap:balance;overflow-wrap:break-word;line-height:1.25}.t02-parents strong{font-weight:600;color:#2c1808}.t02-parents .it{font-style:italic;color:#8b6818}.t02-addr{font-size:.88em;color:#6b5030;overflow-wrap:break-word}
.btn{flex-shrink:0;margin-top:.5em;width:100%;max-width:19em;min-height:3em;border:1.5px solid var(--gold);border-radius:99px;background:linear-gradient(135deg,var(--ox),var(--ox2));color:var(--gl);font:700 .78em 'Cinzel',serif;letter-spacing:.16em;text-transform:uppercase;display:inline-flex;align-items:center;justify-content:center;gap:.7em;cursor:pointer;box-shadow:0 8px 20px rgba(0,0,0,.35)}
.btn:active{transform:scale(.97)}.btn svg{width:1.1em;height:1.1em;fill:none;stroke:currentColor;stroke-width:2}
.deck{display:flex;align-items:center;justify-content:center;gap:.8em}.deck .l{font:700 .78em/1.35 'Cinzel',serif;letter-spacing:.08em;color:var(--ink)}.deck .v{width:1.5px;height:2.6em;background:var(--gold)}
.deck .n{font:italic 700 3em/1 'Playfair Display',serif;color:var(--ox)}
.cp{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:.15em .35em}.cp .sc{font-size:2.9em}.cp .w{font:italic 600 1.3em 'Lora',serif;color:var(--ox)}
.to{width:92%;display:flex;align-items:baseline;gap:.4em;border-bottom:1.5px solid var(--ox);box-shadow:0 .25em 0 -.2em rgba(122,20,38,.35)}.to .sc{font-size:1.7em}.to .g{flex:1;font-size:2em}
.mf{display:flex;align-items:center;justify-content:center;gap:clamp(.45em,2vw,.9em)}.mf .sc{font-size:1.5em}.box{border:1.5px solid var(--ox);background:rgba(255,255,255,.8);width:clamp(4.2em,19vw,5.4em);height:2em;display:flex;align-items:center;justify-content:center;font:700 1.2em 'Playfair Display',serif;color:var(--ox)}
.mf .d{width:1px;height:3em;background:rgba(122,20,38,.35)}.spark{width:1.8em;height:1.8em;fill:var(--ox)}
.ev{display:flex;justify-content:space-between;align-items:center;gap:.6em;text-align:left;width:100%;background:rgba(255,255,255,.85);border:1px solid rgba(185,138,47,.4);border-left:3px solid var(--gold);border-radius:.5em;padding:.45em .8em}
.ev b{color:var(--ox);font-size:1.05em}.ev span{font:700 .78em 'Cinzel',serif;color:#8b6818;white-space:nowrap}.evs{width:100%;display:flex;flex-direction:column;gap:.4em}
.cd{display:flex;gap:.6em;width:100%;max-width:22em}.cd div{flex:1;background:rgba(255,255,255,.88);border:1px solid var(--gold);border-radius:.6em;padding:.5em 0}.cd b{display:block;font:800 1.6em/1 'Cinzel',serif;color:var(--ox)}.cd small{font:700 .6em 'Cinzel',serif;letter-spacing:.1em;color:#8b6818;margin-top:.2em}
.pills{width:100%;max-width:22em;display:flex;flex-direction:column;gap:.45em}.pill{padding:.75em 1em;border-radius:99px;font:700 .72em 'Cinzel',serif;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;text-align:center;border:1px solid var(--gold);cursor:pointer;display:block}
.p1{background:var(--ox);color:#fff}.p2{background:linear-gradient(135deg,#ECC880,#C59B27);color:#32030B}.p3{background:#fff;color:var(--ox);border-style:dashed}
.aud{position:fixed;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:50;width:42px;height:42px;border-radius:50%;background:rgba(43,3,11,.9);border:1.5px solid var(--gold);display:flex;align-items:center;justify-content:center;cursor:pointer}
body:has(.royal-dock-wrap) .aud,body.invitation-unveiled .aud{display:none !important}
.aud svg{width:18px;height:18px;fill:var(--gl)}.aud.spin svg{animation:sp 5s linear infinite}@keyframes sp{to{transform:rotate(360deg)}}
.sm{position:absolute;inset:0;z-index:60;background:rgba(20,2,5,.88);display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity .3s}.sm.on{opacity:1;pointer-events:auto}
.pod{width:min(88vw,320px);background:linear-gradient(#FFFDF8,#F5E9D0);border:2px solid var(--gold);border-radius:18px;padding:20px 16px;text-align:center}
${PRIME_FOOTER_CSS}
</style>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><g id="fl"><path d="M8 8h60M92 8h60" stroke="var(--ox)" stroke-width="1.2"/><path d="M80 2l4 6-4 6-4-6z" fill="var(--ox)"/><circle cx="71" cy="8" r="1.6" fill="var(--ox)"/><circle cx="89" cy="8" r="1.6" fill="var(--ox)"/></g>
<g id="sp"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z"/></g></defs></svg>
<div class="ru">
 <button class="aud" id="aud" type="button" aria-label="Music"><svg viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg><audio id="au" preload="none"><source src="${esc(wedding.music_url || 'invitation.mp3')}" type="audio/mpeg"></audio></button>
 <div class="vp">
${P(0, `${crest(ini, 7.4)}<div class="cap" style="font-size:.8em">Walima &amp; Nikah Invitation</div>
  <div><div class="sc" style="font-size:clamp(3.6em,22vw,4.8em)">Welcome</div>${fl(13)}</div>
  <div class="nm it" style="font-size:1.7em;font-weight:600">Dear ${gName}${guest?.with_family ? ' &amp; Family' : ''}</div>
  <p class="tx" style="font-size:1.12em;max-width:92%;margin:0">${msg}</p>`, next(1, 'Open Invitation'))}
${P(1, `<div>${crest(ini, 4.6)}<div class="cap" style="font-size:1.1em;margin-top:.3em">Wedding Invitation</div>${fl(11)}</div>
  <div class="deck"><div class="l" style="text-align:right">SAVE THE DATE<br>${sd.wd}</div><i class="v"></i><div class="n">${sd.day}${sd.sf}</div><i class="v"></i><div class="l" style="text-align:left">${sd.mon}<br>${sd.yr}</div></div>
  <div class="cp"><span class="sc">${bride}</span><span class="w">weds</span><span class="sc">${groom}</span></div>
  <div class="to"><span class="sc">To</span><span class="sc g">${gName}</span></div>
  <div class="mf"><svg class="spark" viewBox="0 0 24 24"><use href="#sp"/></svg><div><div class="sc">Person</div><div class="box">${persons}</div></div><i class="d"></i><div><div class="sc">Family</div><div class="box">${fam}</div></div><svg class="spark" viewBox="0 0 24 24"><use href="#sp"/></svg></div>
  <div><div class="it" style="font-size:1.05em">A Cordial Invitation</div><div class="nm" style="font-size:1.55em">${esc(w.host_name || '')}</div>
   <div class="tx" style="font-size:1.02em">${esc(w.host_address || w.address || '')}</div>${contacts.map(c => `<div class="tx" style="font-weight:600;font-size:1.02em">${esc(c)}</div>`).join('')}</div>`, next(2, 'The Ceremony'))}
${P(2, `<div><div class="it tx" style="font-size:1.02em;max-width:85%;margin:0 auto">${esc(w.invocation || 'In the name of Allah the most beneficent & merciful')}</div>${fl(10)}<div class="cap" style="font-size:1.25em">${esc(w.ceremony_title || 'Marriage Ceremony')}</div></div>
  <div><div class="it tx" style="font-size:1.05em">has great pleasure to invite you to attend the wedding of their daughter</div>
   <div class="nm" data-couple-name="1" style="--nm-scale:${computeNameScale(brideFull)};font-size:calc(clamp(1.25em, 6vw, 1.95em) * var(--nm-scale, 1));margin-top:.2em">${brideFull}</div>
   ${brideParents ? `<div class="t02-parents"><small class="it">Daughter of </small><strong>${esc(brideParents)}</strong>${brideAddr ? `<span class="t02-addr">, ${esc(brideAddr)}</span>` : ''}</div>` : ''}
   <div class="sc" style="font-size:2.6em">Weds</div>
   <div class="nm" data-couple-name="1" style="--nm-scale:${computeNameScale(groomFull)};font-size:calc(clamp(1.25em, 6vw, 1.95em) * var(--nm-scale, 1))">${groomFull}</div>
   ${groomParents ? `<div class="t02-parents"><small class="it">Son of </small><strong>${esc(groomParents)}</strong>${groomAddr ? `<span class="t02-addr">, ${esc(groomAddr)}</span>` : ''}</div>` : ''}</div>
  <div style="border-top:1px solid rgba(183,138,47,.45);width:92%;padding-top:.6em"><div class="cap" style="font-size:.72em">With Best Compliments From</div>
   <div class="nm" style="font-size:1.3em">${esc(w.compliments || '')}</div><div class="cap" style="font-size:.72em;margin-top:.5em">R.S.V.P.</div>${contacts.map(c => `<div class="tx" style="font-weight:600">${esc(c)}</div>`).join('')}</div>`, next(3, 'View Programme'), 't')}
${P(3, `<div><div class="it tx">Insha Allah, to be solemnised as per the programme</div><div class="cap" style="font-size:1.2em;margin-top:.2em">Wedding Programme</div></div>
  <div class="evs">${evs}</div>
  <div><div class="cap" style="font-size:.78em">${esc(w.venue_title || 'Banquet Venue')}</div><div class="nm" style="font-size:1.4em">${esc(w.venue || '')}</div><div class="tx" style="font-size:.95em">${esc(w.address || '')}</div></div>`, next(4, 'Closing Heirloom'), 't')}
${P(4, `<div>${crest(ini, 4.4)}<div class="sc" style="font-size:2.7em;margin-top:.1em">With Love &amp; Warmest Regards</div><div class="nm" style="font-size:1.35em">${esc(w.footer_text || '')}</div></div>
  <div style="width:100%;display:flex;flex-direction:column;align-items:center;gap:.4em"><div class="cap" style="font-size:.72em;color:#8b6818">✦ The Auspicious Moment Arrives In ✦</div>
   <div class="cd" id="cd"><div><b id="d">00</b><small>Days</small></div><div><b id="h">00</b><small>Hours</small></div><div><b id="m">00</b><small>Mins</small></div><div><b id="s">00</b><small>Secs</small></div></div></div>
  <div class="pills">${map ? `<a class="pill p2" href="${map}" target="_blank" rel="noopener noreferrer">📍 View Venue Location</a>` : ''}
   <a class="pill p1" id="cal" href="#" target="_blank" rel="noopener noreferrer">📅 Save Date To Calendar</a>
   <div style="margin:10px 0 4px;text-align:center;width:100%"><div class="cap" style="font-size:.72em;color:#8b6818;font-weight:700">YOUR PRESENCE IS OUR PRESENT</div><div class="nm" style="font-size:1.4em;margin:2px 0 4px">Kindly RSVP</div><div class="it tx" style="font-size:.88em;color:#6b5030">Your presence is our present — Kindly RSVP to celebrate with us.</div></div>
   <button type="button" class="royal-rsvp-launch-btn" id="open-rsvp-modal-btn" data-trigger-rsvp="true" style="margin:8px 0;width:100%" aria-label="Respond to Invitation RSVP"><span class="royal-rsvp-icon">💌</span><span class="royal-rsvp-content"><span class="royal-rsvp-title">Respond to Invitation · RSVP</span><span class="royal-rsvp-hint">${esc(guest?.name ? (guest.with_family ? `${guest.name} & Family` : guest.name) : 'Click to RSVP & choose ceremonies')} · Click to RSVP &amp; choose ceremonies</span></span><span class="royal-rsvp-arrow">➔</span></button>
   <button class="pill p3" id="sc" type="button">✨ One Little Surprise</button></div>${renderPrimeFooter({ compact: true, color: '#3b1a1f' })}`, next(0, 'Return To Opening'), 't')}
 </div>
 <div class="sm" id="sm"><div class="pod"><div class="cap" style="font-size:.7rem">Royal Token</div><div class="nm" style="font-size:1.1rem">A Warm Sentiment</div>
  <div style="position:relative;width:260px;height:120px;margin:12px auto;border-radius:10px;overflow:hidden;border:1.5px solid var(--gold)"><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#FFFDF8;padding:8px"><span style="font-size:22px">🕊️</span><div class="nm" style="font-size:.95rem;margin-top:4px">"Your Presence Is Our Greatest Blessing"</div></div>
  <canvas id="cv" width="260" height="120" style="position:absolute;inset:0;touch-action:none"></canvas></div>
  <button id="cs" type="button" style="background:none;border:0;font:700 .7rem 'Cinzel',serif;letter-spacing:.15em;text-transform:uppercase;color:var(--ox);text-decoration:underline;cursor:pointer">Close</button></div></div>
</div>`;
}

// ============================================================================
// MOUNT FUNCTION (LIFECYCLE, COUNTDOWN & INTERACTIVE FOIL)
// ============================================================================
export function mount(root, { guest, wedding: rawWedding, events = [] } = {}) {
  if (!root) return () => {};
  const w = rawWedding || {};
  const wedding = w;
  const g = guest || {};
  const evsList = Array.isArray(events) ? events : [];
  const $ = s => root.querySelector(s), S = [...root.querySelectorAll('.sp')], au = $('#au'), ab = $('#aud');
  let cur = 0, played = false;
  const go = n => {
    if (n === cur || !S[n]) return;
    const a = S[cur], b = S[n];
    a.classList.add('out'); a.classList.remove('on');
    cur = n;
    setTimeout(() => { a.classList.remove('out'); b.classList.add('on'); }, 350);
  };
  if (typeof window !== 'undefined') {
    window.__template02Go = go;
  }

  const startMusicOnce = () => {
    if (!played) {
      played = true;
      if (typeof window !== 'undefined' && typeof window.__startWeddingMusic === 'function') {
        window.__startWeddingMusic(true);
        if (ab) ab.classList.add('spin');
      } else if (au) {
        au.play().then(() => ab && ab.classList.add('spin')).catch(() => {});
      }
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
        try { window.dispatchEvent(new CustomEvent('invitation-unveiled')); } catch (_) {}
      }
    }
  };

  const handleClick = e => {
    const b = e?.target?.closest?.('[data-next]');
    if (b) {
      go(+b.dataset.next);
      startMusicOnce();
      return;
    }
    if (cur === 0 && e?.target?.closest?.('.sp[data-index="0"]') && !e?.target?.closest?.('button, a, input, select, textarea, [data-next]')) {
      go(1);
      startMusicOnce();
    }
  };
  const handleKeydown = e => {
    if (cur !== 0 || !e || (e.key !== 'Enter' && e.key !== ' ')) return;
    if (!e.target?.closest?.('.sp[data-index="0"]') || e.target?.closest?.('button, a, input, select, textarea, [data-next]')) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    go(1);
    startMusicOnce();
  };
  root.addEventListener('click', handleClick);
  root.addEventListener('keydown', handleKeydown);

  // Touch Swipe Navigation for mobile
  let touchStartX = 0;
  let touchStartY = 0;
  const handleTouchStart = e => {
    if (e.touches && e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
  };
  const handleTouchEnd = e => {
    if (!touchStartX || !e.changedTouches || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    touchStartX = 0;
    touchStartY = 0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && cur < S.length - 1) {
        go(cur + 1);
      } else if (dx > 0 && cur > 0) {
        go(cur - 1);
      }
    }
  };
  root.addEventListener('touchstart', handleTouchStart, { passive: true });
  root.addEventListener('touchend', handleTouchEnd, { passive: true });

  if (ab) {
    if (au) au.addEventListener('ended', () => ab.classList.remove('spin'));
    ab.onclick = () => {
      if (typeof window !== 'undefined' && typeof window.__isWeddingMusicPlaying === 'function' && typeof window.__startWeddingMusic === 'function' && typeof window.__stopWeddingMusic === 'function') {
        if (window.__isWeddingMusicPlaying()) {
          window.__stopWeddingMusic();
          ab.classList.remove('spin');
        } else {
          window.__startWeddingMusic(true);
          ab.classList.add('spin');
        }
      } else if (au) {
        if (au.paused) {
          au.play().then(() => ab.classList.add('spin')).catch(() => {});
        } else {
          au.pause();
          ab.classList.remove('spin');
        }
      }
    };
  }

  const t = parseWhen(wedding.date, wedding.time);
  const E = ['d', 'h', 'm', 's'].map(i => $('#' + i));
  const pad = n => String(n).padStart(2, '0');

  const tick = () => {
    let ms = Math.max(0, t - Date.now());
    const v = [
      Math.floor(ms / 864e5),
      Math.floor(ms % 864e5 / 36e5),
      Math.floor(ms % 36e5 / 6e4),
      Math.floor(ms % 6e4 / 1e3)
    ];
    E.forEach((el, i) => { if (el) el.textContent = pad(v[i]); });
  };

  let iv = null;
  if (t === null) {
    E.forEach(el => { if (el) el.textContent = '—'; });
  } else {
    tick();
    iv = setInterval(() => { root.isConnected ? tick() : clearInterval(iv); }, 1000);
  }

  const cal = $('#cal');
  if (cal) {
    const loc = `${w.venue || ''}, ${w.address || ''}`;
    const st = ms => new Date(ms).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    cal.href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Wedding: ${w.bride_name} &${w.groom_name}`)}&dates=${st(t)}/${st(t + 9e6)}&location=${encodeURIComponent(loc)}&details=${encodeURIComponent('You are cordially invited to the wedding of ' + w.bride_name + ' & ' + w.groom_name)}`;
  }

  const openRsvpBtn = $('#open-rsvp-modal-btn');
  if (openRsvpBtn) {
    openRsvpBtn.onclick = (e) => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      if (typeof window.__openRoyalRsvpModal === 'function') {
        window.__openRoyalRsvpModal();
      } else {
        const dockRsvp = document.getElementById('royalDockRsvp');
        if (dockRsvp) dockRsvp.click();
      }
    };
  }

  const sm = $('#sm'), cv = $('#cv');
  const sc = $('#sc'), cs = $('#cs');
  if (sc && sm && cv) {
    sc.onclick = () => {
      sm.classList.add('on');
      scratch(cv);
      if (typeof window !== 'undefined' && window.RoyalScratchCracker) {
        const r = cv.getBoundingClientRect ? cv.getBoundingClientRect() : null;
        const cx = r ? r.left + r.width / 2 : null;
        const cy = r ? r.top + r.height / 2 : null;
        window.RoyalScratchCracker.triggerFirecrackerCelebration(cx, cy);
      }
    };
  }
  if (cs && sm) {
    cs.onclick = () => sm.classList.remove('on');
  }

  const stopCoupleFit = bindCoupleNameFit(root, '[data-couple-name]', { maxLines: 2, minPx: 15 });

  return () => {
    stopCoupleFit();
    if (iv) clearInterval(iv);
    if (au) {
      try { au.pause(); } catch (_) {}
    }
    root.removeEventListener('click', handleClick);
    root.removeEventListener('keydown', handleKeydown);
    root.removeEventListener('touchstart', handleTouchStart);
    root.removeEventListener('touchend', handleTouchEnd);
    if (typeof window !== 'undefined' && window.__template02Go === go) {
      delete window.__template02Go;
    }
  };
}

function scratch(c) {
  if (c._i) return; c._i = 1;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, c.width, c.height);
  [[0, '#ECC880'], [.35, '#C59B27'], [.7, '#8E6E1D'], [1, '#ECC880']].forEach(([o, k]) => g.addColorStop(o, k));
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#42050e'; x.font = 'bold 12px Cinzel,serif'; x.textAlign = 'center';
  x.fillText('⚜ SCRATCH TO REVEAL ⚜', c.width / 2, c.height / 2 + 4);

  let d = 0;
  const mv = e => {
    if (!d) return;
    const r = c.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
    x.globalCompositeOperation = 'destination-out';
    x.beginPath();
    x.arc(p.clientX - r.left, p.clientY - r.top, 16, 0, 7);
    x.fill();
    if (typeof window !== 'undefined' && window.RoyalScratchCracker) {
      window.RoyalScratchCracker.emitPhuljhariSparks(p.clientX, p.clientY, 8);
    }
  };

  c.onmousedown = c.ontouchstart = () => d = 1;
  addEventListener('mouseup', () => d = 0);
  addEventListener('touchend', () => d = 0);
  c.onmousemove = mv;
  c.addEventListener('touchmove', mv, { passive: true });
}
