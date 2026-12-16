import test from 'node:test';
import assert from 'node:assert/strict';
import renderT04, { mount } from '../templates/template-04.js';

test('template-04 renders butterfly entrance, stage, couple portraits, and programme cards', () => {
  const html = renderT04({
    guest: { name: 'Aarav Sharma', persons: 2, with_family: true },
    wedding: {
      bride_name: 'Zoya',
      groom_name: 'Faizan',
      bride_full: 'Zoya Fatima',
      groom_full: 'Faizan Ahmad',
      bride_parents: 'Mrs. & Mr. Tariq Fatima',
      groom_parents: 'Mrs. & Mr. Naseem Ahmad',
      couple_photo: 'https://example.com/couple.jpg',
      date: '2026-11-20',
      time: '8:00 PM',
      venue: 'Grand Imperial Palace',
      address: 'Kolkata, WB'
    },
    events: [
      { event_name: 'Nikah Ceremony', event_date: '2026-11-20', event_time: '20:00' }
    ]
  });

  // Entrance & Stage
  assert.match(html, /id="stage"/);
  assert.match(html, /id="intro"/);
  assert.match(html, /id="pill"/);
  assert.match(html, /id="bf"/);
  assert.match(html, /id="fx"/);

  // Page 1: First screen with text layers
  assert.match(html, /WELCOME/);
  assert.match(html, /A CELEBRATION OF LOVE/);
  assert.match(html, /CORDIALLY INVITED/);
  assert.match(html, /Aarav Sharma &amp; Family/);
  assert.match(html, /Family/);

  // Page 2: Couple details, Parents, and Photographs
  assert.match(html, /id="p2"/);
  assert.match(html, /TWO HEARTS · ONE DESTINY/);
  assert.match(html, /Faizan/);
  assert.match(html, /Zoya/);
  assert.match(html, /Mrs\. &amp; Mr\. Naseem Ahmad/);
  assert.match(html, /Mrs\. &amp; Mr\. Tariq Fatima/);
  assert.match(html, />s\/o</);
  assert.match(html, />d\/o</);

  // Page 2 ornamental motif & Subsequent Pages: Programme, Pull-to-Reveal Date, Venue
  assert.match(html, /class="p2-crest rv"/);
  assert.match(html, /WEDDING PROGRAMME/);
  assert.match(html, /Nikah Ceremony/);
  assert.match(html, /AUSPICIOUS WEDDING MUHURAT/);
  assert.match(html, /Grand Imperial Palace/);
  assert.match(html, /id="t04-scroll-reveal"/);
  assert.match(html, /id="t04-tassel-handle"/);
  assert.match(html, /class="t04-scroll-corner tl"/);
  assert.match(html, /id="t04-after-reveal" aria-hidden="true"/);
  assert.match(html, /Add to Calendar/);
  assert.match(html, /data-restart>Start Again ↻/);
});

test('template-04 mount initializes safely and returns cleanup function', () => {
  const listeners = {};
  const mockClassList = new Set(['t04']);
  const mockElement = {
    classList: {
      add(c) { mockClassList.add(c); },
      remove(c) { mockClassList.delete(c); },
      toggle(c, v) { if (v) mockClassList.add(c); else mockClassList.delete(c); },
      contains(c) { return mockClassList.has(c); }
    },
    dataset: {},
    style: { setProperty() {} },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(evt, fn) {
      listeners[evt] = listeners[evt] || [];
      listeners[evt].push(fn);
    },
    removeEventListener(evt, fn) {
      if (listeners[evt]) {
        listeners[evt] = listeners[evt].filter(f => f !== fn);
      }
    }
  };

  const cleanup = mount(mockElement, {
    guest: { name: 'Test Guest' },
    wedding: { bride_name: 'B', groom_name: 'G' },
    events: []
  });

  assert.equal(typeof cleanup, 'function');
  assert.doesNotThrow(() => cleanup());
});

