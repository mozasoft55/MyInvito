/**
 * Shared adaptive "Frosted Glass & Gold Foil" Prime eCard promotional footer badge.
 * Used at the bottom of the final page across all invitation templates.
 */

export const PRIME_WHATSAPP_HREF =
  'https://wa.me/919477929927?text=Hi%20Prime%20eCard%2C%20mujhe%20digital%20invitation%20card%20banwana%20hai.%20Please%20catalog%20share%20karein.';

export const PRIME_FOOTER_CSS = `
/* =========================================================
   Prime eCard — Adaptive Frosted Glass & Gold Foil Footer
   ========================================================= */
.prime-ecard-footer{
  width:100%;
  display:flex;
  justify-content:center;
  align-items:center;
  padding:18px 10px 10px;
  box-sizing:border-box;
  position:relative;
  z-index:20;
  background:transparent;
  color:inherit;
  flex:none;
}
.prime-ecard-footer--compact{
  padding:10px 6px 4px;
}
.prime-ecard-footer--dock-safe{
  padding:20px 10px calc(92px + env(safe-area-inset-bottom,0px));
}
.prime-glass-gold-badge{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:6px;
  max-width:100%;
  padding:8px 15px;
  border-radius:999px;
  background:linear-gradient(135deg,rgba(255,255,255,0.22) 0%,rgba(212,175,55,0.11) 50%,rgba(255,255,255,0.12) 100%);
  backdrop-filter:blur(10px);
  -webkit-backdrop-filter:blur(10px);
  border:1px solid rgba(212,175,55,0.55);
  box-shadow:0 4px 14px rgba(0,0,0,0.10),inset 0 1px 0 rgba(255,243,196,0.45);
  color:inherit;
  font-family:'Montserrat','Plus Jakarta Sans',system-ui,sans-serif;
  font-size:11px;
  line-height:1.3;
  letter-spacing:.2px;
  text-decoration:none;
  white-space:nowrap;
  touch-action:manipulation;
  transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease;
}
.prime-ecard-footer--compact .prime-glass-gold-badge{
  padding:6px 12px;
  font-size:10.5px;
  gap:5px;
}
.prime-gold-foil-text{
  font-weight:700;
  letter-spacing:.35px;
  color:#9c6f19;
  background:linear-gradient(90deg,#8d6110 0%,#c99b2e 45%,#a8781a 100%);
  -webkit-background-clip:text;
  background-clip:text;
  -webkit-text-fill-color:transparent;
  text-shadow:0 0 1px rgba(212,175,55,0.22);
}
.prime-ecard-footer--dark .prime-glass-gold-badge{
  background:linear-gradient(135deg,rgba(255,255,255,0.14) 0%,rgba(212,175,55,0.08) 50%,rgba(255,255,255,0.06) 100%);
  box-shadow:0 4px 14px rgba(0,0,0,0.24),inset 0 1px 0 rgba(255,243,196,0.35);
}
.prime-ecard-footer--dark .prime-gold-foil-text{
  color:#f5dc82;
  background:linear-gradient(90deg,#c99b2e 0%,#f5dc82 48%,#b8861e 100%);
  -webkit-background-clip:text;
  background-clip:text;
  -webkit-text-fill-color:transparent;
}
.prime-foil-icon{
  font-size:12px;
  line-height:1;
  flex-shrink:0;
}
.prime-badge-label{
  display:inline-flex;
  align-items:center;
  gap:4px;
  min-width:0;
}
.prime-dot{
  margin:0 2px;
  opacity:.65;
}
.prime-glass-gold-badge u{
  text-underline-offset:2px;
  text-decoration-thickness:1px;
  font-weight:600;
}
.prime-glass-gold-badge:hover,.prime-glass-gold-badge:active{
  transform:translateY(-1px);
  border-color:rgba(212,175,55,0.88);
  box-shadow:0 6px 18px rgba(212,175,55,0.24),inset 0 1px 0 rgba(255,248,220,0.55);
}
@media (max-width:480px){
  .prime-glass-gold-badge{
    font-size:clamp(9px,2.55vw,10.8px);
    padding:6px 11px;
    gap:4px;
  }
  .prime-ecard-footer--compact .prime-glass-gold-badge{
    font-size:clamp(8.8px,2.45vw,10.2px);
    padding:5px 10px;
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
 * Render the Prime eCard promotional footer badge HTML.
 */
export function renderPrimeFooter({ variant = 'light', compact = false, dockSafe = false, color = '' } = {}) {
  const classes = ['prime-ecard-footer'];
  if (variant === 'dark') classes.push('prime-ecard-footer--dark');
  if (compact) classes.push('prime-ecard-footer--compact');
  if (dockSafe) classes.push('prime-ecard-footer--dock-safe');
  const styleAttr = color ? ` style="color:${color}"` : '';

  return `<footer class="${classes.join(' ')}"${styleAttr}>
  <a href="${PRIME_WHATSAPP_HREF}" target="_blank" rel="noopener noreferrer" class="prime-glass-gold-badge" aria-label="Designed by Prime eCard — Create Yours on WhatsApp">
    <span class="prime-foil-icon" aria-hidden="true">✨</span>
    <span class="prime-badge-label">Designed by <strong class="prime-gold-foil-text">Prime eCard</strong><span class="prime-dot">•</span>Create Yours on <u>WhatsApp</u> ↗</span>
  </a>
</footer>`;
}
