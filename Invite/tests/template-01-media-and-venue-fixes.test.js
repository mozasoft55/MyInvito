import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import renderT01 from '../templates/template-01.js';
import { fetchInvitationByCode, clearInvitationCache, normalizeWeddingRecord } from '../api.js';
import { SUPABASE_CONFIG } from '../supabase-config.js';
import { validateOnboarding } from '../onboarding-core.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

test('Defect 01 (Template-01): banquet venue is rendered ONLY in Celebration Venue (#p5), never inside Ceremony cards (#p4)', () => {
  const html = renderT01({
    guest: { name: 'Rina', persons: 1, with_family: false },
    wedding: {
      bride_name: 'Ayesha',
      groom_name: 'Zaid',
      date: '2026-12-20',
      time: '19:30',
      venue_title: 'Anderela Hall',
      venue: 'Andrilla Banqut, howrah',
      address: 'Howrah, West Bengal',
      comment: 'Black tie preferred'
    },
    events: [
      { event_name: 'MEHDI', event_date: '2026-12-18', event_time: '17:00', note: 'Henna & music' },
      { event_name: 'MILAAD SHARIF', event_date: '2026-12-19', event_time: '18:00', venue: 'Anderela Hall', note: '' }
    ]
  });

  const progStart = html.indexOf('id="p4"');
  const venueStart = html.indexOf('id="p5"');
  assert.ok(progStart > 0 && venueStart > progStart, 'Both programme and venue sections must render');

  const progHtml = html.slice(progStart, venueStart);
  const venueHtml = html.slice(venueStart);

  // Ceremony cards must render names & timings without banquet hall leak
  assert.match(progHtml, /MEHDI/);
  assert.match(progHtml, /MILAAD SHARIF/);
  assert.ok(!progHtml.includes('Anderela Hall'), 'Main banquet title must NOT appear inside Ceremony cards');
  assert.ok(!progHtml.includes('Andrilla Banqut'), 'Main banquet venue must NOT appear inside Ceremony cards');
  assert.ok(!progHtml.includes('class="prog-item-venue"'), 'Banquet location element must not render inside ceremony cards when matching main venue');
  assert.ok(!progHtml.includes('Black tie preferred'), 'Main venue comment must NOT leak into ceremony cards');

  // Main Celebration Venue section must still display Anderela Hall & address
  assert.ok(venueHtml.includes('Anderela Hall'), 'CELEBRATION VENUE section must keep venue title');
  assert.ok(venueHtml.includes('Howrah, West Bengal'), 'CELEBRATION VENUE section must keep address');
});

test('Defect 02 & 03 (Template-01): custom uploaded DB audio and HTTPS photos render in fresh cross-device environment (zero localStorage)', () => {
  const customBrideUrl = 'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-photos/bride-abc.webp';
  const customGroomUrl = 'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-photos/groom-abc.webp';
  const customVenueUrl = 'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-photos/venue-abc.webp';
  const customSongUrl = 'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-music/song-abc.mp3';

  const normalized = normalizeWeddingRecord({
    id: 'w-t01',
    bride_name: 'Sana',
    groom_name: 'Ayaan',
    template_style: 'template-01',
    image1: customGroomUrl,
    image2: customBrideUrl,
    image4: customVenueUrl,
    music_url: customSongUrl,
    venue: 'Royal Heritage Palace'
  });

  const html = renderT01({
    guest: { name: 'Guest', persons: 1 },
    wedding: normalized,
    events: []
  });

  assert.ok(html.includes(`data-music="${customSongUrl}"`), 'Template-01 must embed DB custom song URL in data-music');
  assert.ok(html.includes(customBrideUrl), 'Template-01 must render DB bride photo URL');
  assert.ok(html.includes(customGroomUrl), 'Template-01 must render DB groom photo URL');
  assert.ok(html.includes(customVenueUrl), 'Template-01 must render DB venue photo URL');
  assert.ok(!html.includes('./assets/template-01-bride.png'), 'Must not fall back to default bride illustration when DB photo exists');
  assert.ok(!html.includes('./assets/template-01-groom.png'), 'Must not fall back to default groom illustration when DB photo exists');
  assert.ok(!html.includes('./assets/template-06-bride.webp'), 'Must not fall back to template-06 bride illustration');
  assert.ok(!html.includes('./music/din-shagna-da.mp3'), 'Must not fall back to default music when DB song exists');

  // Empty DB media should use Template-01 own default bride/groom illustrations (not template-06)
  const emptyHtml = renderT01({ guest: { name: 'Guest' }, wedding: { bride_name: 'A', groom_name: 'B' }, events: [] });
  assert.ok(emptyHtml.includes('./assets/template-01-bride.png'), 'Template-01 empty DB fallback must use template-01-bride.png');
  assert.ok(emptyHtml.includes('./assets/template-01-groom.png'), 'Template-01 empty DB fallback must use template-01-groom.png');
  assert.ok(!emptyHtml.includes('./assets/template-06-bride.webp'), 'Template-01 empty DB fallback must NOT use template-06-bride.webp');
  assert.ok(!emptyHtml.includes('./assets/template-06-groom.webp'), 'Template-01 empty DB fallback must NOT use template-06-groom.webp');
});

