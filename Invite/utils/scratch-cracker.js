/**
 * ============================================================================
 * scratch-cracker.js — Smooth Scratch Card & Celebration Engine
 * ============================================================================
 * Features:
 * - Zero-lag continuous pointer-interpolated scratch strokes (mobile + desktop)
 * - Fast bitmap grid coverage tracking (auto-reveals cleanly at ~64% cleared)
 * - Touch-action locking on canvas so swiping never gets hijacked by scroll
 * - Staggered Petal Burst + Champagne/Gold/Burgundy Confetti celebration
 * - Strictly one celebration burst per completed Scratch Card
 * - Web Audio API sparkler crackle & celebration chime (100% offline)
 * ============================================================================
 */

let canvas = null;
let ctx = null;
let animId = null;
let particles = [];
let rockets = [];
let celebrationTimers = [];
let audioCtx = null;
let lastCrackleTime = 0;
let lastCelebrationStamp = 0;

const boundCanvases = new WeakSet();
const celebratedTargets = new WeakSet();

const PETAL_COLORS = ['#b51734', '#d9385a', '#e8617d', '#f497ad', '#fce0e8'];
const CONFETTI_COLORS = ['#d4af37', '#f5dc88', '#fae8c8', '#7b1828', '#9e1c32', '#b8862b'];

/**
 * Ensure the full-screen transparent overlay canvas exists.
 * Uses standard compositing so both rich burgundy petals/confetti and
 * luminous champagne/gold glints render cleanly over light or dark themes.
 */
function getOverlayCanvas() {
  if (typeof document === 'undefined') return null;
  if (!canvas || !canvas.isConnected) {
    canvas = document.querySelector('.royal-scratch-cracker-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'royal-scratch-cracker-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:99999;';
      document.body.appendChild(canvas);
    } else if (canvas.style) {
      canvas.style.mixBlendMode = '';
    }
    ctx = canvas.getContext('2d');
    resizeCanvas();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', resizeCanvas, { passive: true });
    }
  }
  return canvas;
}

function resizeCanvas() {
  if (!canvas) return;
  const win = typeof window !== 'undefined' ? window : null;
  const dpr = Math.min((win && win.devicePixelRatio) || 1, 2);
  const w = (win && win.innerWidth) || (document.documentElement && document.documentElement.clientWidth) || 400;
  const h = (win && win.innerHeight) || (document.documentElement && document.documentElement.clientHeight) || 800;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  if (ctx) {
    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    } else if (typeof ctx.scale === 'function') {
      ctx.scale(dpr, dpr);
    }
  }
}

/**
 * Synthesize sparkler crackle / celebration chime via Web Audio API
 */
function getAudioContext() {
  try {
    const win = typeof window !== 'undefined' ? window : null;
    if (!win) return null;
    const AudioContextClass = win.AudioContext || win.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch (_) {
    return null;
  }
}

export function playPhuljhariCrackle() {
  const now = Date.now();
  if (now - lastCrackleTime < 65) return;
  lastCrackleTime = now;

  const actx = getAudioContext();
  if (!actx) return;

  try {
    const bufferSize = Math.floor(actx.sampleRate * 0.065);
    const buffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() < 0.12 ? (Math.random() * 2 - 1) * 0.28 : (Math.random() * 2 - 1) * 0.015;
    }
    const noise = actx.createBufferSource();
    noise.buffer = buffer;

    const filter = actx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3600 + (Math.random() * 1000 - 500), actx.currentTime);
    filter.Q.value = 2.2;

    const gain = actx.createGain();
    gain.gain.setValueAtTime(0.06, actx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.062);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(actx.destination);
    noise.start();
  } catch (_) {}
}

export function playFirecrackerBurstSound() {
  const actx = getAudioContext();
  if (!actx) return;

  try {
    const dur = 0.42;
    const bufferSize = Math.floor(actx.sampleRate * dur);
    const buffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const decay = Math.exp(-i / (actx.sampleRate * 0.075));
      data[i] = (Math.random() * 2 - 1) * decay;
    }
    const noise = actx.createBufferSource();
    noise.buffer = buffer;

    const filter = actx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, actx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(120, actx.currentTime + dur);

    const gain = actx.createGain();
    gain.gain.setValueAtTime(0.18, actx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(actx.destination);
    noise.start();

    const osc = actx.createOscillator();
    const oscGain = actx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, actx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1560, actx.currentTime + 0.35);
    oscGain.gain.setValueAtTime(0.08, actx.currentTime);
    oscGain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.55);
    osc.connect(oscGain);
    oscGain.connect(actx.destination);
    osc.start();
    osc.stop(actx.currentTime + 0.58);
  } catch (_) {}
}

