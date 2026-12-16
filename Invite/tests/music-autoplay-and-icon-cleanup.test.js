import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AudioController } from '../token-engine/AudioController.js';

const TEMPLATE_IDS = Array.from({ length: 15 }, (_, i) => `template-${String(i + 1).padStart(2, '0')}`);

const SAMPLE_PAYLOAD = {
  guest: { name: 'Aarav Sharma', persons: 2, with_family: false, invite_code: 'TEST100' },
  wedding: {
    bride_name: 'Pari',
    groom_name: 'Param',
    date: '2027-02-21',
    time: '19:30',
    venue_name: 'Royal Heritage Palace',
    venue_address: 'Park Street, Kolkata',
    music_url: './music/din-shagna-da.mp3'
  },
  events: [
    { name: 'Haldi', date: '2027-02-19', time: '11:00 AM', venue: 'Courtyard' },
    { name: 'Wedding', date: '2027-02-21', time: '7:30 PM', venue: 'Royal Heritage Palace' }
  ]
};

test('Host audio controller in index.html strictly enforces user mute and removes scroll/touch auto-start traps', () => {
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');

  assert.ok(html.includes('function isMutedByUser()'), 'index.html must define central isMutedByUser() guard');
  assert.ok(html.includes('if (isUserMuted || isMutedByUser()) return;'), 'startMusic() must abort whenever user muted even if called with force');
  assert.ok(!html.includes('if (!force && isUserMuted) return;'), 'startMusic must never bypass isUserMuted via force parameter');
  assert.ok(!html.includes('// Pre-arm mobile audio unlock capture listeners immediately'), 'Must not pre-arm touchend/pointerup audio unlock before playback');
  assert.ok(html.includes('function detachMobileAudioUnlock()'), 'Must clean up unlock listeners when stopping/muting music');
  assert.ok(!html.includes('else if (!isUserMuted && !bgAudio) {\n            startMusic(true);'), 'Touch/scroll unlock handler must never cold-start music');
  assert.ok(!html.includes('[aria-label*="Open"], [aria-label*="open"]'), 'openTriggerSelector must not match unrelated buttons containing Open in aria-label');
  assert.ok(html.includes('const alreadyUnveiled = Boolean(window._invitationUnveiled);'), 'unveilInvitation must not re-trigger music once already unveiled');
  assert.ok(html.includes('autoRender: !document.getElementById(\'royalDockMusic\')'), 'Token engine AudioController must skip duplicate floating widget when dock exists');
  assert.ok(html.includes('function prepareWeddingAudio()') && html.includes('window.__prepareWeddingAudio = prepareWeddingAudio;'), 'Must pre-prepare bgAudio with customer selected soundtrack on load');
  assert.ok(html.includes('function resolveEffectiveMusicUrl()'), 'Must resolve customer selected/uploaded music cleanly');
  assert.ok(html.includes('guest_music_muted_ctx'), 'Must scope mute persistence per invitation/template context so other templates still auto-play');
  assert.ok(html.includes('playAttemptInFlight'), 'Must prevent concurrent bgAudio.play() AbortError races across touchend and click');

  const onboardApp = fs.readFileSync(path.resolve('onboard/app.js'), 'utf8');
  assert.ok(onboardApp.includes('usedFallbackOriginal = true'), 'Onboarding custom upload must gracefully fall back to original <=1MB audio if compression fails');

  const forcedMatches = html.match(/__startWeddingMusic\(\s*true\s*\)/g);
  assert.equal(forcedMatches, null, 'index.html must never call __startWeddingMusic(true)');
});

test('AudioController respects sessionStorage guest_music_muted and resets _wasPlayingBeforeHide on manual toggle OFF', async () => {
  const prevSession = global.sessionStorage;
  const store = new Map([['guest_music_muted', 'true']]);
  global.sessionStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };

  try {
    const controller = new AudioController({ audioSrc: './invitation.mp3', autoRender: false });
    let playCount = 0;
    controller.audio = {
      play: async () => { playCount++; },
      pause: () => {},
      loop: true,
      volume: 0.35
    };
    const started = await controller.play(false);
    assert.equal(started, false, 'AudioController.play() must remain muted when guest_music_muted is true');
    assert.equal(playCount, 0);

    controller.isPlaying = true;
    controller._wasPlayingBeforeHide = true;
    await controller.toggle();
    assert.equal(controller.isUserMuted, true);
    assert.equal(controller._wasPlayingBeforeHide, false);
    controller.destroy();
  } finally {
    global.sessionStorage = prevSession;
  }
});