test('Defect 02 & 03 (api.js): lookup_invitation hydrates wedding_details from REST if RPC returned only bare weddings columns', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  SUPABASE_CONFIG.anonKey = 'test-publishable-key';
  clearInvitationCache();

  const customBride = 'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-photos/bride-prod.webp';
  const customGroom = 'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-photos/groom-prod.webp';
  const customVenue = 'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-photos/venue-prod.webp';
  const customSong = 'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-music/song-prod.mp3';

  const paths = [];
  globalThis.fetch = async url => {
    const u = new URL(url);
    paths.push(u.pathname);
    if (u.pathname === '/rest/v1/rpc/lookup_invitation') {
      return Response.json({
        success: true,
        guest: { id: 'g-1', wedding_id: 'w-bare-1', invite_code: 'CROSSDEV01', guest_name: 'Tariq', family_members: 1 },
        wedding: { id: 'w-bare-1', source_id: null, bride_name: 'Noor', groom_name: 'Rehan', couple_name: 'Noor & Rehan', template_style: 'template-01', event_date: '2026-12-30', updated_at: '2026-12-02T13:41:20Z' },
        events: [{ event_name: 'Nikah', event_date: '2026-12-30', event_time: '19:30', note: '' }]
      });
    }
    if (u.pathname === '/rest/v1/wedding_details') {
      return Response.json([{
        wedding_id: 'w-bare-1',
        venue: 'Andrilla Banqut, howrah',
        venue_title: 'Anderela Hall',
        address: 'Howrah, WB',
        image1: customGroom,
        image2: customBride,
        image4: customVenue,
        music_url: customSong
      }]);
    }
    throw new Error('Unexpected fetch: ' + u.pathname);
  };

  const payload = await fetchInvitationByCode('CROSSDEV01', { skipCache: true });
  assert.ok(paths.includes('/rest/v1/wedding_details'), 'Must automatically fetch wedding_details when lookup_invitation omits detail columns');
  assert.equal(payload.wedding.bride_photo, customBride);
  assert.equal(payload.wedding.groom_photo, customGroom);
  assert.equal(payload.wedding.venue_photo, customVenue);
  assert.equal(payload.wedding.music_url, customSong);
  assert.equal(payload.wedding.venue_title, 'Anderela Hall');
});