/**
 * Emit gentle golden Phuljhari sparks at (clientX, clientY) while scratching
 */
export function emitPhuljhariSparks(clientX, clientY, count = 5, options = {}) {
  getOverlayCanvas();
  playPhuljhariCrackle();

  if (particles.length > 180) return;

  const colors = options.colors || [
    '#fff9d6', '#ffe082', '#ffd54f', '#f4c24d', '#d4af37'
  ];

  const emitCount = Math.min(count, 8);
  for (let i = 0; i < emitCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.8 + Math.random() * 4.2;
    const color = colors[Math.floor(Math.random() * colors.length)];
    particles.push({
      kind: 'spark',
      x: clientX + (Math.random() * 6 - 3),
      y: clientY + (Math.random() * 6 - 3),
      prevX: clientX,
      prevY: clientY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (0.8 + Math.random() * 1.4),
      color,
      size: 1.4 + Math.random() * 1.8,
      life: 1.0,
      decay: 0.036 + Math.random() * 0.03,
      gravity: 0.14,
      drag: 0.93
    });
  }

  ensureAnimationLoop();
}

function spawnPetalWave(cx, cy, count, radiusX, radiusY, scale) {
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const arcAngle = -Math.PI * 0.5 + (Math.random() * 2.1 - 1.05);
    const sx = cx + side * (22 + Math.random() * radiusX * 0.65);
    const sy = cy + (Math.random() * radiusY * 0.6 - radiusY * 0.45);
    const speed = (2.2 + Math.random() * 4.8) * scale;
    const vx = Math.cos(arcAngle) * speed + side * (1.2 + Math.random() * 2.2);
    const vy = Math.sin(arcAngle) * speed - (1.4 + Math.random() * 2.4);

    particles.push({
      kind: 'petal',
      x: sx,
      y: sy,
      vx,
      vy,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      w: 7 + Math.random() * 5,
      h: 10 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.08,
      tiltPhase: Math.random() * Math.PI * 2,
      tiltSpeed: 0.05 + Math.random() * 0.06,
      flutterPhase: Math.random() * Math.PI * 2,
      flutterSpeed: 0.05 + Math.random() * 0.05,
      flutterAmp: 0.25 + Math.random() * 0.45,
      life: 1.0,
      decay: 0.008 + Math.random() * 0.006,
      gravity: 0.052 + Math.random() * 0.025,
      drag: 0.968
    });
  }
}

function spawnConfettiWave(cx, cy, count, radiusX, radiusY, scale) {
  for (let i = 0; i < count; i++) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() * 0.35 - 0.175);
    const edgePush = 0.45 + Math.random() * 0.55;
    const sx = cx + Math.cos(angle) * radiusX * 0.42 * edgePush;
    const sy = cy + Math.sin(angle) * radiusY * 0.35 * edgePush;
    const speed = (3.4 + Math.random() * 5.8) * scale;

    particles.push({
      kind: 'confetti',
      shape: i % 3 === 0 ? 'diamond' : 'ribbon',
      x: sx,
      y: sy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (1.8 + Math.random() * 2.2),
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      w: 5 + Math.random() * 4,
      h: 8 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.14,
      flipPhase: Math.random() * Math.PI * 2,
      flipSpeed: 0.09 + Math.random() * 0.09,
      life: 1.0,
      decay: 0.011 + Math.random() * 0.008,
      gravity: 0.088 + Math.random() * 0.03,
      drag: 0.955
    });
  }
}

function spawnGoldenShimmer(cx, cy, count, radiusX, radiusY) {
  for (let i = 0; i < count; i++) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() * 0.3 - 0.15);
    const sx = cx + Math.cos(angle) * radiusX * 0.48;
    const sy = cy + Math.sin(angle) * radiusY * 0.42;
    const speed = 2.6 + Math.random() * 4.5;
    particles.push({
      kind: 'spark',
      x: sx,
      y: sy,
      prevX: sx,
      prevY: sy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      color: i % 2 === 0 ? '#ffe59c' : '#d4af37',
      size: 1.6 + Math.random() * 1.8,
      life: 1.0,
      decay: 0.024 + Math.random() * 0.02,
      gravity: 0.1,
      drag: 0.94
    });
  }
}

/**
 * Trigger celebratory Petal + Gold/Champagne/Burgundy Confetti Burst.
 * Guaranteed to trigger at most ONCE per Scratch Card target element.
 */