test('template-04 Pull-to-Reveal scroll reveals date, countdown and Add to Calendar on tap or drag', () => {
  const createNode = (id = '', classes = []) => {
    const classSet = new Set(classes);
    const attrs = {};
    const listeners = {};
    const node = {
      id,
      innerHTML: '',
      dataset: {},
      style: { setProperty() {} },
      classList: {
        add(...cs) { cs.forEach(c => classSet.add(c)); },
        remove(...cs) { cs.forEach(c => classSet.delete(c)); },
        contains(c) { return classSet.has(c); }
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      removeAttribute(k) { delete attrs[k]; },
      appendChild() {},
      addEventListener(evt, fn) {
        listeners[evt] = listeners[evt] || [];
        listeners[evt].push(fn);
      },
      removeEventListener(evt, fn) {
        if (listeners[evt]) listeners[evt] = listeners[evt].filter(f => f !== fn);
      },
      dispatch(evt, payload = {}) {
        (listeners[evt] || []).forEach(fn => fn(payload));
      }
    };
    return node;
  };

  const dateCard = createNode('date-card');
  const scrollWrap = createNode('t04-scroll-reveal');
  const scrollBody = createNode('t04-scroll-body');
  const tassel = createNode('t04-tassel-handle');
  const afterReveal = createNode('t04-after-reveal');
  afterReveal.setAttribute('aria-hidden', 'true');
  const calBtn = createNode('t04-calendar');
  calBtn.setAttribute('tabindex', '-1');

  const els = {
    '#date-card': dateCard,
    '#t04-scroll-reveal': scrollWrap,
    '#t04-scroll-body': scrollBody,
    '#t04-tassel-handle': tassel,
    '#t04-after-reveal': afterReveal,
    '#t04-calendar': calBtn
  };

  const root = {
    classList: { add() {}, remove() {}, contains() { return false; } },
    dataset: {},
    style: { setProperty() {} },
    querySelector(sel) { return els[sel] || null; },
    querySelectorAll() { return []; },
    addEventListener() {},
    removeEventListener() {}
  };

  const cleanup = mount(root, { guest: { name: 'Shamim' }, wedding: { bride_name: 'Pari', groom_name: 'Param', date: '2026-12-25' }, events: [] });
  assert.equal(scrollWrap.classList.contains('is-revealed'), false);
  assert.equal(afterReveal.getAttribute('aria-hidden'), 'true');
  assert.equal(calBtn.getAttribute('tabindex'), '-1');

  tassel.dispatch('click');

  assert.equal(scrollWrap.classList.contains('is-revealed'), true);
  assert.equal(dateCard.classList.contains('is-revealed'), true);
  assert.equal(afterReveal.classList.contains('is-revealed'), true);
  assert.equal(afterReveal.getAttribute('aria-hidden'), 'false');
  assert.equal(tassel.getAttribute('aria-expanded'), 'true');
  assert.equal(calBtn.getAttribute('tabindex'), undefined);
  cleanup();
});

test('template-04 places butterfly perch inside #card above Bride portrait and removes mandatory snap fight', async () => {
  const fs = await import('node:fs');
  const html = renderT04({
    guest: { name: 'Guest' },
    wedding: { bride_name: 'Sanjukta', groom_name: 'Purushottam', date: '2026-12-05' },
    events: []
  });
  const cardIdx = html.indexOf('id="card"');
  const perchIdx = html.indexOf('id="t04-bf-perch"');
  const bridePhIdx = html.indexOf('data-role="bride-ph"');
  assert.ok(cardIdx !== -1 && perchIdx > cardIdx && perchIdx < bridePhIdx,
    'Butterfly perch #t04-bf-perch must sit inside #card above the Bride portrait');

  const t04Src = fs.readFileSync('templates/template-04.js', 'utf8');
  assert.ok(!t04Src.includes('scroll-snap-type: y '), 'Template 04 must disable y snap fight for effortless scrolling');
  assert.ok(!t04Src.includes('scroll-snap-stop: always'), 'Template 04 must not force scroll-snap-stop: always');

  const t03Src = fs.readFileSync('templates/template-03.js', 'utf8');
  assert.ok(t03Src.includes('scroll-snap-type: none'), 'Template 03 must use smooth continuous scroll-snap-type: none');
  assert.ok(/#p3\.pg\s*\{[^}]*height:\s*auto/s.test(t03Src) && /#p5\.pg\s*\{[^}]*height:\s*auto/s.test(t03Src),
    'Template 03 #p3 (Save the Date) and #p5 (Venue) must expand naturally without nested scroll traps');

  const indexHtml = fs.readFileSync('index.html', 'utf8');
  assert.ok(indexHtml.includes('function initUniversalScrollEnhancer('),
    'index.html must include universal wheel/scroll chaining across inner blur cards and outer backdrop');
  assert.ok(indexHtml.includes("addEventListener('touchmove', onTouchMove"),
    'index.html universal scroll enhancer must also chain mobile touch swipes seamlessly');
  assert.ok(indexHtml.includes('function initProgressiveLazyLoader('),
    'index.html must implement progressive IntersectionObserver lazy loading for below-the-fold sections & media');

  for (const id of ['template-01', 'template-03', 'template-04', 'template-15']) {
    const src = fs.readFileSync(`templates/${id}.js`, 'utf8');
    assert.ok(/#(?:p4|t15-p4)[^{]*\{[^}]*height:\s*auto/s.test(src),
      `${id} Programme section must use height: auto so events scroll seamlessly to the next section without deadlock`);
  }
});
