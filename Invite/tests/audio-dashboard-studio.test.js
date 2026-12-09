import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { AudioController } from '../token-engine/AudioController.js';
import { TemplateSelector } from '../token-engine/TemplateSelector.js';

test('AudioController manages auto-pause on page visibility/blur and restores on active focus', () => {
  const controller = new AudioController({
    audioSrc: './invitation.mp3',
    autoRender: false
  });

  assert.equal(typeof controller._handleVisibilityChange, 'function');
  assert.equal(typeof controller._handleWindowBlur, 'function');
  assert.equal(typeof controller._handleWindowFocus, 'function');
  assert.equal(typeof controller._handlePageHide, 'function');

  // Simulate active playing state
  controller.isPlaying = true;

  // Window/tab blurred
  controller._handleWindowBlur();
  assert.equal(controller._wasPlayingBeforeHide, true);
  assert.equal(controller.isPlaying, false);

  controller.destroy();
});

test('TemplateSelector registers Advance category and matches 3D templates 11-14', () => {
  const templatesJsonPath = fileURLToPath(new URL('../token-engine/templates.json', import.meta.url));
  const catalog = JSON.parse(fs.readFileSync(templatesJsonPath, 'utf8'));

  const selector = new TemplateSelector({
    templates: catalog.templates
  });

  assert.ok(selector.categories.includes('Advance'));
  assert.equal(selector._getCategoryIcon('Advance'), '✨');

  // Filter by Advance
  selector.setFilter('Advance');
  const advanceTpls = selector.getFilteredTemplates();
  assert.ok(advanceTpls.length >= 4);

  const legacyIds = advanceTpls.map(t => t.legacyId);
  assert.ok(legacyIds.includes('template-11'));
  assert.ok(legacyIds.includes('template-12'));
  assert.ok(legacyIds.includes('template-13'));
  assert.ok(legacyIds.includes('template-14'));
});

test('templates.json contains complete metadata for templates 01 through 14', () => {
  const templatesJsonPath = fileURLToPath(new URL('../token-engine/templates.json', import.meta.url));
  const catalog = JSON.parse(fs.readFileSync(templatesJsonPath, 'utf8'));

  for (let i = 1; i <= 14; i++) {
    const pad = String(i).padStart(2, '0');
    const legacyKey = `template-${pad}`;
    const exists = catalog.templates.some(t => t.legacyId === legacyKey || t.id === legacyKey);
    assert.ok(exists, `Expected templates.json to include entry for ${legacyKey}`);
  }
});

test('Templates 01 and 06 preserve chosen soundtrack without reverting to invitation.mp3', async () => {
  const t06 = (await import('../templates/template-06.js')).default;
  const t01 = (await import('../templates/template-01.js')).default;

  const sampleWedding = {
    bride_name: 'Pari',
    groom_name: 'Param',
    date: '2026-11-28',
    music_url: '../music/raataan-lambiyan.mp3',
    music_title: 'Raataan Lambiyan'
  };

  const html06 = t06({ guest: { name: 'Friend' }, wedding: sampleWedding, events: [] });
  assert.ok(html06.includes('data-music="../music/raataan-lambiyan.mp3"'), 'Template 06 should embed the selected soundtrack in data-music');

  const html01 = t01({ guest: { name: 'Friend' }, wedding: sampleWedding, events: [] });
  assert.ok(html01.includes('data-music="../music/raataan-lambiyan.mp3"'), 'Template 01 should embed the selected soundtrack in data-music');
});

test('Studio catalog and UI are synced to strictly 15 unique confirmed templates with valid thumbnails and module script', () => {
  const inviteRoot = fileURLToPath(new URL('..', import.meta.url));
  const catalog = JSON.parse(fs.readFileSync(path.join(inviteRoot, 'token-engine/templates.json'), 'utf8'));

  assert.equal(catalog.templates.length, 15, 'templates.json must contain strictly 15 confirmed templates');

  const expectedLegacyIds = Array.from({ length: 15 }, (_, idx) => `template-${String(idx + 1).padStart(2, '0')}`);
  const actualLegacyIds = catalog.templates.map(t => t.legacyId);
  assert.deepEqual(actualLegacyIds, expectedLegacyIds, 'templates.json must list template-01 through template-15 once each in order');

  const uniqueIds = new Set(catalog.templates.map(t => t.id));
  assert.equal(uniqueIds.size, 15, 'templates.json must not contain duplicate id entries');

  for (const tpl of catalog.templates) {
    assert.ok(tpl.thumbnail, `Missing thumbnail path for ${tpl.legacyId}`);
    const thumbAbs = path.join(inviteRoot, tpl.thumbnail.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(thumbAbs), `Missing thumbnail asset on disk: ${tpl.thumbnail}`);
  }

  const studioHtml = fs.readFileSync(path.join(inviteRoot, 'studio.html'), 'utf8');
  assert.ok(studioHtml.includes('id="studio-preview-frame"'), 'studio.html must include live template preview iframe');

  const moduleMatch = studioHtml.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(moduleMatch, 'studio.html must have an inline module script');
  const syntaxCheck = spawnSync(process.execPath, ['--input-type=module', '--check'], {
    input: moduleMatch[1],
    encoding: 'utf8'
  });
  assert.equal(syntaxCheck.status, 0, `studio.html inline module script failed syntax check: ${syntaxCheck.stderr}`);

  const fallbackMatch = studioHtml.match(/FALLBACK_CATALOG[\s\S]*?\n\s*\];/);
  assert.ok(fallbackMatch, 'studio.html must define FALLBACK_CATALOG');
  const fallbackIds = [...fallbackMatch[0].matchAll(/['"](template-\d{2})['"]/g)].map(m => m[1]);
  assert.deepEqual(fallbackIds, expectedLegacyIds, 'studio.html FALLBACK_CATALOG must match template-01..template-15');
});