export function triggerFirecrackerCelebration(originX, originY, options = {}) {
  const onceTarget = options.onceTarget || options.canvas || null;
  if (onceTarget) {
    if (celebratedTargets.has(onceTarget)) return false;
    if (onceTarget.dataset && onceTarget.dataset.scratchCelebrated === '1') return false;
    celebratedTargets.add(onceTarget);
    try {
      if (onceTarget.dataset) onceTarget.dataset.scratchCelebrated = '1';
    } catch (_) {}
  } else {
    const now = Date.now();
    if (now - lastCelebrationStamp < 260) return false;
    lastCelebrationStamp = now;
  }

  getOverlayCanvas();
  playFirecrackerBurstSound();

  const win = typeof window !== 'undefined' ? window : null;
  const screenW = (win && win.innerWidth) || 400;
  const screenH = (win && win.innerHeight) || 700;

  const cx = originX != null ? originX : screenW / 2;
  const cy = originY != null ? originY : screenH * 0.45;
  const radiusX = Math.min(130, Math.max(75, screenW * 0.25));
  const radiusY = 58;

  // Wave 1 (Immediate): perimeter petal arc + confetti burst + warm shimmer
  spawnPetalWave(cx, cy, 14, radiusX, radiusY, 1.0);
  spawnConfettiWave(cx, cy, 22, radiusX, radiusY, 1.0);
  spawnGoldenShimmer(cx, cy, 18, radiusX, radiusY);

  // Staggered Waves 2 & 3: drifting floating petals & soft gold/burgundy confetti
  if (typeof setTimeout === 'function') {
    const t1 = setTimeout(() => {
      spawnPetalWave(cx, cy - 12, 12, radiusX * 1.08, radiusY, 0.92);
      spawnConfettiWave(cx, cy - 10, 16, radiusX * 1.05, radiusY, 0.9);
      ensureAnimationLoop();
    }, 140);
    const t2 = setTimeout(() => {
      spawnPetalWave(cx, cy - 18, 10, radiusX * 1.15, radiusY, 0.85);
      spawnConfettiWave(cx, cy - 16, 12, radiusX * 1.12, radiusY, 0.82);
      ensureAnimationLoop();
    }, 290);
    celebrationTimers.push(t1, t2);
  }

  ensureAnimationLoop();
  return true;
}

export const triggerRevealCelebration = triggerFirecrackerCelebration;

function drawPetal(c, p, alpha) {
  const scaleX = Math.max(0.28, Math.abs(Math.cos(p.tiltPhase)));
  c.save();
  c.globalAlpha = alpha;
  c.translate(p.x, p.y);
  c.rotate(p.rot);
  c.scale(scaleX, 1);

  const w = p.w;
  const h = p.h;
  c.fillStyle = p.color;
  if (typeof c.beginPath === 'function' && typeof c.quadraticCurveTo === 'function') {
    c.beginPath();
    c.moveTo(0, -h * 0.52);
    c.quadraticCurveTo(w * 0.72, -h * 0.1, 0, h * 0.52);
    c.quadraticCurveTo(-w * 0.72, -h * 0.1, 0, -h * 0.52);
    c.fill();
  } else if (typeof c.fillRect === 'function') {
    c.fillRect(-w * 0.4, -h * 0.4, w * 0.8, h * 0.8);
  }
  c.restore();
}

function drawConfetti(c, p, alpha) {
  const scaleY = Math.cos(p.flipPhase);
  c.save();
  c.globalAlpha = alpha;
  c.translate(p.x, p.y);
  c.rotate(p.rot);
  c.scale(1, Math.abs(scaleY) < 0.2 ? 0.2 : scaleY);
  c.fillStyle = p.color;

  if (p.shape === 'diamond' && typeof c.beginPath === 'function' && typeof c.lineTo === 'function') {
    const rw = p.w * 0.6;
    const rh = p.h * 0.6;
    c.beginPath();
    c.moveTo(0, -rh);
    c.lineTo(rw, 0);
    c.lineTo(0, rh);
    c.lineTo(-rw, 0);
    c.closePath?.();
    c.fill();
  } else if (typeof c.fillRect === 'function') {
    c.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
  }
  c.restore();
}

