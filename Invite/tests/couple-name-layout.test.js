import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeNameScale, fitCoupleNames } from '../templates/couple-layout.js';

const TEMPLATE_MODULES = Array.from({ length: 15 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  return { id: `template-${num}`, num };
});

const DUAL_COLUMN_IDS = [
  'template-01', 'template-03', 'template-04', 'template-05',
  'template-07', 'template-09', 'template-10', 'template-11',
  'template-12', 'template-13', 'template-14', 'template-15'
];

const TEST_CASES = [
  {
    label: 'short',
    bride: 'Nikhat',
    groom: 'Tausif',
    brideParents: 'Shamima Khatoon',
    groomParents: 'Md Shafi Hassan'
  },
  {
    label: 'medium',
    bride: 'Sutapa Roy Gutpta',
    groom: 'Subhajit Pal das',
    brideParents: 'Susanta Roy Gupta',
    groomParents: 'Sourav Das'
  },
  {
    label: 'very_long_indian',
    bride: 'Fatima Begum Choudhury',
    groom: 'Md. Abdul Rahman Siddiqui',
    brideParents: 'Haji Mohammed Tariq Ahmad Choudhury',
    groomParents: 'Late Abdul Karimuddin Ansari'
  },
  {
    label: 'very_long_compound',
    bride: 'Ananya Bhattacharyya Mukherjee',
    groom: 'Mohammed Farhanuddin Qureshi',
    brideParents: 'Debashish Bhattacharyya & Soma Mukherjee',
    groomParents: 'Syed Ghulam Mohiuddin Qureshi'
  }
];

test('computeNameScale keeps short names at 1.0 and scales medium/long Indian names gracefully', () => {
  assert.equal(computeNameScale('Nikhat'), 1);
  assert.equal(computeNameScale('Tausif'), 1);
  assert.ok(computeNameScale('Subhajit Pal das') < 1 && computeNameScale('Subhajit Pal das') >= 0.7);
  assert.ok(computeNameScale('Md. Abdul Rahman Siddiqui') <= 0.7);
  assert.ok(computeNameScale('Mohammed Farhanuddin Qureshi') <= 0.68);
  assert.ok(computeNameScale('Venkatesh Subramanian Iyer') >= 0.56);
});

test('fitCoupleNames scales down within minPx bounds without mutating textContent or adding ellipsis', () => {
  let currentSize = 26;
  const mockEl = {
    textContent: 'Md. Abdul Rahman Siddiqui',
    parentElement: { clientWidth: 120 },
    style: {
      set fontSize(v) {
        currentSize = v ? parseFloat(v) : 26;
      },
      get fontSize() {
        return currentSize ? `${currentSize}px` : '';
      }
    },
    get scrollWidth() {
      return currentSize > 16 ? Math.round(currentSize * 8.5) : 112;
    },
    get scrollHeight() {
      return Math.round(currentSize * 3.1); // > 2 lines until shrunk
    }
  };

  const mockRoot = {
    querySelectorAll: () => [mockEl]
  };

  const origWindow = globalThis.window;
  globalThis.window = {
    getComputedStyle: () => ({
      fontSize: `${currentSize}px`,
      lineHeight: `${(currentSize * 1.12).toFixed(2)}px`
    })
  };

  try {
    fitCoupleNames(mockRoot, '.nm', { maxLines: 2, minPx: 14 });
    assert.ok(currentSize >= 14 && currentSize < 26, `Expected scaled fontSize between 14 and 26, got ${currentSize}`);
    assert.equal(mockEl.textContent, 'Md. Abdul Rahman Siddiqui');
  } finally {
    globalThis.window = origWindow;
  }
});

test('All 15 templates render complete short, medium, and very long Indian names & parents without truncation or ellipsis', async () => {
  for (const tpl of TEMPLATE_MODULES) {
    const mod = await import(`../templates/${tpl.id}.js`);
    const render = typeof mod.default === 'function' ? mod.default : mod.render;
    const src = fs.readFileSync(path.join(process.cwd(), 'templates', `${tpl.id}.js`), 'utf8');

    assert.match(src, /from '\.\/couple-layout\.js'/, `${tpl.id} must import couple-layout.js`);
    assert.doesNotMatch(src, /\.nm\s*\{[^}]*text-overflow\s*:\s*ellipsis/, `${tpl.id} must never truncate couple names with ellipsis`);

    if (DUAL_COLUMN_IDS.includes(tpl.id)) {
      assert.match(src, /grid-template-columns\s*:\s*minmax\(0,\s*1fr\)/, `${tpl.id} must use minmax(0, 1fr) CSS Grid equal columns`);
      assert.match(src, /text-wrap\s*:\s*balance/, `${tpl.id} must use text-wrap: balance for balanced 2-line wrapping`);
      assert.match(src, /--nm-scale/, `${tpl.id} must use responsive --nm-scale calculation`);
    }

    for (const tc of TEST_CASES) {
      const html = render({
        guest: { name: 'Respected Guest', with_family: true },
        wedding: {
          bride_name: tc.bride,
          groom_name: tc.groom,
          bride_parents: tc.brideParents,
          groom_parents: tc.groomParents,
          bride_address: 'Kolkata',
          groom_address: 'Howrah',
          date: '2027-02-14',
          venue: 'Royal Palace',
          address: 'Park Street, Kolkata'
        },
        events: [{ event_name: 'Wedding', event_date: '2027-02-14', event_time: '19:30' }]
      });

      const escAmp = s => s.replace(/&/g, '&amp;');
      assert.ok(html.includes(tc.bride) || html.includes(escAmp(tc.bride)), `${tpl.id} (${tc.label}) must render complete bride name: ${tc.bride}`);
      assert.ok(html.includes(tc.groom) || html.includes(escAmp(tc.groom)), `${tpl.id} (${tc.label}) must render complete groom name: ${tc.groom}`);
      assert.ok(html.includes(tc.brideParents) || html.includes(escAmp(tc.brideParents)), `${tpl.id} (${tc.label}) must render complete bride parents`);
      assert.ok(html.includes(tc.groomParents) || html.includes(escAmp(tc.groomParents)), `${tpl.id} (${tc.label}) must render complete groom parents`);
      assert.ok(html.includes('data-couple-name="1"'), `${tpl.id} (${tc.label}) must attach data-couple-name attributes`);

      if (tc.label !== 'short') {
        assert.match(html, /--nm-scale:0\.\d+/, `${tpl.id} (${tc.label}) must scale down typography for longer names`);
      }
    }
  }
});
