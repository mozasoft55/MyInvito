import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fetchInvitationByCode, clearInvitationCache } from '../api.js';
import { SUPABASE_CONFIG, isLiveProductionHost } from '../supabase-config.js';

const rootDir = process.cwd();

test('Performance & SEO: index.html removes render-wasting token CSS preloads, adds modulepreload + description, and fixes viewport', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const headHtml = html.slice(0, html.indexOf('</head>'));

  assert.match(headHtml, /<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">/);
  assert.doesNotMatch(headHtml, /maximum-scale=1|user-scalable=no/);
  assert.match(headHtml, /<meta name="description" content="[^"]{30,}">/);
  assert.match(headHtml, /<link rel="modulepreload" href="\.\/api\.js">/);
  assert.match(headHtml, /<link rel="modulepreload" href="\.\/supabase-config\.js">/);

  // Token-engine stylesheets must not be preloaded unconditionally for legacy templates
  assert.ok(!headHtml.includes('token-engine/base-card.css'), 'Head must not unconditionally preload token-engine CSS');
  assert.ok(!headHtml.includes('token-engine/royal-animations.css'), 'Head must not unconditionally preload royal-animations.css');
  assert.ok(html.includes('loadTokenEngineStyles()'), 'Token-engine branch must load token CSS dynamically');

  // Early prefetch + deferred RSVP mount hooks
  assert.ok(headHtml.includes('window.__EARLY_INVITE_PREFETCH'), 'Head must prefetch lookup_invitation before DCL');
  assert.ok(html.includes('scheduleDeferredRsvpMount('), 'Bootstrap must defer RSVP/Map modal mount until after loader dismiss');
  assert.ok(html.includes("bgAudio.preload = 'metadata'"), 'Audio must not eagerly preload full MP3 until play');
});

test('api.js: consumeEarlyInvitePrefetch uses inflight response (including null), skips mismatch, and preserves PGRST202 fallback', async t => {
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;
  const origUrl = SUPABASE_CONFIG.url;
  const origKey = SUPABASE_CONFIG.anonKey;

  t.after(() => {
    globalThis.window = originalWindow;
    globalThis.fetch = originalFetch;
    SUPABASE_CONFIG.url = origUrl;
    SUPABASE_CONFIG.anonKey = origKey;
    clearInvitationCache();
  });

  SUPABASE_CONFIG.url = 'https://whaxbjpbpkdunsacfcms.supabase.co';
  SUPABASE_CONFIG.anonKey = 'test-publishable-key';
  clearInvitationCache();

  // 1. Valid early prefetch hit should satisfy fetchInvitationByCode with ZERO extra fetch calls
  let extraFetches = 0;
  globalThis.fetch = async () => {
    extraFetches++;
    throw new Error('Should not call global fetch when early prefetch matches');
  };
  globalThis.window = {
    __EARLY_INVITE_PREFETCH: {
      code: 'EARLY-HIT-1',
      url: 'https://whaxbjpbpkdunsacfcms.supabase.co',
      promise: Promise.resolve({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          guest: { id: 'g1', guest_name: 'Fast Guest', invite_code: 'EARLY-HIT-1', persons: 2, with_family: false },
          wedding: { id: 'w1', bride_name: 'Pari', groom_name: 'Param' },
          events: []
        })
      })
    }
  };

  const hitRes = await fetchInvitationByCode('EARLY-HIT-1');
  assert.equal(extraFetches, 0, 'Matching early prefetch must avoid second network call');
  assert.equal(hitRes.guest.name, 'Fast Guest');
  assert.equal(globalThis.window.__EARLY_INVITE_PREFETCH, undefined, 'Consumed prefetch must be cleared');

  // 2. HTTP 200 with null payload from early prefetch must NOT trigger duplicate lookup_invitation request
  clearInvitationCache();
  let nullRetryCount = 0;
  globalThis.fetch = async () => {
    nullRetryCount++;
    return { ok: true, status: 200, text: async () => 'null' };
  };
  globalThis.window.__EARLY_INVITE_PREFETCH = {
    code: 'EARLY-NULL-1',
    url: 'https://whaxbjpbpkdunsacfcms.supabase.co',
    promise: Promise.resolve({
      ok: true,
      status: 200,
      text: async () => 'null'
    })
  };
  await assert.rejects(() => fetchInvitationByCode('EARLY-NULL-1'), /not found/i);
  assert.equal(nullRetryCount, 0, 'Null RPC response from early prefetch must not re-fire lookup_invitation');

  // 3. Early prefetch returning 404 PGRST202 cleanly falls back to REST tables
  clearInvitationCache();
  let restFallbackCalls = 0;
  globalThis.fetch = async (url) => {
    restFallbackCalls++;
    if (String(url).includes('/guests?')) {
      return { ok: true, status: 200, text: async () => JSON.stringify([{ id: 'g2', wedding_id: 'w2', guest_name: 'REST Guest', invite_code: 'EARLY-404-1', family_members: 2, with_family: false }]) };
    }
    if (String(url).includes('/weddings?')) {
      return { ok: true, status: 200, text: async () => JSON.stringify([{ id: 'w2', bride_name: 'Pari', groom_name: 'Param', venue: 'Royal Palace' }]) };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify([]) };
  };
  globalThis.window.__EARLY_INVITE_PREFETCH = {
    code: 'EARLY-404-1',
    url: 'https://whaxbjpbpkdunsacfcms.supabase.co',
    promise: Promise.resolve({
      ok: false,
      status: 404,
      json: async () => ({ code: 'PGRST202', message: 'Could not find the function lookup_invitation' })
    })
  };
  const restRes = await fetchInvitationByCode('EARLY-404-1');
  assert.equal(restRes.guest.name, 'REST Guest');
  assert.ok(restFallbackCalls >= 2, 'Should fall back to REST tables after PGRST202 on early prefetch');
});