test('All 15 templates render zero duplicate music icons/buttons and zero __startWeddingMusic(true) calls', async () => {
  for (const id of TEMPLATE_IDS) {
    const filePath = path.resolve('templates', `${id}.js`);
    const source = fs.readFileSync(filePath, 'utf8');
    assert.doesNotMatch(
      source,
      /__startWeddingMusic\(\s*true\s*\)/,
      `${id} must not call __startWeddingMusic(true) and override user mute`
    );

    const mod = await import(`../templates/${id}.js`);
    const html = mod.default(SAMPLE_PAYLOAD);
    assert.doesNotMatch(
      html,
      /id="aud"|class="aud"|class="t07-music"|class="t8-music"|class="t9-music"|id="snd"|id="t05-dock-music"|id="t03-nav-music"|id="mus"|class="t10-music"/,
      `${id} must not render any unwanted or duplicate template-level music button`
    );
  }
});

test('Muted state blocks music restart on Template 02 navigation clicks and Templates 12/13 delayed unveil timeouts', async () => {
  const prevWin = global.window;
  const prevDoc = global.document;
  const prevSession = global.sessionStorage;
  const prevSetTimeout = global.setTimeout;
  const prevClearTimeout = global.clearTimeout;

  const store = new Map([['guest_music_muted', 'true']]);
  global.sessionStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };

  let startCalls = 0;
  let scheduled = [];

  const makeEl = (id = '', classes = [], attrs = {}) => {
    const set = new Set(classes);
    const listeners = {};
    return {
      id,
      dataset: { ...attrs },
      style: {},
      classList: {
        add: (...c) => c.forEach(x => set.add(x)),
        remove: (...c) => c.forEach(x => set.delete(x)),
        toggle: (c, f) => (f === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : (f ? set.add(c) : set.delete(c))),
        contains: c => set.has(c)
      },
      setAttribute() {},
      getAttribute(k) { return attrs[k] ?? null; },
      removeAttribute() {},
      addEventListener(e, fn) { (listeners[e] = listeners[e] || []).push(fn); },
      removeEventListener() {},
      dispatch(e, ev = {}) { (listeners[e] || []).forEach(fn => fn({ target: this, preventDefault() {}, stopPropagation() {}, ...ev })); },
      closest(sel) {
        if (sel === '[data-next]' && attrs['data-next'] !== undefined) return this;
        return null;
      },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; },
      getContext() { return null; },
      scrollIntoView() {}
    };
  };

  global.window = {
    innerWidth: 390,
    innerHeight: 844,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    __startWeddingMusic() { startCalls++; },
    __isMusicMutedByUser: () => store.get('guest_music_muted') === 'true',
    __updateRoyalDockVisibility() {},
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {}
  };
  global.document = {
    documentElement: makeEl('html'),
    body: makeEl('body'),
    hidden: false,
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: t => makeEl(t)
  };
  global.setTimeout = (fn, ms) => {
    const id = scheduled.length + 1;
    scheduled.push({ id, fn, ms, cleared: false });
    return id;
  };
  global.clearTimeout = (id) => {
    const item = scheduled.find(x => x.id === id);
    if (item) item.cleared = true;
  };

  try {
    // 1. Template 02: clicking [data-next] when muted must NOT start music
    const t02 = await import('../templates/template-02.js');
    const sp0 = makeEl('', ['sp', 'on'], { 'data-index': '0' });
    const sp1 = makeEl('', ['sp'], { 'data-index': '1' });
    const nextBtn = makeEl('', ['dot-btn'], { 'data-next': '1' });
    const root02 = makeEl('t02');
    root02.querySelectorAll = s => (s === '.sp' ? [sp0, sp1] : []);
    const cleanup02 = t02.mount(root02, SAMPLE_PAYLOAD);
    root02.dispatch('click', { target: nextBtn });
    assert.equal(startCalls, 0, 'Template 02 navigation click must not restart music when user muted');
    cleanup02();

    // 2. Template 12 & 13: delayed unveil timeouts must NOT restart music when user muted
    for (const id of ['template-12', 'template-13']) {
      scheduled = [];
      const prefix = id === 'template-12' ? 't12' : 't13';
      const mod = await import(`../templates/${id}.js`);
      const root = makeEl(`${prefix}-host`);
      const stage = makeEl(`${prefix}-stage`);
      const intro = makeEl(`${prefix}-intro`);
      const map = { [`#${prefix}-stage`]: stage, [`#${prefix}-intro`]: intro };
      root.querySelector = s => map[s] || null;
      const cleanup = mod.mount(root, SAMPLE_PAYLOAD);
      intro.dispatch('click');
      for (const item of scheduled) {
        if (!item.cleared) item.fn();
      }
      assert.equal(startCalls, 0, `${id} delayed unveil timers must not restart music when user muted`);
      cleanup();
    }
  } finally {
    global.window = prevWin;
    global.document = prevDoc;
    global.sessionStorage = prevSession;
    global.setTimeout = prevSetTimeout;
    global.clearTimeout = prevClearTimeout;
  }
});