function ensureAnimationLoop() {
  if (animId) return;
  if (typeof requestAnimationFrame !== 'function') return;

  function loop() {
    if (!ctx || !canvas) {
      animId = null;
      return;
    }

    const win = typeof window !== 'undefined' ? window : null;
    const w = (win && win.innerWidth) || 400;
    const h = (win && win.innerHeight) || 800;

    if (typeof ctx.clearRect === 'function') {
      ctx.clearRect(0, 0, w, h);
    }

    const nextParticles = [];
    const sparkQueue = [];

    // Pass 1: Update all particles and draw petals + confetti with rich source-over
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.prevX = p.x;
      p.prevY = p.y;
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;

      if (p.kind === 'petal') {
        p.flutterPhase += p.flutterSpeed;
        p.tiltPhase += p.tiltSpeed;
        p.rot += p.rotSpeed;
        p.x += p.vx + Math.sin(p.flutterPhase) * p.flutterAmp;
        p.y += p.vy;
      } else if (p.kind === 'confetti') {
        p.flipPhase += p.flipSpeed;
        p.rot += p.rotSpeed;
        p.x += p.vx;
        p.y += p.vy;
      } else {
        p.x += p.vx;
        p.y += p.vy;
      }

      p.life -= p.decay;
      if (p.life <= 0 || p.y > h + 40) continue;

      nextParticles.push(p);
      const alpha = Math.max(0, Math.min(1, p.life < 0.28 ? p.life / 0.28 : 1));

      if (p.kind === 'petal') {
        drawPetal(ctx, p, alpha * 0.92);
      } else if (p.kind === 'confetti') {
        drawConfetti(ctx, p, alpha * 0.95);
      } else {
        sparkQueue.push({ p, alpha });
      }
    }
    particles = nextParticles;

    // Pass 2: Additive glow shimmer sparks
    if (sparkQueue.length > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = 0; i < sparkQueue.length; i++) {
        const { p, alpha } = sparkQueue[i];
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        if (typeof ctx.beginPath === 'function' && typeof ctx.moveTo === 'function' && typeof ctx.lineTo === 'function' && typeof ctx.stroke === 'function') {
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    if (particles.length > 0 || rockets.length > 0) {
      animId = requestAnimationFrame(loop);
    } else {
      animId = null;
      if (typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, w, h);
    }
  }

  animId = requestAnimationFrame(loop);
}

/**
 * Attach smooth interpolated scratching, fast grid-based threshold auto-reveal
 * (60–70%, default 64%), and single-fire petal & confetti celebration to any canvas.
 */
export function createSmoothScratchSurface(scratchCanvas, options = {}) {
  const noop = { reveal: () => {}, repaint: () => {}, isDone: () => false, hasMoved: () => false, destroy: () => {} };
  if (!scratchCanvas || typeof scratchCanvas.getContext !== 'function') return noop;

  const ctx2d = scratchCanvas.getContext('2d');
  if (!ctx2d) return noop;

  boundCanvases.add(scratchCanvas);

  const threshold = Math.max(0.60, Math.min(0.70, Number(options.threshold) || 0.64));
  const sizeTarget = options.sizeTarget || scratchCanvas;
  const GRID_COLS = 24;
  const GRID_ROWS = 12;
  const activeMinCol = 1;
  const activeMaxCol = GRID_COLS - 2;
  const activeMinRow = 1;
  const activeMaxRow = GRID_ROWS - 2;
  const totalActiveCells = (activeMaxCol - activeMinCol + 1) * (activeMaxRow - activeMinRow + 1);
  const grid = new Uint8Array(GRID_COLS * GRID_ROWS);

  let clearedActive = 0;
  let done = false;
  let hasScratchedAny = false;
  let isDrawing = false;
  let activePointerId = null;
  let lastPt = null;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let cssW = 280;
  let cssH = 120;
  let lastPointerTime = 0;
  let lastSparkTime = 0;
  let fadeTimer = null;

  const win = typeof window !== 'undefined' ? window : null;

  if (scratchCanvas.style) {
    scratchCanvas.style.touchAction = 'none';
  }

  function measureSize() {
    const r = typeof sizeTarget.getBoundingClientRect === 'function' ? sizeTarget.getBoundingClientRect() : null;
    const w = (r && r.width) || sizeTarget.clientWidth || scratchCanvas.offsetWidth || 280;
    const h = (r && r.height) || sizeTarget.clientHeight || scratchCanvas.offsetHeight || 120;
    return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
  }

  function paint(force = false) {
    if (done) return;
    if (hasScratchedAny && !force) return;
    const { w, h } = measureSize();
    if (w <= 1 || h <= 1) return;
    if (!force && cssW === w && cssH === h && scratchCanvas.width > 10 && hasPaintedOnce) return;

    cssW = w;
    cssH = h;
    const dpr = win ? Math.min(win.devicePixelRatio || 1, 2) : 1;
    scratchCanvas.width = Math.max(1, Math.floor(w * dpr));
    scratchCanvas.height = Math.max(1, Math.floor(h * dpr));

    if (typeof ctx2d.setTransform === 'function') {
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    } else if (typeof ctx2d.scale === 'function') {
      ctx2d.scale(dpr, dpr);
    }

    if (typeof ctx2d.globalCompositeOperation !== 'undefined') {
      ctx2d.globalCompositeOperation = 'source-over';
    }

    if (typeof options.paintFoil === 'function') {
      if (typeof ctx2d.createLinearGradient !== 'function' || typeof ctx2d.fillRect !== 'function') {
        hasPaintedOnce = true;
        return;
      }
      options.paintFoil(ctx2d, w, h, scratchCanvas);
    } else if (typeof ctx2d.createLinearGradient === 'function' && typeof ctx2d.fillRect === 'function') {
      const grad = ctx2d.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#c99738');
      grad.addColorStop(0.35, '#fae6aa');
      grad.addColorStop(0.68, '#b58425');
      grad.addColorStop(1, '#e5b850');
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);
    }
    hasPaintedOnce = true;
  }

  let hasPaintedOnce = false;

  function markCoverageAt(x, y, radius) {
    const cellW = cssW / GRID_COLS;
    const cellH = cssH / GRID_ROWS;
    const colStart = Math.max(0, Math.floor((x - radius) / cellW));
    const colEnd = Math.min(GRID_COLS - 1, Math.floor((x + radius) / cellW));
    const rowStart = Math.max(0, Math.floor((y - radius) / cellH));
    const rowEnd = Math.min(GRID_ROWS - 1, Math.floor((y + radius) / cellH));
    const rSq = radius * radius;

    for (let row = rowStart; row <= rowEnd; row++) {
      const cy = (row + 0.5) * cellH;
      const dy = cy - y;
      for (let col = colStart; col <= colEnd; col++) {
        const cx = (col + 0.5) * cellW;
        const dx = cx - x;
        if (dx * dx + dy * dy <= rSq) {
          const idx = row * GRID_COLS + col;
          if (!grid[idx]) {
            grid[idx] = 1;
            if (col >= activeMinCol && col <= activeMaxCol && row >= activeMinRow && row <= activeMaxRow) {
              clearedActive++;
            }
          }
        }
      }
    }
  }

  function reveal() {
    if (done) return;
    done = true;
    isDrawing = false;
    activePointerId = null;
    lastPt = null;

    const r = typeof scratchCanvas.getBoundingClientRect === 'function' ? scratchCanvas.getBoundingClientRect() : null;
    const cx = r && r.width ? r.left + r.width / 2 : null;
    const cy = r && r.height ? r.top + r.height / 2 : null;

    if (scratchCanvas.style) {
      scratchCanvas.style.transition = 'opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1)';
      scratchCanvas.style.opacity = '0';
      scratchCanvas.style.pointerEvents = 'none';
      if (options.hideOnReveal !== false) {
        fadeTimer = setTimeout(() => {
          if (scratchCanvas.style) scratchCanvas.style.display = 'none';
        }, 560);
      }
    }
    if (options.revealClass) {
      scratchCanvas.classList?.add(options.revealClass);
    }
    if (options.fallbackBtn && options.fallbackBtn.style) {
      options.fallbackBtn.style.display = 'none';
    }

    if (typeof options.onReveal === 'function') {
      options.onReveal({ cx, cy, canvas: scratchCanvas });
    }

    triggerFirecrackerCelebration(cx, cy, {
      onceTarget: options.burstOriginTarget || scratchCanvas
    });
  }

  function drawStrokeSegment(x0, y0, x1, y1, radius) {
    ctx2d.save?.();
    ctx2d.globalCompositeOperation = 'destination-out';

    if (typeof ctx2d.moveTo === 'function' && typeof ctx2d.lineTo === 'function' && typeof ctx2d.stroke === 'function') {
      ctx2d.lineCap = 'round';
      ctx2d.lineJoin = 'round';
      ctx2d.lineWidth = radius * 2;
      ctx2d.beginPath?.();
      ctx2d.moveTo(x0, y0);
      ctx2d.lineTo(x1, y1);
      ctx2d.stroke();
    } else if (typeof ctx2d.beginPath === 'function' && typeof ctx2d.arc === 'function' && typeof ctx2d.fill === 'function') {
      ctx2d.beginPath();
      ctx2d.arc(x1, y1, radius, 0, Math.PI * 2);
      ctx2d.fill();
    }

    ctx2d.restore?.();
  }

  function getPoint(e) {
    const r = typeof scratchCanvas.getBoundingClientRect === 'function'
      ? scratchCanvas.getBoundingClientRect()
      : { left: 0, top: 0, width: cssW, height: cssH };
    const pt = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
    if (!pt || typeof pt.clientX !== 'number') return null;
    if (r.width > 0 && cssW > 0 && Math.abs(r.width - cssW) > 4) {
      paint(false);
    }
    const scaleX = r.width > 0 ? cssW / r.width : 1;
    const scaleY = r.height > 0 ? cssH / r.height : 1;
    return {
      x: (pt.clientX - r.left) * scaleX,
      y: (pt.clientY - r.top) * scaleY,
      clientX: pt.clientX,
      clientY: pt.clientY
    };
  }

  function processMove(pt) {
    if (done || !pt) return;
    if (!hasPaintedOnce || scratchCanvas.width <= 1) paint(false);
    hasScratchedAny = true;

    const radius = options.brushRadius || Math.max(22, Math.min(34, cssW * 0.088));

    if (!lastPt) {
      drawStrokeSegment(pt.x, pt.y, pt.x + 0.01, pt.y + 0.01, radius);
      markCoverageAt(pt.x, pt.y, radius);
      lastPt = { x: pt.x, y: pt.y };
    } else {
      drawStrokeSegment(lastPt.x, lastPt.y, pt.x, pt.y, radius);
      const dist = Math.hypot(pt.x - lastPt.x, pt.y - lastPt.y);
      const step = Math.max(5, radius * 0.45);
      const steps = Math.max(1, Math.ceil(dist / step));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        markCoverageAt(
          lastPt.x + (pt.x - lastPt.x) * t,
          lastPt.y + (pt.y - lastPt.y) * t,
          radius
        );
      }
      lastPt = { x: pt.x, y: pt.y };
    }

    const now = Date.now();
    if (now - lastSparkTime >= 24) {
      lastSparkTime = now;
      emitPhuljhariSparks(pt.clientX, pt.clientY, 5);
    }

    if (clearedActive / totalActiveCells >= threshold) {
      reveal();
    }
  }

  function handleStart(e, isPointerEvt) {
    if (done) return;
    if (isPointerEvt) {
      lastPointerTime = Date.now();
      activePointerId = e.pointerId;
      try { scratchCanvas.setPointerCapture?.(e.pointerId); } catch (_) {}
    } else if (Date.now() - lastPointerTime < 500) {
      return;
    }

    const pt = getPoint(e);
    if (!pt) return;

    if (typeof options.onFirstInteract === 'function') {
      options.onFirstInteract(e);
    }

    isDrawing = true;
    moved = false;
    startX = pt.clientX;
    startY = pt.clientY;
    lastPt = null;
    processMove(pt);
  }

  function handleMove(e, isPointerEvt) {
    if (done || !isDrawing) return;
    if (isPointerEvt) {
      lastPointerTime = Date.now();
      if (activePointerId != null && e.pointerId != null && e.pointerId !== activePointerId) return;
    } else if (Date.now() - lastPointerTime < 500) {
      return;
    }

    const pt = getPoint(e);
    if (!pt) return;
    if (!moved && Math.hypot(pt.clientX - startX, pt.clientY - startY) > 6) {
      moved = true;
    }
    if (!isPointerEvt && e.cancelable) {
      try { e.preventDefault(); } catch (_) {}
    }
    processMove(pt);
  }

  function handleEnd(e, isPointerEvt) {
    if (isPointerEvt) {
      if (activePointerId != null && e && e.pointerId != null && e.pointerId !== activePointerId) return;
      try {
        if (activePointerId != null) scratchCanvas.releasePointerCapture?.(activePointerId);
      } catch (_) {}
      activePointerId = null;
    } else if (Date.now() - lastPointerTime < 500) {
      return;
    }
    isDrawing = false;
    lastPt = null;
  }

  const onPtrDown = e => handleStart(e, true);
  const onPtrMove = e => handleMove(e, true);
  const onPtrUp = e => handleEnd(e, true);
  const onMouseDown = e => handleStart(e, false);
  const onMouseMove = e => handleMove(e, false);
  const onMouseUp = e => handleEnd(e, false);
  const onTouchStart = e => handleStart(e, false);
  const onTouchMove = e => handleMove(e, false);
  const onTouchEnd = e => handleEnd(e, false);

  scratchCanvas.addEventListener('pointerdown', onPtrDown);
  scratchCanvas.addEventListener('pointermove', onPtrMove);
  scratchCanvas.addEventListener('mousedown', onMouseDown);
  scratchCanvas.addEventListener('mousemove', onMouseMove);
  scratchCanvas.addEventListener('touchstart', onTouchStart, { passive: true });
  scratchCanvas.addEventListener('touchmove', onTouchMove, { passive: false });
  scratchCanvas.addEventListener('touchend', onTouchEnd, { passive: true });
  scratchCanvas.addEventListener('touchcancel', onTouchEnd, { passive: true });

  if (win) {
    win.addEventListener('pointermove', onPtrMove, { passive: true });
    win.addEventListener('pointerup', onPtrUp, { passive: true });
    win.addEventListener('pointercancel', onPtrUp, { passive: true });
    win.addEventListener('mouseup', onMouseUp, { passive: true });
    win.addEventListener('touchend', onTouchEnd, { passive: true });
  }

  const onFallbackClick = e => {
    if (done) return;
    if (e) e.stopPropagation?.();
    reveal();
  };
  if (options.fallbackBtn && typeof options.fallbackBtn.addEventListener === 'function') {
    options.fallbackBtn.addEventListener('click', onFallbackClick);
  }

  const onTapClick = () => {
    if (done || moved) return;
    reveal();
  };
  const tapEl = options.tapTarget === true ? scratchCanvas : options.tapTarget;
  if (tapEl && typeof tapEl.addEventListener === 'function') {
    tapEl.addEventListener('click', onTapClick);
  }

  const onResize = () => {
    if (!done && !hasScratchedAny) paint(true);
  };
  if (win) win.addEventListener('resize', onResize, { passive: true });

  const initTimer1 = setTimeout(() => paint(false), 80);
  const initTimer2 = setTimeout(() => paint(false), 450);
  paint(false);

  return {
    reveal,
    repaint: (force = false) => paint(force),
    isDone: () => done,
    hasMoved: () => moved,
    destroy: () => {
      clearTimeout(initTimer1);
      clearTimeout(initTimer2);
      clearTimeout(fadeTimer);
      scratchCanvas.removeEventListener('pointerdown', onPtrDown);
      scratchCanvas.removeEventListener('pointermove', onPtrMove);
      scratchCanvas.removeEventListener('mousedown', onMouseDown);
      scratchCanvas.removeEventListener('mousemove', onMouseMove);
      scratchCanvas.removeEventListener('touchstart', onTouchStart);
      scratchCanvas.removeEventListener('touchmove', onTouchMove);
      scratchCanvas.removeEventListener('touchend', onTouchEnd);
      scratchCanvas.removeEventListener('touchcancel', onTouchEnd);
      if (win) {
        win.removeEventListener('pointermove', onPtrMove);
        win.removeEventListener('pointerup', onPtrUp);
        win.removeEventListener('pointercancel', onPtrUp);
        win.removeEventListener('mouseup', onMouseUp);
        win.removeEventListener('touchend', onTouchEnd);
        win.removeEventListener('resize', onResize);
      }
      if (options.fallbackBtn && typeof options.fallbackBtn.removeEventListener === 'function') {
        options.fallbackBtn.removeEventListener('click', onFallbackClick);
      }
      if (tapEl && typeof tapEl.removeEventListener === 'function') {
        tapEl.removeEventListener('click', onTapClick);
      }
    }
  };
}

