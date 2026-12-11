/**
 * Shared adaptive "Dark Smoked Frosted Glass & Gold Foil" Prime eCard footer badge.
 * Used at the bottom of the final page across all invitation templates.
 */

export const PRIME_WHATSAPP_HREF =
  'https://wa.me/919477929927?text=Hi%20Prime%20eCard%2C%20mujhe%20digital%20invitation%20card%20banwana%20hai.%20Please%20catalog%20share%20karein.';

export const PRIME_FOOTER_CSS = `
/* =========================================================
   Prime eCard — Smoked Frosted Glass & Gold Foil Footer
   ========================================================= */
.prime-ecard-footer{
  width:100%;
  max-width:100%;
  display:flex;
  justify-content:center;
  align-items:center;
  padding:16px 8px 10px;
  box-sizing:border-box;
  position:relative;
  z-index:20;
  background:transparent;
  flex:none;
}
.prime-ecard-footer--compact{
  padding:10px 4px 4px;
}
.prime-ecard-footer--dock-safe{
  padding:18px 8px calc(92px + env(safe-area-inset-bottom,0px));
}
.prime-glass-gold-badge{
  display:inline-flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:4px;
  width:auto;
  max-width:100%;
  box-sizing:border-box;
  padding:11px 18px;
  border-radius:16px;
  background:linear-gradient(135deg,rgba(42,10,20,0.88) 0%,rgba(68,18,32,0.84) 55%,rgba(26,7,13,0.92) 100%);
  backdrop-filter:blur(10px);
  -webkit-backdrop-filter:blur(10px);
  border:1.5px solid rgba(212,175,55,0.72);
  box-shadow:0 6px 18px rgba(32,6,14,0.28),0 0 12px rgba(212,175,55,0.16),inset 0 1px 0 rgba(255,243,196,0.38);
  color:#fff6e3!important;
  font-family:'Montserrat','Plus Jakarta Sans',system-ui,sans-serif;
  font-size:12px;
  line-height:1.35;
  letter-spacing:.2px;
  text-decoration:none;
  text-align:center;
  white-space:normal;
  overflow-wrap:break-word;
  touch-action:manipulation;
  transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease;
}
.prime-ecard-footer--compact .prime-glass-gold-badge{
  padding:9px 14px;
  font-size:11px;
  border-radius:14px;
  gap:3px;
}
.prime-line-1,.prime-line-2{
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  justify-content:center;
  gap:4px;
  max-width:100%;
}
.prime-line-2{
  font-size:12.5px;
  font-weight:600;
  color:#fbe39c;
  letter-spacing:.35px;
}
.prime-ecard-footer--compact .prime-line-2{
  font-size:11.5px;
}
.prime-gold-foil-text{
  font-weight:700;
  letter-spacing:.35px;
  color:#f5dc82;
  background:linear-gradient(90deg,#d8a93e 0%,#fff1b8 48%,#e3b448 100%);
  -webkit-background-clip:text;
  background-clip:text;
  -webkit-text-fill-color:transparent;
  text-shadow:0 0 1px rgba(212,175,55,0.3);
}
.prime-foil-icon{
  font-size:13px;
  line-height:1;
  flex-shrink:0;
}
.prime-sep{
  opacity:.65;
  margin:0 1px;
}
.prime-glass-gold-badge u{
  text-underline-offset:2px;
  text-decoration-thickness:1px;
  font-weight:700;
}
.prime-glass-gold-badge:hover,.prime-glass-gold-badge:active{
  transform:translateY(-1px);
  border-color:rgba(245,220,130,0.95);
  box-shadow:0 8px 22px rgba(212,175,55,0.28),inset 0 1px 0 rgba(255,248,220,0.55);
}
@media (max-width:480px){
  .prime-glass-gold-badge{
    font-size:clamp(10.5px,2.9vw,12px);
    padding:9px 14px;
  }
  .prime-line-2{
    font-size:clamp(11px,3.1vw,12.5px);
  }
  .prime-ecard-footer--compact .prime-glass-gold-badge{
    font-size:clamp(9.8px,2.7vw,11px);
    padding:8px 11px;
  }
  .prime-ecard-footer--compact .prime-line-2{
    font-size:clamp(10.2px,2.85vw,11.5px);
  }
}
@media print{
  .prime-ecard-footer{
    break-inside:avoid;
    padding:10px 8px;
  }
}
`;

/**
 * Render the Prime eCard promotional footer badge HTML (two balanced lines).
 */
export function renderPrimeFooter({ variant = 'light', compact = false, dockSafe = false } = {}) {
  const classes = ['prime-ecard-footer'];
  if (variant === 'dark') classes.push('prime-ecard-footer--dark');
  if (compact) classes.push('prime-ecard-footer--compact');
  if (dockSafe) classes.push('prime-ecard-footer--dock-safe');

  return `<footer class="${classes.join(' ')}">
  <a href="${PRIME_WHATSAPP_HREF}" target="_blank" rel="noopener noreferrer" class="prime-glass-gold-badge" aria-label="Design by Prime eCard — Create Your Own. WhatsApp: 9477929927">
    <span class="prime-line-1"><span class="prime-foil-icon" aria-hidden="true">✨</span><span>Design by <strong class="prime-gold-foil-text">Prime eCard</strong></span><span class="prime-sep" aria-hidden="true">|</span><span>Create Your Own</span></span>
    <span class="prime-line-2">WhatsApp: <u>9477929927</u> ↗</span>
  </a>
</footer>`;
}
