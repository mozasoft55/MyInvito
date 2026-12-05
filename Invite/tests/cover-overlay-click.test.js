import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function createMockElement(id = '', classes = [], attrs = {}) {
  const classSet = new Set(classes);
  const listeners = new Map();
  const attributes = new Map(Object.entries(attrs));
  const children = [];

  const el = {
    id,
    tagName: 'DIV',
    dataset: {},
    style: {
      setProperty(k, v) { this[k] = v; },
      removeProperty(k) { delete this[k]; }
    },
    clientWidth: 390,
    clientHeight: 844,
    offsetWidth: 100,
    scrollWidth: 80,
    scrollTop: 0,
    scrollHeight: 2000,
    isConnected: true,
    disabled: false,
    hidden: false,
    children,
    parentNode: null,
    parentElement: null,
    classList: {
      add(...cs) { cs.forEach(c => classSet.add(c)); },
      remove(...cs) { cs.forEach(c => classSet.delete(c)); },
      toggle(c, force) {
        if (force === undefined) {
          if (classSet.has(c)) classSet.delete(c);
          else classSet.add(c);
          return classSet.has(c);
        }
        if (force) classSet.add(c);
        else classSet.delete(c);
        return force;
      },
      contains(c) { return classSet.has(c); }
    },
    setAttribute(k, v) {
      attributes.set(k, String(v));
      if (k.startsWith('data-')) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        el.dataset[camel] = String(v);
      }
    },
    getAttribute(k) {
      return attributes.has(k) ? attributes.get(k) : null;
    },
    removeAttribute(k) {
      attributes.delete(k);
    },
    hasAttribute(k) {
      return attributes.has(k);
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      if (!listeners.has(type)) return;
      listeners.set(type, listeners.get(type).filter(f => f !== fn));
    },
    dispatch(type, eventInit = {}) {
      const evt = {
        type,
        target: el,
        currentTarget: el,
        defaultPrevented: false,
        propagationStopped: false,
        preventDefault() { this.defaultPrevented = true; },
        stopPropagation() { this.propagationStopped = true; },
        ...eventInit
      };
      const list = listeners.get(type) || [];
      for (const fn of [...list]) {
        fn.call(el, evt);
      }
      if (type === 'click' && typeof el.onclick === 'function') {
        el.onclick.call(el, evt);
      }
      return evt;
    },
    closest(selector) {
      const tokens = String(selector).split(',').map(s => s.trim()).filter(Boolean);
      let cur = el;
      while (cur) {
        for (const tok of tokens) {
          if (matchesSimpleSelector(cur, tok)) return cur;
        }
        cur = cur.parentElement || cur.parentNode;
      }
      return null;
    },
    appendChild(child) {
      if (child && typeof child === 'object') {
        child.parentNode = el;
        child.parentElement = el;
        children.push(child);
      }
      return child;
    },
    insertBefore(newNode, refNode) {
      const idx = children.indexOf(refNode);
      if (newNode && typeof newNode === 'object') {
        newNode.parentNode = el;
        newNode.parentElement = el;
        if (idx >= 0) children.splice(idx, 0, newNode);
        else children.push(newNode);
      }
      return newNode;
    },
    remove() {
      el.isConnected = false;
    },
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 390, height: 844, bottom: 844, right: 390 };
    },
    getContext() {
      return {
        setTransform() {},
        scale() {},
        clearRect() {},
        fillRect() {},
        beginPath() {},
        arc() {},
        fill() {},
        stroke() {},
        moveTo() {},
        lineTo() {},
        save() {},
        restore() {},
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; }
      };
    },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  return el;
}

