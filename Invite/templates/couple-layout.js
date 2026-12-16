/**
 * Shared Couple Introduction Layout & Dynamic Name Space Management
 * Ensures Bride & Groom names and Parents' names adapt cleanly across all
 * 15 templates (320px–430px+ mobile to desktop) without truncation,
 * ellipsis, column overlap, or layout breakage.
 */

export function computeNameScale(name, options = {}) {
  const cleanName = String(name || '').replace(/\s+/g, ' ').trim();
  if (!cleanName) return 1;
  const len = cleanName.length;
  const words = cleanName.split(' ');
  const maxWord = words.reduce((m, w) => Math.max(m, w.length), 0);

  const minScale = typeof options.minScale === 'number' ? options.minScale : 0.56;
  let scale = 1;

  if (len <= 9 && maxWord <= 8) {
    scale = 1;
  } else if (len <= 14 && maxWord <= 10) {
    scale = 0.86;
  } else if (len <= 20 && maxWord <= 12) {
    scale = 0.76;
  } else if (len <= 28 && maxWord <= 14) {
    scale = 0.66;
  } else {
    scale = 0.58;
  }

  // Extra protection for very long unbroken surname/first-name tokens (e.g. Subramanian, Bhattacharyya)
  if (maxWord >= 14) {
    scale = Math.min(scale, 0.58);
  } else if (maxWord >= 12) {
    scale = Math.min(scale, 0.68);
  }

  return Math.max(minScale, Math.min(1, Number(scale.toFixed(2))));
}

export function getCoupleNameAttrs(name, options = {}) {
  const scale = computeNameScale(name, options);
  return `data-couple-name="1" style="--nm-scale:${scale};"`;
}

export function fitCoupleNames(root, selector = '[data-couple-name]', options = {}) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const els = Array.from(root.querySelectorAll(selector));
  if (!els.length) return;

  const maxLines = typeof options.maxLines === 'number' ? options.maxLines : 2;
  const minPx = typeof options.minPx === 'number' ? options.minPx : 14;
  const lineRatio = typeof options.lineHeightRatio === 'number' ? options.lineHeightRatio : 1.15;

  const getStyle = (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function')
    ? el => window.getComputedStyle(el)
    : () => null;

  // Reset any previous inline font-size before measuring CSS clamp * --nm-scale
  for (const el of els) {
    if (el && el.style) el.style.fontSize = '';
  }

  for (const el of els) {
    if (!el || !el.style) continue;
    const parent = el.parentElement;
    const availW = (parent && parent.clientWidth) ? parent.clientWidth : el.clientWidth;
    if (!availW || availW <= 0) continue;

    const csObj = getStyle(el);
    let cs = csObj ? parseFloat(csObj.fontSize || '18') : 18;
    if (!Number.isFinite(cs) || cs <= 0) cs = 18;
    const parsedLh = csObj ? parseFloat(csObj.lineHeight || '') : NaN;
    let lh = Number.isFinite(parsedLh) && parsedLh > 0 ? parsedLh : cs * lineRatio;

    for (let step = 0; step < 8; step++) {
      const maxH = lh * (maxLines + 0.35);
      const sw = el.scrollWidth;
      const sh = el.scrollHeight;
      const hasHeight = typeof sh === 'number' && Number.isFinite(sh) && sh > 0;
      const heightOk = !hasHeight || sh <= maxH;
      if ((sw <= availW + 1 && heightOk) || cs <= minPx) break;

      let factor = 0.9;
      if (sw > availW + 1) {
        factor = Math.min(factor, (availW / sw) * 0.96);
      }
      const next = Math.max(minPx, Math.min(cs - 0.5, cs * factor));
      if (next >= cs - 0.05) break;

      cs = next;
      lh = cs * lineRatio;
      el.style.fontSize = `${cs.toFixed(2)}px`;
    }
  }
}

export function bindCoupleNameFit(root, selector = '[data-couple-name]', options = {}) {
  let raf = 0;
  const run = () => {
    if (!root || root.isConnected === false) return;
    fitCoupleNames(root, selector, options);
  };
  const schedule = () => {
    if (typeof requestAnimationFrame === 'function') {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = 0;
        run();
      });
    } else {
      run();
    }
  };

  run();
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', schedule, { passive: true });
  }
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(schedule).catch(() => {});
  }

  return () => {
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', schedule);
    }
    if (raf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(raf);
    }
  };
}