test('Asset Integrity & Non-Blocking Fonts: all 15 templates reference existing local assets and avoid blocking/duplicate Google Font links', () => {
  const localRefPattern = /(?:\.\/)?((?:assets\/(?:motifs\/)?|music\/)[a-zA-Z0-9_.\-/]+|invitation\.mp3)/g;

  for (let i = 1; i <= 15; i++) {
    const id = `template-${String(i).padStart(2, '0')}.js`;
    const txt = fs.readFileSync(path.join(rootDir, 'templates', id), 'utf8');

    // Verify zero broken local asset paths
    const matches = [...txt.matchAll(localRefPattern)].map(m => m[1]);
    for (const rel of new Set(matches)) {
      const full = path.join(rootDir, rel);
      assert.ok(fs.existsSync(full), `${id} references missing asset: ${rel}`);
    }

    // Check rendered HTML font link is either omitted (inherited from index.html) or async (media="print")
    const linkMatch = (txt.match(/<link[^>]+fonts\.googleapis\.com\/css2[^>]*>/g) || []);
    for (const tag of linkMatch) {
      assert.ok(
        tag.includes('media="print"') || tag.includes("media='print'"),
        `${id} font stylesheet inside rendered HTML must be async (media="print"), found: ${tag}`
      );
    }
  }
});