/**
 * Universal scratch card detector and celebration attacher
 * Automatically attaches to any unbound scratch canvas / fallback reveal button.
 */
export function initUniversalScratchCracker(root = (typeof document !== 'undefined' ? document : null)) {
  if (!root || typeof root.querySelectorAll !== 'function') return () => {};

  const cleanups = [];

  function attachToCanvas(scratchCanvas) {
    if (!scratchCanvas || boundCanvases.has(scratchCanvas)) return;
    boundCanvases.add(scratchCanvas);

    let isScratching = false;
    let lastSparkTime = 0;

    function getCoords(e) {
      if (!scratchCanvas.getBoundingClientRect) return { x: 0, y: 0 };
      const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
      const clientX = touch ? touch.clientX : e.clientX;
      const clientY = touch ? touch.clientY : e.clientY;
      return { x: clientX, y: clientY };
    }

    function onStart(e) {
      if (celebratedTargets.has(scratchCanvas)) return;
      isScratching = true;
      const { x, y } = getCoords(e);
      emitPhuljhariSparks(x, y, 6);
    }

    function onMove(e) {
      if (!isScratching || celebratedTargets.has(scratchCanvas)) return;
      const now = Date.now();
      if (now - lastSparkTime < 28) return;
      lastSparkTime = now;
      const { x, y } = getCoords(e);
      emitPhuljhariSparks(x, y, 5);
    }

    function onEnd() {
      isScratching = false;
    }

    let observer = null;
    let pollId = null;

    function stopRevealWatchers() {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (pollId !== null) {
        clearInterval(pollId);
        pollId = null;
      }
    }

    function checkRevealed() {
      if (celebratedTargets.has(scratchCanvas)) {
        stopRevealWatchers();
        return;
      }
      const rect = scratchCanvas.getBoundingClientRect ? scratchCanvas.getBoundingClientRect() : null;
      const cx = rect ? rect.left + rect.width / 2 : null;
      const cy = rect ? rect.top + rect.height / 2 : null;

      const isHidden = (scratchCanvas.style && (scratchCanvas.style.display === 'none' || scratchCanvas.style.opacity === '0'))
        || scratchCanvas.classList?.contains('revealed')
        || scratchCanvas.classList?.contains('t9-cleared')
        || scratchCanvas.classList?.contains('t07-cleared')
        || (scratchCanvas.parentElement && (
          scratchCanvas.parentElement.classList?.contains('revealed') ||
          scratchCanvas.parentElement.classList?.contains('t9-cleared') ||
          scratchCanvas.parentElement.classList?.contains('t07-cleared')
        ));

      if (isHidden) {
        triggerFirecrackerCelebration(cx, cy, { onceTarget: scratchCanvas });
        stopRevealWatchers();
      }
    }

    scratchCanvas.addEventListener('mousedown', onStart);
    scratchCanvas.addEventListener('mousemove', onMove);
    const win = typeof window !== 'undefined' ? window : null;
    if (win) win.addEventListener('mouseup', onEnd);

    scratchCanvas.addEventListener('touchstart', onStart, { passive: true });
    scratchCanvas.addEventListener('touchmove', onMove, { passive: true });
    scratchCanvas.addEventListener('touchend', onEnd, { passive: true });
    scratchCanvas.addEventListener('touchcancel', onEnd, { passive: true });

    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(checkRevealed);
      observer.observe(scratchCanvas, { attributes: true, attributeFilter: ['class', 'style'] });
      if (scratchCanvas.parentElement) {
        observer.observe(scratchCanvas.parentElement, { attributes: true, attributeFilter: ['class', 'style'] });
      }
    }

    pollId = setInterval(checkRevealed, 350);

    cleanups.push(() => {
      scratchCanvas.removeEventListener('mousedown', onStart);
      scratchCanvas.removeEventListener('mousemove', onMove);
      if (win) win.removeEventListener('mouseup', onEnd);
      scratchCanvas.removeEventListener('touchstart', onStart);
      scratchCanvas.removeEventListener('touchmove', onMove);
      scratchCanvas.removeEventListener('touchend', onEnd);
      scratchCanvas.removeEventListener('touchcancel', onEnd);
      stopRevealWatchers();
    });
  }

  const selector = [
    'canvas.t9-scratch-canvas',
    'canvas.t07-scratch-canvas',
    'canvas.t11-scratch-canvas',
    'canvas.t12-scratch-canvas',
    'canvas.t13-scratch-canvas',
    'canvas.t14-scratch-canvas',
    '.t04-scratch-box canvas',
    '.t05-scratch canvas',
    'canvas[id*="scratch"]',
    'canvas[class*="scratch"]',
    'canvas[aria-label*="Scratch" i]'
  ].join(',');

  const canvases = Array.from(root.querySelectorAll(selector) || []);
  canvases.forEach(attachToCanvas);

  const btnSelector = '[data-reveal], [id*="scratch-btn"], [id*="scratch-fallback"], .t05-sbtn, .t13-scratch-fallback-btn';
  const buttons = Array.from(root.querySelectorAll(btnSelector) || []);
  buttons.forEach(btn => {
    const onClick = () => {
      const siblingCanvas = btn.parentElement?.querySelector?.('canvas') || btn.closest?.('[class*="scratch"]')?.querySelector?.('canvas');
      const onceTarget = siblingCanvas || btn;
      const rect = btn.getBoundingClientRect ? btn.getBoundingClientRect() : null;
      const cx = rect ? rect.left + rect.width / 2 : null;
      const cy = rect ? rect.top + rect.height / 2 : null;
      triggerFirecrackerCelebration(cx, cy, { onceTarget });
    };
    btn.addEventListener('click', onClick);
    cleanups.push(() => btn.removeEventListener('click', onClick));
  });

  return function cleanup() {
    cleanups.forEach(fn => fn());
    celebrationTimers.forEach(clearTimeout);
    celebrationTimers = [];
  };
}

if (typeof window !== 'undefined') {
  window.RoyalScratchCracker = {
    emitPhuljhariSparks,
    playPhuljhariCrackle,
    playFirecrackerBurstSound,
    triggerFirecrackerCelebration,
    triggerRevealCelebration,
    createSmoothScratchSurface,
    initUniversalScratchCracker
  };
}