test('Media Hygiene: dead blob: URLs are stripped across onboarding-core, api, onboard, and index', () => {
  const onboardingResult = validateOnboarding({
    customer_name: 'Rahul Kumar',
    phone: '9876543210',
    email: 'rahul@example.com',
    city: 'Howrah',
    bride_name: 'Sangita',
    groom_name: 'Rahul',
    event_date: '2027-02-28',
    template_style: 'template-01',
    theme_name: 'maroon',
    package_code: 'standard',
    payment_mode: 'cash',
    groom_photo: 'blob:https://example.com/123',
    bride_photo: 'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-photos/bride.webp',
    music_url: 'blob:https://example.com/audio-123',
    events: [{ event_name: 'Haldi', event_date: '2027-02-27', event_time: '10:00' }]
  });

  assert.equal(onboardingResult.value.groom_photo, '');
  assert.equal(onboardingResult.value.music_url, '');
  assert.equal(
    onboardingResult.value.bride_photo,
    'https://skpcxbdrmsnwmggjodkz.supabase.co/storage/v1/object/public/wedding-photos/bride.webp'
  );

  const normalized = normalizeWeddingRecord({
    bride_name: 'S',
    groom_name: 'R',
    bride_photo: 'blob:https://other-browser/img',
    music_url: 'blob:https://other-browser/audio'
  });
  assert.equal(normalized.bride_photo, '');
  assert.equal(normalized.music_url, '');

  const onboardCode = fs.readFileSync(path.join(rootDir, 'onboard/app.js'), 'utf8');
  assert.match(onboardCode, /async function uploadAudioToSupabase/);
  assert.match(onboardCode, /bucket = 'wedding-music'/);
  assert.ok(!onboardCode.includes("MP_UPLOAD_ENDPOINT, { method: 'POST'"), 'Must not rely on non-existent /api/music endpoint');

  const indexCode = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.match(indexCode, /if \(!s \|\| s\.startsWith\('blob:'\)\) return ''/, 'index.html audio normalizers must reject stale blob URLs');
  assert.match(indexCode, /if \(dbMusicChoice === 'none' \|\| wedding\.music_disabled\)[\s\S]{0,160}else if \(dbMusicChoice\)/, 'index.html must prioritize DB music_url over local fallbacks');

  assert.match(onboardCode, /async function syncOrderMediaToDatabase/);
  assert.match(onboardCode, /rpc\/save_order_media/);
  assert.match(onboardCode, /Promise\.all\(\[/, 'Must upload customer photos in parallel');
  assert.match(onboardCode, /if \(res\.ok\)\s*\{\s*return \{ ok: true[\s\S]{0,160}console\.error\('\[Onboard\] save_order_media failed'/, 'Must log explicit errors instead of silently ignoring save_order_media failures');
  assert.match(onboardCode, /!mediaSyncResult\.skipped && !mediaSyncResult\.ok/, 'Must alert user when server media persistence fails');

  const apiCode = fs.readFileSync(path.join(rootDir, 'api.js'), 'utf8');
  assert.match(apiCode, /const isPreviewCode = inflightKey === 'PREVIEW' \|\| inflightKey\.startsWith\('PREVIEW-'\)/, 'Live invite lookups must use DB as single source of truth without localStorage media backfill');

  const dashCode = fs.readFileSync(path.join(rootDir, 'dashboard/app.js'), 'utf8');
  assert.match(dashCode, /syncCachedMediaIfMissingOnServer/);
  assert.match(dashCode, /save_order_media/);

  const sql = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/20261203_media_storage_and_lookup_hydration.sql'),
    'utf8'
  );
  assert.match(sql, /create or replace function public\.save_order_media\(/);
  assert.match(sql, /jsonb_build_object\([\s\S]*\)\s*\|\|\s*jsonb_build_object\(/);
  assert.match(sql, /Anon update wedding-photos/);
  assert.match(sql, /Anon update wedding-music/);

  const standaloneSql = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/20261203_02_save_order_media.sql'),
    'utf8'
  );
  assert.match(standaloneSql, /create or replace function public\.save_order_media\(/);
  assert.match(standaloneSql, /from public\.customers c[\s\S]*c\.customer_id/);
  assert.match(standaloneSql, /sha256\(convert_to\(v_token, 'UTF8'\)\)/);
  assert.ok(!standaloneSql.includes('function_dummy'), 'Standalone save_order_media SQL must be clean without dummy variables');
});