test('Batched fit/fitAll regression: overflow scaling in templates 01, 03, 04, 05, 09, 12, 13 handles long names cleanly without throwing', async t => {
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const prevImg = globalThis.Image;
  const prevIO = globalThis.IntersectionObserver;
  const prevRAF = globalThis.requestAnimationFrame;
  const prevCAF = globalThis.cancelAnimationFrame;
  t.after(() => {
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
    globalThis.Image = prevImg;
    globalThis.IntersectionObserver = prevIO;
    globalThis.requestAnimationFrame = prevRAF;
    globalThis.cancelAnimationFrame = prevCAF;
  });

  const templateIds = ['01', '03', '04', '05', '09', '12', '13'];
  const longPayload = {
    guest: { name: 'Shreemati & Shri Devendranath Chattopadhyay Family', persons: 4, with_family: true },
    wedding: {
      bride_name: 'Priyadarshini Rajalakshmi',
      groom_name: 'Vikramaditya Harshavardhan',
      venue: 'Grand Royal Heritage Palace Ballroom',
      address: 'Kolkata, West Bengal'
    },
    events: []
  };

  let activeFitNodes = [];
  function makeMockNode(initialWidth = 420) {
    const style = { fontSize: '', setProperty() {} };
    const node = {
      style,
      textContent: 'Long Couple Name Text',
      dataset: {},
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      clientWidth: 320,
      get offsetWidth() {
        const fs = parseFloat(style.fontSize) || 32;
        return Math.round(initialWidth * (fs / 32));
      },
      get scrollWidth() {
        const fs = parseFloat(style.fontSize) || 32;
        return Math.round(initialWidth * (fs / 32));
      },
      getBoundingClientRect() {
        return { width: this.scrollWidth, height: 40, top: 100, bottom: 140, left: 0, right: this.scrollWidth };
      },
      getAttribute() { return null; },
      setAttribute() {},
      addEventListener() {},
      removeEventListener() {},
      querySelector(sel) {
        if (sel === '#st' || sel === '#stage') return stageMock;
        return node;
      },
      querySelectorAll(sel) {
        if (/(\.nm|\.cn|#gn|data-fit|\.nmI|\.gI|\.pI)/.test(sel)) return activeFitNodes;
        return [];
      },
      getContext() { return null; },
      remove() {},
      children: [],
      firstElementChild: null,
      parentNode: { clientWidth: 220 },
      parentElement: { clientWidth: 220 }
    };
    node.firstElementChild = node;
    return node;
  }

  const stageMock = makeMockNode(360);
  stageMock.clientWidth = 360;

  globalThis.IntersectionObserver = class MockIO {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  const pendingRaf = [];
  globalThis.requestAnimationFrame = (fn) => {
    const id = pendingRaf.length + 1;
    pendingRaf.push(fn);
    return id;
  };
  globalThis.cancelAnimationFrame = () => {};
  globalThis.window = {
    innerWidth: 360,
    innerHeight: 640,
    devicePixelRatio: 2,
    getComputedStyle: () => ({ fontSize: '32px' }),
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: true }),
    dispatchEvent() {}
  };
  globalThis.Image = class MockImage {
    constructor() { this.complete = false; this.naturalWidth = 600; this.naturalHeight = 900; }
  };
  globalThis.document = {
    fonts: { ready: Promise.resolve() },
    createElement: () => makeMockNode(),
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => []
  };

  for (const num of templateIds) {
    const mod = await import(`../templates/template-${num}.js`);
    activeFitNodes = [makeMockNode(460), makeMockNode(180)];
    const mockRoot = {
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      dataset: {},
      querySelector: (sel) => {
        if (sel === '#st' || sel === '#stage') return stageMock;
        if (['#ft1', '#ft2', '#pt1', '#pt2', '#pt3', '#tW', '#c2'].includes(sel)) return activeFitNodes[0];
        if (sel === '#sl') return { ...makeMockNode(50), getBoundingClientRect: () => ({ top: 160, bottom: 200, width: 50 }) };
        return makeMockNode(180);
      },
      querySelectorAll: (sel) => {
        if (/(\.nm|\.cn|#gn|data-fit|\.nmI|\.gI|\.pI|\.t10-fit)/.test(sel)) return activeFitNodes;
        return [];
      },
      addEventListener() {},
      removeEventListener() {}
    };

    const cleanup = mod.mount(mockRoot, longPayload);
    // Flush one rAF batch queued during mount before cleanup
    const batch = pendingRaf.splice(0, pendingRaf.length);
    for (const fn of batch) fn(performance.now());
    await Promise.resolve();
    if (typeof cleanup === 'function') cleanup();

    if (['05', '07', '09', '10', '12', '13'].includes(num)) {
      const scaledSize = parseFloat(activeFitNodes[0].style.fontSize);
      assert.ok(scaledSize > 0 && scaledSize < 32, `template-${num} must shrink overflowing name cleanly (got ${activeFitNodes[0].style.fontSize})`);
      assert.equal(activeFitNodes[1].style.fontSize, '', `template-${num} must leave non-overflowing name untouched`);
    }
  }

  // Host parity sanity check against supabase-config.js
  assert.equal(isLiveProductionHost('myinvito.eweddinghubs.workers.dev'), true);
  assert.equal(isLiveProductionHost('dev-myinvito.eweddinghubs.workers.dev'), false);
});

test('Cover visibility & LCP image priority: covers in 01, 03, 04, 07, 09, 10 start visible (no opacity:0 stall) and 06/07/10 prioritize cover over hidden inside images', () => {
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes("'template-06': './assets/bengali-entry-complete-bg.webp'"), 'coverMap must preload template-06 door asset');
  assert.ok(indexHtml.includes("'template-07': './assets/template-07-v6-1.avif'"), 'coverMap must preload template-07 v6 cover asset');
  assert.ok(indexHtml.includes("'template-10': './assets/template-10-cover.webp'"), 'coverMap must preload template-10 book cover asset');

  for (const tid of ['01', '03', '04']) {
    const css = fs.readFileSync(path.join(rootDir, 'templates', `template-${tid}.js`), 'utf8');
    const introBlock = css.match(/#intro\s*\{[^}]*\}/);
    assert.ok(introBlock && introBlock[0].includes('opacity: 1'), `template-${tid} #intro must start at opacity: 1 for fast FCP`);
  }

  const t09 = fs.readFileSync(path.join(rootDir, 'templates', 'template-09.js'), 'utf8');
  assert.ok(t09.includes('.t9 #cv,.t9 .t9-gate{position:absolute;inset:0;z-index:20;opacity:1;'), 'template-09 cover must start at opacity: 1');

  const t06 = fs.readFileSync(path.join(rootDir, 'templates', 'template-06.js'), 'utf8');
  assert.ok(t06.includes('t9-door-bg') && t06.includes('fetchpriority="high"'), 'template-06 door cover must have fetchpriority="high"');
  assert.ok(!t06.includes('t9-pillar-img" src="${assetBase}bengali-border-extended-left.png" alt="" loading="eager"'), 'template-06 hidden Page-2 borders must not use loading="eager"');

  const t07 = fs.readFileSync(path.join(rootDir, 'templates', 'template-07.js'), 'utf8');
  assert.ok(t07.includes('t07-door-l') && t07.includes('fetchpriority="high"'), 'template-07 doors must have fetchpriority="high"');
  assert.ok(t07.includes('.t07-root .t07-entry{position:absolute;inset:0;z-index:20;opacity:1;'), 'template-07 cover must start at opacity: 1 for fast FCP');
  assert.ok(!t07.includes('data:image/avif;base64'), 'template-07 must reference extracted AVIF assets instead of huge base64 data URIs');

  const t10 = fs.readFileSync(path.join(rootDir, 'templates', 'template-10.js'), 'utf8');
  assert.ok(t10.includes('t10-cov-bg') && t10.includes('fetchpriority="high"'), 'template-10 book cover must have fetchpriority="high"');
  assert.ok(t10.includes('.t10-gate{cursor:pointer;') && t10.includes('opacity:1;'), 'template-10 cover must start at opacity: 1 for fast FCP');
  assert.ok(t10.includes('class="duo"') && t10.includes('class="frame"'), 'template-10 must include arched bride & groom portrait frame layout');
});
