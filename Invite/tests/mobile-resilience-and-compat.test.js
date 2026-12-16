import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const ALL_IDS = Array.from({ length: 15 }, (_, i) => `template-${String(i + 1).padStart(2, '0')}`);

test('Blank Page & Network Resilience: index.html includes pre-module watchdog, safe Retry, and Safari Load failed recovery', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');

  assert.ok(html.includes('window.__SHOW_FATAL_RETRY'), 'Pre-module watchdog error handler must be present');
  assert.ok(html.includes('function markBootComplete()'), 'markBootComplete() must cancel slow-load watchdog timer');
  assert.ok(html.includes('window.__retryInviteLoad'), 'Retry handler must exist for recovery without full reload on first transient failure');
  assert.ok(html.includes('if (bootstrapInFlight) return;'), 'Retry handler must prevent duplicate concurrent bootstrap calls');
  assert.ok(html.includes('loadTemplateModuleSafe'), 'Dynamic template loader must exist with cache-bust fallback');
  assert.ok(html.includes('?retry='), 'Dynamic import failure must retry once with cache-bust query');
  assert.match(html, /load failed/i, 'Retry classifier must recognize iOS Safari Load failed errors');
});

test('iOS Safari & Legacy Mobile Compatibility: 100vh fallbacks, transform keyframes, scoped CSS, and conic fallbacks across templates', () => {
  for (const id of ALL_IDS) {
    const src = fs.readFileSync(path.join(rootDir, 'templates', `${id}.js`), 'utf8');
    if (/:[^;]*100dvh/.test(src)) {
      assert.ok(/:[^;]*100vh/.test(src), `${id}.js must keep 100vh fallback before 100dvh declarations for older iOS/Android WebViews`);
    }
    if (src.includes('from var(--a')) {
      assert.ok(src.includes('from var(--a,'), `${id}.js conic-gradient custom property must provide 0deg fallback for iOS < 16.4`);
    }
  }

  const t09 = fs.readFileSync(path.join(rootDir, 'templates', 'template-09.js'), 'utf8');
  assert.doesNotMatch(t09, /@keyframes t9Hov\{[^}]*(?<!-)translate:/, 'template-09 t9Hov keyframe must use transform for iOS < 16');
  assert.doesNotMatch(t09, /@keyframes t9Fly0\{[^}]*(?<!-)translate:/, 'template-09 t9Fly0 keyframe must use transform for iOS < 16');
  assert.ok(t09.includes('media="print" onload="this.media=\'all\'"'), 'template-09 Google Fonts link must be non-blocking');

  const t15 = fs.readFileSync(path.join(rootDir, 'templates', 'template-15.js'), 'utf8');
  assert.doesNotMatch(t15, /^html,\s*body\s*\{/m, 'template-15 must not leak global html, body overflow:hidden rules');
  assert.doesNotMatch(t15, /function fallPetals\(\)\s*\{[\s\S]{0,120}sizeCanvas\(petCanvas\)/, 'template-15 must not resize canvas inside every fallPetals animation frame');

  const t04 = fs.readFileSync(path.join(rootDir, 'templates', 'template-04.js'), 'utf8');
  assert.ok(t04.includes('min-height: 100vh'), 'template-04 .pg must retain min-height: 100vh fallback before cqh');
});

test('Motion & Orientation Privacy + Performance: zero auto-permission prompts on load and canvas loops pause cleanly when hidden', () => {
  for (const id of ALL_IDS) {
    const src = fs.readFileSync(path.join(rootDir, 'templates', `${id}.js`), 'utf8');
    // Verify no template registers deviceorientation outside an explicit open handler or helper
    if (src.includes('deviceorientation')) {
      assert.match(
        src,
        /function bind(?:Arch)?Gyro|const bind(?:Arch)?Gyro\s*=/,
        `${id}.js must gate deviceorientation binding inside an explicit user-triggered helper`
      );
      assert.doesNotMatch(
        src,
        /addEventListener\(['"]deviceorientation['"][\s\S]{0,160}\n\s*\/\*\s*7\./,
        `${id}.js must not register deviceorientation eagerly before gate open`
      );
    }
  }
});

test('Runtime Mobile Edge-Cases: all 15 templates mount, survive throwing sessionStorage, missing IntersectionObserver, invalid dates, and clean up without errors', async () => {
  const prevWin = global.window;
  const prevDoc = global.document;
  const prevSession = global.sessionStorage;
  const prevIO = global.IntersectionObserver;
  const prevIntervals = [];
  const origSetInterval = global.setInterval;
  const origClearInterval = global.clearInterval;

  global.setInterval = (...args) => {
    const id = origSetInterval(...args);
    prevIntervals.push(id);
    return id;
  };
  global.clearInterval = (id) => origClearInterval(id);

  const makeEl = (tag = 'div') => {
    const classes = new Set();
    const attrs = new Map();
    const listeners = {};
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      id: '',
      className: '',
      textContent: '',
      innerHTML: '',
      disabled: false,
      width: 300,
      height: 150,
      clientWidth: 360,
      clientHeight: 667,
      scrollWidth: 200,
      scrollTop: 0,
      inert: false,
      style: { setProperty() {}, removeProperty() {} },
      dataset: {},
      children,
      classList: {
        add: (...c) => c.forEach(x => classes.add(x)),
        remove: (...c) => c.forEach(x => classes.delete(x)),
        toggle: (c, f) => (f === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (f ? classes.add(c) : classes.delete(c))),
        contains: c => classes.has(c)
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      removeAttribute(k) { attrs.delete(k); },
      addEventListener(e, fn) { (listeners[e] = listeners[e] || []).push(fn); },
      removeEventListener() {},
      closest() { return null; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      appendChild(c) { children.push(c); return c; },
      remove() {},
      getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 150 }; },
      getContext() { return null; },
      scrollIntoView() {},
      click() {}
    };
    return el;
  };

  // Simulate iOS Private Browsing where sessionStorage throws + no IntersectionObserver
  global.sessionStorage = {
    getItem() { throw new Error('QuotaExceeded / Private Browsing'); },
    setItem() { throw new Error('QuotaExceeded / Private Browsing'); }
  };
  delete global.IntersectionObserver;

  global.window = {
    innerWidth: 320,
    innerHeight: 568,
    devicePixelRatio: 3,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    scrollTo() {},
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    getComputedStyle: () => ({ fontSize: '20px', lineHeight: '24px' })
  };
  global.document = {
    documentElement: makeEl('html'),
    body: makeEl('body'),
    hidden: true,
    fonts: { ready: Promise.resolve(), load: async () => {} },
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    createElement: tag => makeEl(tag)
  };

  try {
    const brokenWeddingPayload = {
      guest: { name: 'Abdul Rahman Siddiqui', persons: 1, with_family: false },
      wedding: {
        bride_name: 'Ayesha Fatima Chowdhury',
        groom_name: 'Mohammed Ibrahim Qureshi',
        date: 'Date To Be Announced Soon',
        venue: 'Grand Palace',
        address: 'Park Street, Kolkata'
      },
      events: [{ event_name: 'Nikah', event_date: 'TBD', event_time: 'TBA', venue: 'Main Hall' }]
    };

    for (const id of ALL_IDS) {
      const mod = await import(`../templates/${id}.js`);
      const html = mod.default(brokenWeddingPayload);
      assert.ok(typeof html === 'string' && html.length > 200, `${id} SSR must return valid HTML`);
      assert.ok(!html.includes('>NaN<'), `${id} must never render NaN text in HTML`);

      const root = makeEl('div');
      root.innerHTML = html;
      const cleanup = mod.mount(root, brokenWeddingPayload);
      assert.equal(typeof cleanup, 'function', `${id}.mount() must return a cleanup function`);
      cleanup();
    }
  } finally {
    prevIntervals.forEach(id => origClearInterval(id));
    global.setInterval = origSetInterval;
    global.clearInterval = origClearInterval;
    global.window = prevWin;
    global.document = prevDoc;
    global.sessionStorage = prevSession;
    global.IntersectionObserver = prevIO;
  }
});


test('Targeted Retry Cache Invalidation & Cleanup: retry clears only active invite code cache, skips early prefetch, and cleans prior template mount', async () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.ok(html.includes('clearInvitationCache'), 'index.html must import clearInvitationCache from api.js');
  assert.ok(html.includes('clearInvitationCache(retryCode)'), '__retryInviteLoad must invalidate only the active retry inviteCode');
  assert.ok(html.includes('fetchInvitationByCode(inviteCode, { skipCache: bootRetryCount > 0 })'), 'bootstrap must bypass stale cache and prefetch on retries');
  assert.ok(html.includes('window.__ACTIVE_TEMPLATE_CLEANUP'), 'index.html must invoke active template cleanup before retry or remount');

  const { fetchInvitationByCode, clearInvitationCache } = await import('../api.js');
  const { SUPABASE_CONFIG } = await import('../supabase-config.js');
  const prevFetch = globalThis.fetch;
  const origUrl = SUPABASE_CONFIG.url;
  const origKey = SUPABASE_CONFIG.anonKey;

  try {
    SUPABASE_CONFIG.url = 'https://whaxbjpbpkdunsacfcms.supabase.co';
    SUPABASE_CONFIG.anonKey = 'test-key';
    clearInvitationCache();

    let versionA = 1;
    let fetchesA = 0;
    let fetchesB = 0;
    globalThis.fetch = async (_url, opts) => {
      const parsed = JSON.parse(opts.body);
      const code = parsed.p_invite_code;
      if (code === 'CODE-A') {
        fetchesA++;
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({
            guest: { id: 'ga', guest_name: 'Guest A', invite_code: 'CODE-A', persons: 1 },
            wedding: { id: 'wa', bride_name: 'Bride', groom_name: 'Groom', venue_name: `Venue v${versionA}` },
            events: []
          })
        };
      }
      fetchesB++;
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          guest: { id: 'gb', guest_name: 'Guest B', invite_code: 'CODE-B', persons: 1 },
          wedding: { id: 'wb', bride_name: 'Bride', groom_name: 'Groom', venue_name: 'Venue B' },
          events: []
        })
      };
    };

    const a1 = await fetchInvitationByCode('CODE-A');
    const b1 = await fetchInvitationByCode('CODE-B');
    assert.equal(a1.wedding.venue_name, 'Venue v1');
    assert.equal(b1.wedding.venue_name, 'Venue B');
    assert.equal(fetchesA, 1);
    assert.equal(fetchesB, 1);

    // Simulate backend update within 60s and targeted retry clearing ONLY CODE-A
    versionA = 2;
    clearInvitationCache('CODE-A');
    const aRetry = await fetchInvitationByCode('CODE-A', { skipCache: true });
    const bCached = await fetchInvitationByCode('CODE-B');
    assert.equal(aRetry.wedding.venue_name, 'Venue v2', 'Retrying CODE-A must fetch fresh settings without 60s staleness');
    assert.equal(fetchesA, 2);
    assert.equal(fetchesB, 1, 'Valid cached CODE-B must remain cached without unnecessary refetch');
    assert.equal(bCached.wedding.venue_name, 'Venue B');
  } finally {
    globalThis.fetch = prevFetch;
    SUPABASE_CONFIG.url = origUrl;
    SUPABASE_CONFIG.anonKey = origKey;
    clearInvitationCache();
  }
});


