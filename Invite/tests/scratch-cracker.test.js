import test from 'node:test';
import assert from 'node:assert/strict';

test('scratch-cracker module exports expected functions', async () => {
  const mod = await import('../utils/scratch-cracker.js');
  assert.equal(typeof mod.emitPhuljhariSparks, 'function');
  assert.equal(typeof mod.playPhuljhariCrackle, 'function');
  assert.equal(typeof mod.playFirecrackerBurstSound, 'function');
  assert.equal(typeof mod.triggerFirecrackerCelebration, 'function');
  assert.equal(typeof mod.initUniversalScratchCracker, 'function');
});

test('emitPhuljhariSparks and triggerFirecrackerCelebration run safely in headless environment', async () => {
  const mod = await import('../utils/scratch-cracker.js');

  // Should safely execute without throwing even without DOM/canvas in Node
  assert.doesNotThrow(() => {
    mod.emitPhuljhariSparks(150, 200, 8);
    mod.playPhuljhariCrackle();
    mod.playFirecrackerBurstSound();
    mod.triggerFirecrackerCelebration(200, 300);
  });
});

test('initUniversalScratchCracker discovers scratch canvas and fallback buttons in fake DOM', async () => {
  const mod = await import('../utils/scratch-cracker.js');

  const listeners = {};
  const fakeCanvas = {
    className: 't14-scratch-canvas',
    classList: {
      contains: (cls) => cls === 't14-scratch-canvas',
      add: () => {}
    },
    style: {},
    getBoundingClientRect: () => ({ left: 50, top: 100, width: 280, height: 120 }),
    addEventListener: (evt, cb) => {
      listeners[evt] = cb;
    },
    removeEventListener: (evt) => {
      delete listeners[evt];
    }
  };

  const fakeButton = {
    getAttribute: () => 'true',
    getBoundingClientRect: () => ({ left: 100, top: 250, width: 120, height: 40 }),
    addEventListener: (evt, cb) => {
      listeners['btn_' + evt] = cb;
    },
    removeEventListener: (evt) => {
      delete listeners['btn_' + evt];
    }
  };

  const fakeRoot = {
    querySelectorAll: (selector) => {
      if (selector.includes('canvas')) return [fakeCanvas];
      if (selector.includes('btn')) return [fakeButton];
      return [];
    }
  };

  const cleanup = mod.initUniversalScratchCracker(fakeRoot);
  assert.equal(typeof cleanup, 'function');

  // Simulate mouse scratch
  if (listeners['mousedown']) {
    listeners['mousedown']({ clientX: 120, clientY: 150 });
  }
  if (listeners['mousemove']) {
    listeners['mousemove']({ clientX: 125, clientY: 152 });
  }

  // Simulate button reveal
  if (listeners['btn_click']) {
    listeners['btn_click']();
  }

  cleanup();
});

test('createSmoothScratchSurface provides continuous stroke interpolation, 64% auto-reveal threshold, and single-fire celebration guard', async () => {
  const mod = await import('../utils/scratch-cracker.js');
  const listeners = {};
  const strokeOps = [];

  const mockCtx = {
    globalCompositeOperation: 'source-over',
    lineCap: '',
    lineJoin: '',
    lineWidth: 0,
    scale: () => {},
    setTransform: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    fillRect: () => {},
    fillText: () => {},
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    moveTo: (x, y) => strokeOps.push(['moveTo', x, y]),
    lineTo: (x, y) => strokeOps.push(['lineTo', x, y]),
    stroke: () => strokeOps.push(['stroke']),
    arc: () => {},
    fill: () => {}
  };

  const mockCanvas = {
    style: {},
    dataset: {},
    width: 300,
    height: 120,
    offsetWidth: 300,
    offsetHeight: 120,
    classList: { add: () => {} },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 120 }),
    getContext: () => mockCtx,
    addEventListener: (evt, cb) => { listeners[evt] = cb; },
    removeEventListener: (evt) => { delete listeners[evt]; }
  };

  let revealCalls = 0;
  const ctrl = mod.createSmoothScratchSurface(mockCanvas, {
    threshold: 0.64,
    onReveal: () => { revealCalls++; }
  });

  // Short small scratch in one corner must NOT trigger reveal yet
  listeners['pointerdown']?.({ pointerId: 1, clientX: 20, clientY: 20 });
  listeners['pointermove']?.({ pointerId: 1, clientX: 40, clientY: 25 });
  assert.equal(ctrl.isDone(), false, 'Partial corner scratch should not complete before 64%');
  assert.ok(strokeOps.some(op => op[0] === 'stroke'), 'Continuous stroke interpolation must draw connected segments');

  // Sweep across rows to cross 64% threshold
  for (const y of [25, 60, 95]) {
    for (let x = 30; x <= 275; x += 35) {
      listeners['pointermove']?.({ pointerId: 1, clientX: x, clientY: y });
    }
  }
  assert.equal(ctrl.isDone(), true, 'Scratching >= 64% area must auto-reveal');
  assert.equal(revealCalls, 1, 'onReveal must fire strictly once');

  // Re-touching already-revealed card or re-triggering celebration on same target must do nothing
  listeners['pointerdown']?.({ pointerId: 2, clientX: 150, clientY: 60 });
  listeners['pointermove']?.({ pointerId: 2, clientX: 200, clientY: 60 });
  const repeatBurst = mod.triggerFirecrackerCelebration(150, 60, { onceTarget: mockCanvas });
  assert.equal(revealCalls, 1, 'Subsequent touches on revealed card must not re-fire reveal');
  assert.equal(repeatBurst, false, 'Celebration must be guarded to trigger only once per Scratch Card');

  ctrl.destroy();
});

test('all 10 scratch card templates integrate shared smooth scratch controller', async () => {
  const fs = await import('node:fs');
  const ids = ['01', '02', '05', '06', '07', '11', '12', '13', '14', '15'];
  for (const id of ids) {
    const src = fs.readFileSync(`templates/template-${id}.js`, 'utf8');
    assert.ok(src.includes('createSmoothScratchSurface'), `template-${id}.js must use createSmoothScratchSurface`);
  }
});