function matchesSimpleSelector(el, sel) {
  if (!el) return false;
  if (sel.includes(' ')) {
    const parts = sel.split(/\s+/);
    const last = parts[parts.length - 1];
    return matchesSimpleSelector(el, last);
  }
  const attrMatch = sel.match(/\[([^\]=]+)(?:="([^"]*)")?\]/);
  if (attrMatch) {
    const [, attr, val] = attrMatch;
    if (!el.hasAttribute?.(attr)) return false;
    if (val !== undefined && el.getAttribute(attr) !== val) return false;
    const stripped = sel.replace(attrMatch[0], '');
    if (!stripped) return true;
    return matchesSimpleSelector(el, stripped);
  }
  if (sel.startsWith('#')) {
    return el.id === sel.slice(1);
  }
  if (sel.startsWith('.')) {
    const clsList = sel.slice(1).split('.');
    return clsList.every(c => el.classList?.contains(c));
  }
  if (/^[a-z]+$/i.test(sel)) {
    return String(el.tagName || '').toLowerCase() === sel.toLowerCase();
  }
  return false;
}

function withMockEnv(run) {
  const prevWindow = global.window;
  const prevDocument = global.document;
  const prevAudio = global.Audio;
  const prevImage = global.Image;
  const prevRaf = global.requestAnimationFrame;
  const prevCancelRaf = global.cancelAnimationFrame;
  const prevIO = global.IntersectionObserver;
  const prevSetTimeout = global.setTimeout;
  const prevClearTimeout = global.clearTimeout;
  const prevSetInterval = global.setInterval;
  const prevClearInterval = global.clearInterval;

  const activeTimeouts = new Set();
  const activeIntervals = new Set();
  const dispatchedEvents = [];
  const musicStartCalls = [];
  const audioPlayCalls = [];

  const body = createMockElement('body', []);
  const htmlEl = createMockElement('html', []);

  const mockWin = {
    innerWidth: 390,
    innerHeight: 844,
    devicePixelRatio: 1,
    scrollY: 0,
    scrollTo() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent(evt) {
      dispatchedEvents.push(evt);
      return true;
    },
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    setTimeout: (...args) => global.setTimeout(...args),
    clearTimeout: (...args) => global.clearTimeout(...args),
    setInterval: (...args) => global.setInterval(...args),
    clearInterval: (...args) => global.clearInterval(...args),
    matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({ fontSize: '16px', getPropertyValue: () => '' }),
    __startWeddingMusic(force) {
      musicStartCalls.push(force);
    }
  };

  const mockDoc = {
    documentElement: htmlEl,
    body,
    hidden: false,
    fonts: { ready: Promise.resolve(), load: () => Promise.resolve() },
    createElement(tag) {
      const node = createMockElement('', [], {});
      node.tagName = String(tag || 'DIV').toUpperCase();
      return node;
    },
    getElementById() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener() {},
    removeEventListener() {}
  };

  class MockAudio {
    constructor(src) {
      this.src = src;
      this.paused = true;
      this.loop = false;
      this.volume = 1;
    }
    setAttribute() {}
    addEventListener() {}
    removeEventListener() {}
    play() {
      this.paused = false;
      audioPlayCalls.push(this.src);
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }

  class MockImage {
    set src(_) {}
  }

  global.window = mockWin;
  global.document = mockDoc;
  global.Audio = MockAudio;
  global.Image = MockImage;
  global.requestAnimationFrame = () => 1;
  global.cancelAnimationFrame = () => {};
  global.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  global.setTimeout = (fn, ms, ...args) => {
    const id = prevSetTimeout(() => {
      activeTimeouts.delete(id);
      fn(...args);
    }, ms);
    activeTimeouts.add(id);
    return id;
  };
  global.clearTimeout = (id) => {
    activeTimeouts.delete(id);
    prevClearTimeout(id);
  };
  global.setInterval = (fn, ms, ...args) => {
    const id = prevSetInterval(fn, ms, ...args);
    activeIntervals.add(id);
    return id;
  };
  global.clearInterval = (id) => {
    activeIntervals.delete(id);
    prevClearInterval(id);
  };

  try {
    return run({
      mockWin,
      mockDoc,
      dispatchedEvents,
      musicStartCalls,
      audioPlayCalls
    });
  } finally {
    for (const id of activeTimeouts) prevClearTimeout(id);
    for (const id of activeIntervals) prevClearInterval(id);
    global.window = prevWindow;
    global.document = prevDocument;
    global.Audio = prevAudio;
    global.Image = prevImage;
    global.requestAnimationFrame = prevRaf;
    global.cancelAnimationFrame = prevCancelRaf;
    global.IntersectionObserver = prevIO;
    global.setTimeout = prevSetTimeout;
    global.clearTimeout = prevClearTimeout;
    global.setInterval = prevSetInterval;
    global.clearInterval = prevClearInterval;
  }
}

const samplePayload = {
  guest: { name: 'Riya Sen', persons: 2, with_family: false },
  wedding: {
    bride_name: 'Ananya',
    groom_name: 'Rohan',
    date: '2027-02-14',
    time: '7:30 PM',
    venue: 'Grand Palace',
    address: 'Kolkata',
    music_url: './music/din-shagna-da.mp3'
  },
  events: [{ event_name: 'Wedding', event_date: '2027-02-14', event_time: '7:30 PM' }]
};

test('All 15 templates include cover/first-page keyboard accessibility and pointer styling', async () => {
  const checks = [
    { file: 'template-01.js', htmlRe: /<div id="intro"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/, cssRe: /#intro\s*\{[^}]*cursor:\s*pointer/ },
    { file: 'template-02.js', htmlRe: /data-index="\$\{i\}"\$\{i \? '' : ' tabindex="0" aria-label="Open invitation" data-open'\}/, cssRe: /\.sp\[data-index="0"\]\{[^}]*cursor:\s*pointer/ },
    { file: 'template-03.js', htmlRe: /<div id="intro"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/, cssRe: /#intro\s*\{[^}]*cursor:\s*pointer/ },
    { file: 'template-04.js', htmlRe: /<div id="intro"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/, cssRe: /#intro\s*\{[^}]*cursor:\s*pointer/ },
    { file: 'template-05.js', htmlRe: /<div id="cv"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/, cssRe: /#cv\s*\{[^}]*cursor:\s*pointer/ },
    { file: 'template-06.js', htmlRe: /<div class="t9-entry"[^>]*tabindex="0"[^>]*data-open/, cssRe: /\.t9-entry\{[^}]*cursor:\s*pointer/ },
    { file: 'template-07.js', htmlRe: /<div id="t07LightsOffOverlay"[^>]*tabindex="0"[^>]*data-open/, cssRe: /\.t07-entry\s*\{[^}]*cursor:\s*pointer/ },
    { file: 'template-08.js', htmlRe: /<div class="t8-gate"[^>]*tabindex="0"[^>]*data-open/, cssRe: /\.t8-gate\{[^}]*cursor:\s*pointer/ },
    { file: 'template-09.js', htmlRe: /<div id="cv" class="t9-cv t9-gate"[^>]*tabindex="0"[^>]*data-open/, cssRe: /\.t9-gate\{[^}]*cursor:\s*pointer/ },
    { file: 'template-10.js', htmlRe: /<div class="t10-gate"[^>]*tabindex="0"[^>]*data-open/, cssRe: /\.t10-gate\{[^}]*cursor:\s*pointer/ },
    { file: 'template-11.js', htmlRe: /<div id="t11-intro"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/, cssRe: /#t11-intro\s*\{[^}]*cursor:\s*pointer/ },
    { file: 'template-12.js', htmlRe: /<div class="t12-intro" id="t12-intro"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/, cssRe: /\.t12-intro\s*\{[^}]*cursor:\s*pointer/ },
    { file: 'template-13.js', htmlRe: /<div class="t13-intro" id="t13-intro"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/, cssRe: /\.t13-intro\s*\{[^}]*cursor:\s*pointer/ },
    { file: 'template-14.js', htmlRe: /<div class="t14-intro" id="t14-intro"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/, cssRe: /\.t14-intro\s*\{[^}]*cursor:\s*pointer/ },
    { file: 'template-15.js', htmlRe: /<section class="t15-section" id="t15-p1"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/, cssRe: /\.t15-stage\.locked #t15-p1[^}]*cursor:\s*pointer/ }
  ];

  for (const { file, htmlRe, cssRe } of checks) {
    const src = fs.readFileSync(path.join(rootDir, 'templates', file), 'utf8');
    assert.match(src, htmlRe, `${file} cover overlay must have keyboard/a11y attributes and data-open`);
    assert.match(src, cssRe, `${file} cover overlay must have cursor: pointer`);
  }

  const t15Html = fs.readFileSync(path.join(rootDir, 'template-15.html'), 'utf8');
  assert.match(t15Html, /<section id="p1"[^>]*role="button"[^>]*tabindex="0"[^>]*data-open/);
  assert.match(t15Html, /\.stage\.locked #p1\{cursor:pointer/);
});

test('Template 01: clicking or pressing Enter/Space anywhere on #intro opens card and starts music', async () => {
  const { mount } = await import('../templates/template-01.js');
  for (const mode of ['click', 'touchend', 'Enter', 'Space']) {
    withMockEnv(({ dispatchedEvents, musicStartCalls }) => {
      const stage = createMockElement('stage');
      const intro = createMockElement('intro');
      const seal = createMockElement('seal');
      const hs = createMockElement('hs', ['hit'], { 'data-open': '' });
      const hp = createMockElement('hp', ['hit'], { 'data-open': '' });
      const root = createMockElement('root');
      const map = { '#stage': stage, '#intro': intro, '#seal': seal, '#hs': hs, '#hp': hp };
      root.querySelector = sel => map[sel] || null;
      root.querySelectorAll = sel => (sel === '[data-open]' ? [intro, hs, hp] : []);

      const cleanup = mount(root, samplePayload);
      if (mode === 'click') intro.dispatch('click');
      else if (mode === 'touchend') intro.dispatch('touchend');
      else intro.dispatch('keydown', { key: mode === 'Space' ? ' ' : 'Enter' });

      assert.equal(intro.classList.contains('go'), true, `t01 intro should open on ${mode}`);
      assert.equal(seal.classList.contains('go'), true, `t01 seal should animate on ${mode}`);
      assert.equal(musicStartCalls.length, 1, `t01 music should start once on ${mode}`);
      assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'), `t01 should unveil on ${mode}`);
      cleanup();
    });
  }
});

test('Template 02: clicking or pressing Enter/Space on first page background (outside buttons/dots) opens page 1 and starts music', async () => {
  const { mount } = await import('../templates/template-02.js');
  for (const mode of ['click', 'Enter', 'Space']) {
    withMockEnv(({ dispatchedEvents, musicStartCalls }) => {
      const sp0 = createMockElement('', ['sp', 'on'], { 'data-index': '0' });
      const sp1 = createMockElement('', ['sp'], { 'data-index': '1' });
      const titleArea = createMockElement('', ['cap']);
      sp0.appendChild(titleArea);
      const dotBtn = createMockElement('', ['dot-btn'], { 'data-next': '2' });
      sp0.appendChild(dotBtn);

      const root = createMockElement('root');
      root.querySelector = sel => (sel === '#aud' ? createMockElement('aud') : null);
      root.querySelectorAll = sel => (sel === '.sp' ? [sp0, sp1] : []);

      const cleanup = mount(root, samplePayload);
      if (mode === 'click') {
        root.dispatch('click', { target: titleArea });
      } else {
        root.dispatch('keydown', { target: sp0, key: mode === 'Space' ? ' ' : 'Enter' });
      }

      assert.equal(sp0.classList.contains('out'), true, `t02 sp0 should transition out on ${mode}`);
      assert.equal(musicStartCalls.length, 1, `t02 music should start on ${mode}`);
      assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'));
      cleanup();
    });
  }
});

test('Template 03: clicking or pressing Enter/Space anywhere on #intro opens doors and starts music', async () => {
  const { mount } = await import('../templates/template-03.js');
  for (const mode of ['click', 'touchend', 'Enter', 'Space']) {
    withMockEnv(({ dispatchedEvents, musicStartCalls }) => {
      const stage = createMockElement('stage');
      const intro = createMockElement('intro');
      const hs = createMockElement('hs');
      const hp = createMockElement('hp');
      const root = createMockElement('root');
      const map = { '#stage': stage, '#intro': intro, '#hs': hs, '#hp': hp };
      root.querySelector = sel => map[sel] || null;
      root.querySelectorAll = () => [];

      const cleanup = mount(root, samplePayload);
      if (mode === 'click') intro.dispatch('click');
      else if (mode === 'touchend') intro.dispatch('touchend');
      else intro.dispatch('keydown', { key: mode === 'Space' ? ' ' : 'Enter' });

      assert.equal(stage.classList.contains('opening'), true, `t03 stage should open on ${mode}`);
      assert.equal(musicStartCalls.length, 1, `t03 music should start on ${mode}`);
      assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'));
      cleanup();
    });
  }
});

test('Template 04: clicking or pressing Enter/Space anywhere on #intro triggers butterfly flight and music', async () => {
  const { mount } = await import('../templates/template-04.js');
  for (const mode of ['click', 'touchend', 'Enter', 'Space']) {
    withMockEnv(({ dispatchedEvents, musicStartCalls }) => {
      const stage = createMockElement('stage');
      const intro = createMockElement('intro');
      const bf = createMockElement('bf');
      const pill = createMockElement('pill');
      const root = createMockElement('root');
      const map = { '#stage': stage, '#intro': intro, '#bf': bf, '#pill': pill };
      root.querySelector = sel => map[sel] || null;
      root.querySelectorAll = () => [];

      const cleanup = mount(root, samplePayload);
      if (mode === 'click') intro.dispatch('click');
      else if (mode === 'touchend') intro.dispatch('touchend');
      else intro.dispatch('keydown', { key: mode === 'Space' ? ' ' : 'Enter' });

      assert.equal(bf.classList.contains('fast'), true, `t04 bf should animate on ${mode}`);
      assert.equal(musicStartCalls.length, 1, `t04 music should start on ${mode}`);
      assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'));
      cleanup();
    });
  }
});

test('Template 05: clicking or pressing Enter/Space anywhere on #cv splits cover and starts music', async () => {
  const { mount } = await import('../templates/template-05.js');
  for (const mode of ['click', 'touchend', 'Enter', 'Space']) {
    withMockEnv(({ dispatchedEvents, musicStartCalls }) => {
      const root = createMockElement('t05-root');
      const st = createMockElement('st');
      const cv = createMockElement('cv');
      const sl = createMockElement('sl');
      const map = { '#t05-root': root, '#st': st, '#cv': cv, '#sl': sl };
      root.querySelector = sel => map[sel] || null;
      root.querySelectorAll = () => [];

      const cleanup = mount(root, samplePayload);
      if (mode === 'click') cv.dispatch('click');
      else if (mode === 'touchend') cv.dispatch('touchend');
      else cv.dispatch('keydown', { key: mode === 'Space' ? ' ' : 'Enter' });

      assert.equal(cv.classList.contains('o'), true, `t05 cover should open on ${mode}`);
      assert.equal(musicStartCalls.length, 1, `t05 music should start on ${mode}`);
      assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'));
      cleanup();
    });
  }
});

test('Template 06: clicking or pressing Enter/Space on .t9-entry opens gate while .t9-lang clicks do not', async () => {
  const { mount } = await import('../templates/template-06.js');
  withMockEnv(({ dispatchedEvents }) => {
    const entry = createMockElement('', ['t9-entry']);
    const langWrap = createMockElement('', ['t9-lang']);
    const langBtn = createMockElement('', [], { 'data-setlang': 'bn' });
    langWrap.appendChild(langBtn);
    entry.appendChild(langWrap);

    const host = createMockElement('host', ['t9', 't9-locked'], { 'data-lang': 'en', 'data-order-ref': 'ORD-1' });
    const bindi = createMockElement('', ['t9-bindi'], { 'data-open': '' });
    const note = createMockElement('', ['t9-gate-note']);
    const map = { '.t9-entry': entry, '[data-open]': bindi, '.t9-gate-note': note };
    host.querySelector = sel => map[sel] || null;
    host.querySelectorAll = () => [];

    const cleanup = mount(host, samplePayload);

    // Language button inside .t9-entry must NOT open gate
    entry.dispatch('click', { target: langBtn });
    assert.equal(entry.classList.contains('t9-open'), false, 'clicking .t9-lang must not open gate');

    // Pressing Enter on .t9-entry opens gate
    entry.dispatch('keydown', { key: 'Enter', target: entry });
    assert.equal(entry.classList.contains('t9-open'), true, 'Enter on .t9-entry should open gate');
    assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'));
    cleanup();
  });
});

test('Template 07: clicking or pressing Enter/Space anywhere on #t07LightsOffOverlay opens doors', async () => {
  const { mount } = await import('../templates/template-07.js');
  for (const mode of ['click', 'touchend', 'Enter', 'Space']) {
    withMockEnv(({ dispatchedEvents }) => {
      const root = createMockElement('root', ['t07-root']);
      const overlay = createMockElement('t07LightsOffOverlay', ['t07-entry', 't07-unlit']);
      const map = { '#t07LightsOffOverlay': overlay };
      root.querySelector = sel => map[sel] || null;
      root.querySelectorAll = () => [];

      const cleanup = mount(root, samplePayload);
      if (mode === 'click') overlay.dispatch('click', { target: overlay });
      else if (mode === 'touchend') overlay.dispatch('touchend', { target: overlay });
      else overlay.dispatch('keydown', { key: mode === 'Space' ? ' ' : 'Enter' });

      assert.equal(overlay.classList.contains('t07-lit'), true, `t07 overlay should ignite on ${mode}`);
      assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'));
      cleanup();
    });
  }
});

test('Templates 08, 09, 10: clicking or pressing Enter/Space anywhere on gate overlay opens doors and unveils', async () => {
  for (const [id, gateCls, openCls] of [
    ['08', 't8-gate', 't8-open'],
    ['09', 't9-gate', 't9-open'],
    ['10', 't10-gate', 't10-open']
  ]) {
    const { mount } = await import(`../templates/template-${id}.js`);
    for (const mode of ['click', 'touchend', 'Enter', 'Space']) {
      withMockEnv(({ dispatchedEvents }) => {
        const host = createMockElement('host', [`t${Number(id)}`]);
        const gate = createMockElement('', [gateCls]);
        const seal = createMockElement('', [], { 'data-open': '' });
        const map = { [`.${gateCls}`]: gate, '[data-open]': seal };
        host.querySelector = sel => map[sel] || null;
        host.querySelectorAll = sel => (sel === '[data-open]' ? [gate, seal] : []);

        const cleanup = mount(host, samplePayload);
        if (mode === 'click') gate.dispatch('click', { target: gate });
        else if (mode === 'touchend') gate.dispatch('touchend', { target: gate });
        else gate.dispatch('keydown', { key: mode === 'Space' ? ' ' : 'Enter' });

        assert.equal(gate.classList.contains(openCls), true, `t${id} gate should open on ${mode}`);
        assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'), `t${id} should unveil on ${mode}`);
        cleanup();
      });
    }
  }
});

test('Templates 11, 12, 13, 14: clicking or pressing Enter/Space anywhere on intro opens gate and starts music (Skip Intro excluded)', async () => {
  const configs = [
    { id: '11', stageId: '#t11-stage', introId: '#t11-intro', skipId: 't11-skip-btn', activeTarget: 'stage', activeCls: 't11-lit' },
    { id: '12', stageId: '#t12-stage', introId: '#t12-intro', skipId: 't12-skip-btn', activeTarget: 'intro', activeCls: 't12-go' },
    { id: '13', stageId: '#t13-stage', introId: '#t13-intro', skipId: 't13-skip-btn', activeTarget: 'intro', activeCls: 't13-go' },
    { id: '14', stageId: '#t14-stage', introId: '#t14-intro', skipId: 't14-skip-btn', activeTarget: 'intro', activeCls: 'ready' }
  ];

  for (const cfg of configs) {
    const { mount } = await import(`../templates/template-${cfg.id}.js`);
    for (const mode of ['click', 'touchend', 'Enter', 'Space']) {
      withMockEnv(({ dispatchedEvents, musicStartCalls }) => {
        const root = createMockElement('root');
        const stage = createMockElement(cfg.stageId.slice(1));
        const intro = createMockElement(cfg.introId.slice(1));
        const skipBtn = createMockElement(cfg.skipId, [`t${cfg.id}-skip-btn`]);
        intro.appendChild(skipBtn);

        const map = {
          [cfg.stageId]: stage,
          [cfg.introId]: intro,
          [`#${cfg.skipId}`]: skipBtn
        };
        root.querySelector = sel => map[sel] || null;
        root.querySelectorAll = () => [];
        stage.querySelector = sel => map[sel] || null;
        stage.querySelectorAll = () => [];

        const cleanup = mount(root, samplePayload);
        if (mode === 'click') intro.dispatch('click', { target: intro });
        else if (mode === 'touchend') intro.dispatch('touchend', { target: intro });
        else intro.dispatch('keydown', { key: mode === 'Space' ? ' ' : 'Enter', target: intro });

        if (cfg.id === '14') {
          assert.equal(intro.style.pointerEvents, 'none', `t14 intro should disable pointerEvents on ${mode}`);
        } else {
          const checkEl = cfg.activeTarget === 'stage' ? stage : intro;
          assert.equal(checkEl.classList.contains(cfg.activeCls), true, `t${cfg.id} should activate on ${mode}`);
        }
        assert.equal(musicStartCalls.length, 1, `t${cfg.id} music should start on ${mode}`);
        assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'), `t${cfg.id} should unveil on ${mode}`);
        if (typeof cleanup === 'function') cleanup();
      });
    }
  }
});

test('Template 15: clicking or pressing Enter/Space anywhere on #t15-p1 opens curtains and starts music', async () => {
  const { mount } = await import('../templates/template-15.js');
  for (const mode of ['click', 'touchend', 'Enter', 'Space']) {
    withMockEnv(({ dispatchedEvents, musicStartCalls }) => {
      const root = createMockElement('root');
      const stage = createMockElement('t15-stage', ['t15-stage', 'locked']);
      const p1 = createMockElement('t15-p1', ['t15-section'], { 'data-open': '', tabindex: '0', role: 'button' });
      const openBtn = createMockElement('t15-open');
      const gb = createMockElement('t15-gb');
      const map = {
        '#t15-stage': stage,
        '#t15-p1': p1,
        '#t15-open': openBtn,
        '#t15-gb': gb
      };
      root.querySelector = sel => map[sel] || null;
      root.querySelectorAll = () => [];

      const cleanup = mount(root, samplePayload);
      if (mode === 'click') p1.dispatch('click', { target: p1 });
      else if (mode === 'touchend') p1.dispatch('touchend', { target: p1 });
      else p1.dispatch('keydown', { key: mode === 'Space' ? ' ' : 'Enter', target: p1 });

      assert.equal(gb.classList.contains('out'), true, `t15 glass box should exit on ${mode}`);
      assert.equal(openBtn.disabled, true, `t15 openBtn should be marked disabled on ${mode}`);
      assert.equal(musicStartCalls.length, 1, `t15 music should start on ${mode}`);
      assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'));
      cleanup();
    });
  }
});

test('RoyalEnvelope: clicking or pressing Enter/Space anywhere on .envelope-stage opens the envelope', async () => {
  const { RoyalEnvelope } = await import('../token-engine/RoyalEnvelope.js');
  for (const mode of ['click', 'touchend', 'Enter', 'Space']) {
    withMockEnv(() => {
      const parent = createMockElement('parent');
      const targetCard = createMockElement('target-card');
      parent.appendChild(targetCard);

      let unveiledCount = 0;
      const env = new RoyalEnvelope({
        targetCard,
        onUnveil: () => { unveiledCount += 1; }
      });

      if (mode === 'click') env.stage.dispatch('click');
      else if (mode === 'touchend') env.stage.dispatch('touchend');
      else env.stage.dispatch('keydown', { key: mode === 'Space' ? ' ' : 'Enter' });

      assert.equal(env.isOpen, true, `RoyalEnvelope should open on ${mode}`);
      assert.equal(unveiledCount, 1, `RoyalEnvelope onUnveil should run once on ${mode}`);
    });
  }
});

test('Template 09: updated brooch/ribbon design renders dynamic data and opens on full cover click/tap/key', async () => {
  const mod = await import('../templates/template-09.js');
  const html = mod.default({
    guest: { name: 'Aarav Sen', persons: 3, with_family: false },
    wedding: {
      bride_name: 'Pari',
      groom_name: 'Param',
      bride_parents: 'Mrs. & Mr. Sen',
      groom_parents: 'Mrs. & Mr. Roy',
      date: '2027-02-20',
      time: '7:00 PM',
      venue: 'Royal Palace Banquet',
      address: 'Park Street, Kolkata',
      map_url: 'https://maps.google.com/?q=Royal+Palace+Banquet',
      rsvp_contacts: '+91 9876543210'
    },
    events: [{ event_name: 'Nikah', event_date: '2027-02-20', event_time: '7:00 PM', note: 'Dinner follows' }]
  });

  assert.match(html, /template-09-cover\.webp/);
  assert.match(html, /template-09-page\.webp/);
  assert.match(html, /template-09-ribbon\.webp/);
  assert.match(html, /template-09-brooch\.webp/);
  assert.match(html, /id="cv" class="t9-cv t9-gate"/);
  assert.match(html, /id="sl"/);
  assert.match(html, /id="t9-sc"/);
  assert.match(html, /id="open-rsvp-modal-btn"/);
  assert.match(html, /Aarav Sen/);
  assert.match(html, /3 Persons/);
  assert.match(html, /Dinner follows/);

  withMockEnv(({ dispatchedEvents, musicStartCalls }) => {
    const host = createMockElement('host', ['t9', 't9-locked']);
    const cv = createMockElement('cv', ['t9-cv', 't9-gate']);
    const sl = createMockElement('sl');
    const sc = createMockElement('t9-sc');
    const lk = createMockElement('t9-lk');
    const p2 = createMockElement('dates-section');
    p2.appendChild(lk);
    const map = { '#cv': cv, '.t9-gate': cv, '#sl': sl, '#t9-sc': sc, '#t9-lk': lk, '#dates-section': p2 };
    host.querySelector = sel => map[sel] || null;
    host.querySelectorAll = () => [];

    const cleanup = mod.mount(host, samplePayload);
    cv.dispatch('click', { target: cv });
    assert.equal(cv.classList.contains('o'), true);
    assert.equal(cv.classList.contains('t9-open'), true);
    assert.equal(musicStartCalls.length, 1);
    assert.ok(dispatchedEvents.some(e => e.type === 'invitation-unveiled'));
    cleanup();
  });
});

test('index.html includes full cover containers in openTriggerSelector and excludes .t9-lang toggle', () => {
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.match(indexHtml, /if \(e\.target\.closest\('\.t9-lang, \[data-setlang\]'\)\) return;/);
  assert.match(indexHtml, /#intro, #cv/);
  assert.match(indexHtml, /\.t9-gate, \.t10-gate, \.t8-gate, \.t07-entry/);
  assert.match(indexHtml, /#t11-intro/);
  assert.match(indexHtml, /#t12-intro/);
  assert.match(indexHtml, /#t13-intro/);
  assert.match(indexHtml, /#t14-intro/);
  assert.match(indexHtml, /\.t15-stage\.locked #t15-p1/);
  assert.match(indexHtml, /\.sp\[data-index="0"\]\.on/);
  assert.match(indexHtml, /\.royal-envelope-wrapper:not\(\.is-open\) \.envelope-stage/);
});