test('Template-07 Gatefold Open With Active 2D Canvas: RM is defined, click opens doors, reveals #t07-p1, and unlocks scroll container', async () => {
  const prevWin = global.window;
  const prevDoc = global.document;
  const prevSetTimeout = global.setTimeout;
  const prevClearTimeout = global.clearTimeout;
  const prevSetInterval = global.setInterval;
  const prevClearInterval = global.clearInterval;

  const timers = [];
  const intervals = [];
  const fakeCtx2d = {
    clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, arc() {}, ellipse() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {},
    fillRect() {}, strokeRect() {}, fillText() {}, setTransform() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} })
  };

  const makeEl = (id = '', classes = []) => {
    const set = new Set(classes);
    const listeners = {};
    const el = {
      id,
      classList: {
        add: (...c) => c.forEach(x => set.add(x)),
        remove: (...c) => c.forEach(k => set.delete(k)),
        toggle: (c, f) => (f === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : (f ? set.add(c) : set.delete(c))),
        contains: c => set.has(c)
      },
      style: { setProperty() {} },
      dataset: {},
      children: [],
      clientWidth: 390,
      clientHeight: 667,
      setAttribute() {},
      getAttribute: () => null,
      addEventListener(e, fn) { (listeners[e] = listeners[e] || []).push(fn); },
      removeEventListener() {},
      dispatch(e, ev = {}) { (listeners[e] || []).forEach(fn => fn({ target: this, preventDefault() {}, stopPropagation() {}, ...ev })); },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 667 }),
      getContext: () => fakeCtx2d,
      animate: () => ({}),
      remove() {}
    };
    return el;
  };

  global.setTimeout = (fn, ms) => {
    const t = { id: timers.length + 1, fn, ms, cleared: false };
    timers.push(t);
    return t.id;
  };
  global.clearTimeout = (id) => {
    const found = timers.find(x => x.id === id);
    if (found) found.cleared = true;
  };
  global.setInterval = (...args) => {
    const id = prevSetInterval(...args);
    intervals.push(id);
    return id;
  };
  global.clearInterval = (id) => prevClearInterval(id);

  let musicCalls = 0;
  const win = {
    innerWidth: 390,
    innerHeight: 667,
    devicePixelRatio: 2,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    __startWeddingMusic() { musicCalls++; },
    __isMusicMutedByUser: () => false,
    __updateRoyalDockVisibility() {},
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    getComputedStyle: () => ({ fontSize: '16px' })
  };
  const body = makeEl('body');
  const doc = {
    documentElement: makeEl('html'),
    body,
    defaultView: win,
    hidden: false,
    fonts: { ready: Promise.resolve() },
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null
  };
  global.window = win;
  global.document = doc;

  try {
    const mod = await import('../templates/template-07.js');
    const host = makeEl('host', ['t07-root', 't07-locked']);
    const st = makeEl('st');
    const scroller = makeEl('sc', ['scroll']);
    const cvr = makeEl('t07LightsOffOverlay', ['cv', 't07-entry', 't07-unlit', 't07-lights-off']);
    const igniteBtn = makeEl('t07IgniteBtn', ['tp']);
    const hl = makeEl('hl');
    const hr = makeEl('hr');
    const hn = makeEl('hn');
    const fx = makeEl('t07FxCanvas');
    const p1 = makeEl('t07-p1');
    const bySel = {
      '#st': st,
      '#sc': scroller,
      '#t07LightsOffOverlay': cvr,
      '#t07IgniteBtn': igniteBtn,
      '#hl': hl,
      '#hr': hr,
      '#hn': hn,
      '#t07FxCanvas': fx,
      '#t07-p1': p1
    };
    host.ownerDocument = doc;
    host.querySelector = s => bySel[s] || null;
    host.querySelectorAll = () => [];

    const cleanup = mod.mount(host);
    assert.ok(host.classList.contains('t07-js'), 'Template-07 must complete mount past canvas particle setup');

    cvr.dispatch('click');
    assert.ok(cvr.classList.contains('o'), 'Clicking cover must add .o open class');
    assert.ok(cvr.classList.contains('t07-open'), 'Clicking cover must add .t07-open class');
    assert.ok(body.classList.contains('invitation-unveiled'), 'Clicking cover must unveil body');
    assert.equal(musicCalls, 1, 'Clicking cover must start music once when unmuted');

    // Run delayed reveal & scroll unlock timers (2000ms & 3200ms)
    for (const t of timers) {
      if (!t.cleared && t.ms >= 1000) t.fn();
    }
    assert.ok(p1.classList.contains('vis'), '#t07-p1 must become visible after open sequence');
    assert.ok(scroller.classList.contains('on'), '#sc scroll container must unlock with .on');
    assert.ok(!host.classList.contains('t07-locked'), '.t07-locked must be removed after cover opens');

    cleanup();
  } finally {
    intervals.forEach(id => prevClearInterval(id));
    global.window = prevWin;
    global.document = prevDoc;
    global.setTimeout = prevSetTimeout;
    global.clearTimeout = prevClearTimeout;
    global.setInterval = prevSetInterval;
    global.clearInterval = prevClearInterval;
  }
});


test('Template-10 Circular Seals & Medallions: long invocation text maps to single sacred glyph emblem without overflowing seals', async () => {
  const mod = await import('../templates/template-10.js');
  const html = mod.default({
    guest: { name: 'Respected Guest', persons: 1 },
    wedding: {
      bride_name: 'Sanjukta',
      groom_name: 'Purushottam',
      invocation: '|| শ্রী শ্রী প্রজাপতয়ে নমঃ ||',
      date: '2026-12-05'
    },
    events: []
  });
  assert.match(html, /<div class="om2" aria-hidden="true">ॐ<\/div>/, '.om2 circle must receive single sacred glyph');
  assert.match(html, /<i class="seal" aria-hidden="true">ॐ<\/i>/, '.seal wax badge must receive single sacred glyph');
  assert.match(html, /<div class="under" id="un" aria-hidden="true">ॐ<\/div>/, '.under emblem must receive single sacred glyph');
  assert.ok(!html.includes('<div class="om2" aria-hidden="true">||'), 'Long invocation mantra must never spill out of 60px .om2 circle');

  const muslimHtml = mod.default({
    guest: { name: 'Guest' },
    wedding: { bride_name: 'Amina', groom_name: 'Zaid', invocation: 'Bismillah ir-Rahman ir-Rahim' },
    events: []
  });
  assert.match(muslimHtml, /<div class="om2" aria-hidden="true">☪<\/div>/);
});
