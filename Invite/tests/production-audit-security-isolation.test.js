import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fetchInvitationByCode } from '../api.js';
import { SUPABASE_CONFIG } from '../supabase-config.js';
import { validateImageFile } from '../utils/image-compressor.js';
import { AudioController } from '../token-engine/AudioController.js';
import { computeStats, computeEventStats } from '../dashboard/rsvp-stats.js';

test.before(() => {
  SUPABASE_CONFIG.anonKey = 'test-publishable-key';
});

function installMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial).map(([k, v]) => [k, String(v)]));
  const mockStorage = {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(String(k), String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    }
  };
  return mockStorage;
}

test('Audit 1A: Multi-tenant Customer A vs Customer B preview/local isolation & zero music/photo cross-leak', async t => {
  const origLocalStorage = globalThis.localStorage;
  const origFetch = globalThis.fetch;
  t.after(() => {
    globalThis.localStorage = origLocalStorage;
    globalThis.fetch = origFetch;
  });

  // Customer A has ORD-AAA stored with their own photo and custom music.
  // Customer B has ORD-BBB stored in the SAME browser with a different photo, venue, and music.
  // Note: legacy un-scoped key 'wedding-music-url' intentionally contains Customer A's URL to verify B does NOT inherit it!
  globalThis.localStorage = installMockStorage({
    'wedding-music-url': 'https://cdn.example.com/customer-a-leaked-track.mp3',
    'wedding-music-title': 'Leaked Customer A Track',
    'customer-dashboard-guests-ORD-AAA': JSON.stringify([
      { id: 'ga1', invite_code: 'PREVIEW-ORD-AAA', guest_name: 'Preview A', persons: 2 }
    ]),
    'customer-dashboard-guests-ORD-BBB': JSON.stringify([
      { id: 'gb1', invite_code: 'PREVIEW-ORD-BBB', guest_name: 'Preview B', persons: 2 }
    ]),
    'primeecard_order_ORD-AAA': JSON.stringify({
      order_reference: 'ORD-AAA',
      preview_guest_code: 'PREVIEW-ORD-AAA',
      bride_name: 'Ananya Sen',
      groom_name: 'Vikram Roy',
      venue_name: 'Palace A',
      bride_photo: 'https://cdn.example.com/scopeA/brideA.webp',
      music_url: 'https://cdn.example.com/scopeA/songA.mp3'
    }),
    'primeecard_order_ORD-BBB': JSON.stringify({
      order_reference: 'ORD-BBB',
      preview_guest_code: 'PREVIEW-ORD-BBB',
      bride_name: 'Meera Kapoor',
      groom_name: 'Rohan Malhotra',
      venue_name: 'Palace B',
      bride_photo: 'https://cdn.example.com/scopeB/brideB.webp',
      music_url: 'https://cdn.example.com/scopeB/songB.mp3'
    }),
    'primeecard_deleted_invite_codes_ORD-AAA': JSON.stringify(['GUEST-01'])
  });

  // Fallback mock fetch if preview lookup goes online; for PREVIEW-* localMatch returns first
  globalThis.fetch = async () => Response.json(null);

  // 1. Preview lookup for Customer B must strictly return Customer B data
  const resB = await fetchInvitationByCode('PREVIEW-ORD-BBB');
  assert.equal(resB.wedding.bride_name, 'Meera Kapoor');
  assert.equal(resB.wedding.groom_name, 'Rohan Malhotra');
  assert.equal(resB.wedding.venue, 'Palace B');
  assert.equal(resB.wedding.bride_photo, 'https://cdn.example.com/scopeB/brideB.webp');
  assert.equal(resB.wedding.music_url, 'https://cdn.example.com/scopeB/songB.mp3');

  // 2. If Customer B has no music set in order JSON, they must NOT inherit Customer A's un-scoped legacy key
  const orderB = JSON.parse(globalThis.localStorage.getItem('primeecard_order_ORD-BBB'));
  delete orderB.music_url;
  globalThis.localStorage.setItem('primeecard_order_ORD-BBB', JSON.stringify(orderB));
  const resBNoMusic = await fetchInvitationByCode('PREVIEW-ORD-BBB', { skipCache: true });
  assert.notEqual(resBNoMusic.wedding.music_url, 'https://cdn.example.com/customer-a-leaked-track.mp3');

  // 3. Order-scoped deleted code isolation: deleting GUEST-01 in ORD-AAA must NOT block GUEST-01 in ORD-BBB!
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body || '{}');
    assert.equal(body.p_invite_code, 'GUEST-01');
    return Response.json({
      guest: { wedding_id: 'w-bbb', invite_code: 'GUEST-01', guest_name: 'Customer B Guest', persons: 2 },
      wedding: { id: 'w-bbb', order_reference: 'ORD-BBB', couple_name: 'Meera & Rohan', template_style: 'template-03' },
      events: []
    });
  };
  const guestB = await fetchInvitationByCode('GUEST-01', { skipCache: true });
  assert.equal(guestB.guest.name, 'Customer B Guest');
  assert.equal(guestB.wedding.order_reference, 'ORD-BBB');

  // 4. Conversely, GUEST-01 belonging to ORD-AAA MUST be blocked!
  globalThis.fetch = async () => Response.json({
    guest: { wedding_id: 'w-aaa', invite_code: 'GUEST-01', guest_name: 'Customer A Guest', persons: 2 },
    wedding: { id: 'w-aaa', order_reference: 'ORD-AAA', couple_name: 'Ananya & Vikram', template_style: 'template-03' },
    events: []
  });
  await assert.rejects(
    () => fetchInvitationByCode('GUEST-01', { skipCache: true }),
    /cancelled or withdrawn/i
  );
});

test('Audit 1B: AudioController mute preference is scoped per invite query context', t => {
  const origSession = globalThis.sessionStorage;
  const origWin = globalThis.window;
  t.after(() => {
    globalThis.sessionStorage = origSession;
    globalThis.window = origWin;
  });

  globalThis.sessionStorage = installMockStorage({
    guest_music_muted: 'true',
    guest_music_muted_ctx: '?code=GUEST-A'
  });

  globalThis.window = { location: { search: '?code=GUEST-A' }, addEventListener() {}, removeEventListener() {} };
  const audioA = new AudioController({ audioSrc: './invitation.mp3', autoRender: false });
  assert.equal(audioA.isUserMuted, true, 'Guest A should remain muted for Guest A invite context');

  globalThis.window = { location: { search: '?code=GUEST-B' }, addEventListener() {}, removeEventListener() {} };
  const audioB = new AudioController({ audioSrc: './invitation.mp3', autoRender: false });
  assert.equal(audioB.isUserMuted, false, 'Guest B invite context must not inherit Guest A mute flag');
});

test('Audit 2: All 15 templates (01-15) escape XSS & URL/attribute injection across guest, couple, venue & media fields', async () => {
  const xssScript = '<script>window.__xss=1</script>';
  const xssAttr = 'x" onerror="window.__xss=2" style="background:url(javascript:alert(1))';
  const maliciousWedding = {
    bride_name: `Priya ${xssScript}`,
    groom_name: `Arjun ${xssScript}`,
    bride_parents: `Mr & Mrs ${xssScript}`,
    groom_parents: `Mr & Mrs ${xssScript}`,
    bride_address: `Kolkata ${xssAttr}`,
    groom_address: `Delhi ${xssAttr}`,
    date: '2026-12-20',
    time: '7:00 PM',
    venue: `Royal Hall ${xssScript}`,
    venue_name: `Royal Hall ${xssScript}`,
    address: `10 Park St ${xssAttr}`,
    venue_address: `10 Park St ${xssAttr}`,
    map_url: 'javascript:alert(1)',
    rsvp_contacts: '+919999999999',
    message: `Blessings ${xssScript}`,
    bride_photo: `https://cdn.example.com/b.jpg'"><img src=x onerror=alert(1)>`,
    groom_photo: `javascript:alert(1)`,
    venue_photo: `https://cdn.example.com/v.jpg" onclick="alert(1)`,
    landing_background: `https://cdn.example.com/bg.webp');background:url(javascript:alert(1)`
  };
  const maliciousGuest = {
    name: `Aarav ${xssScript}`,
    guest_name: `Aarav ${xssScript}`,
    persons: 2,
    with_family: false
  };
  const maliciousEvents = [
    {
      event_name: `Haldi ${xssScript}`,
      event_date: '2026-12-19',
      event_time: '11:00 AM',
      venue: `Lawn ${xssScript}`,
      note: `Yellow attire ${xssScript}`,
      photo_url: `https://cdn.example.com/ev.jpg" onerror="alert(1)`
    }
  ];

  for (let num = 1; num <= 15; num++) {
    const id = `template-${String(num).padStart(2, '0')}`;
    const mod = await import(`../templates/${id}.js`);
    const html = mod.default({ guest: maliciousGuest, wedding: maliciousWedding, events: maliciousEvents });
    assert.equal(typeof html, 'string', `${id} must return HTML string`);
    assert.ok(html.length > 300, `${id} HTML output must be non-trivial`);
    assert.doesNotMatch(html, /<script>window\.__xss=1<\/script>/, `${id} leaked unescaped <script> tag`);
    assert.doesNotMatch(
      html,
      /(?:href|src|action)\s*=\s*['"]?\s*javascript:|style\s*=\s*['"][^"'&<>]*javascript:/i,
      `${id} leaked executable javascript: URI`
    );
    assert.doesNotMatch(html, /style="[^"]*window\.__xss/i, `${id} leaked unescaped style attribute breakout`);
    assert.doesNotMatch(html, /on(?:error|load|click)\s*=\s*(?:["'][^"'&<>]*|\S*[^&;])(?:window\.__xss|alert\(1\))/i, `${id} leaked executable event handler attribute`);
  }
});

test('Audit 3: Security hardening migration, verify-payment MFA check & HTTP security headers contract', () => {
  const migrationSql = fs.readFileSync('supabase/migrations/20261215_security_rls_and_isolation_hardening.sql', 'utf8');
  const verifyFn = fs.readFileSync('supabase/functions/verify-payment/index.ts', 'utf8');
  const headers = fs.readFileSync('_headers', 'utf8');
  const apiSource = fs.readFileSync('api.js', 'utf8');

  // 1. Open storage bucket read/update policies dropped and replaced with regex folder-scoped INSERT
  assert.match(migrationSql, /drop policy if exists "Public read wedding-photos"/i);
  assert.match(migrationSql, /drop policy if exists "Anon update wedding-photos"/i);
  assert.match(migrationSql, /drop policy if exists "Scoped upload wedding-photos"/i);
  assert.match(migrationSql, /\^\[\s*A-Za-z0-9_-\s*\]\{8,72\}\/\[A-Za-z0-9\._-\]\+\$/);

  // 2. Token enforcement in save_order_media & owner auth in manage_customer_dashboard
  assert.match(migrationSql, /Valid dashboard authorization token is required to update media/i);
  assert.match(migrationSql, /drop function if exists public\.manage_customer_dashboard\(text, text, jsonb\)/i);
  assert.match(migrationSql, /v_authorized/i);
  assert.match(migrationSql, /v_order\.wedding_id/i);

  // 3. Capacity clamp in RSVP + Admin MFA in DB & Edge Function
  assert.match(migrationSql, /greatest\(1, coalesce\(v_guest\.persons, v_guest\.family_members, 1\)\)/i);
  assert.match(migrationSql, /is_admin_mfa\(\)/i);
  assert.match(migrationSql, /'aal2'/);
  assert.match(verifyFn, /getAuthenticatorAssuranceLevel/);
  assert.match(verifyFn, /,\s*403\s*\)/);

  // 4. Security headers in Cloudflare _headers
  assert.match(headers, /X-Frame-Options:\s*SAMEORIGIN/);
  assert.match(headers, /Strict-Transport-Security:/);
  assert.match(headers, /Permissions-Policy:/);

  // 5. findGuestByCodeFromRest no longer leaks full select=*
  assert.doesNotMatch(apiSource, /guests\?invite_code=.*&select=\*/);
});

test('Audit 4A: Upload validation rejects empty, oversized, PDF/HTML/SVG disguised payloads cleanly', () => {
  assert.throws(() => validateImageFile(null), /valid image file/i);
  assert.throws(() => validateImageFile(new Blob([], { type: 'image/jpeg' })), /empty \(0 bytes\)/i);
  assert.throws(
    () => validateImageFile(new File(['<html><script>alert(1)</script></html>'], 'xss.html', { type: 'text/html' })),
    /Unsupported format/i
  );
  assert.throws(
    () => validateImageFile(new File(['%PDF-1.7'], 'doc.pdf', { type: 'application/pdf' })),
    /Unsupported format/i
  );
  assert.throws(
    () => validateImageFile(new File(['<svg onload=alert(1)/>'], 'vec.svg', { type: 'image/svg+xml' })),
    /Unsupported format/i
  );
  // Fake oversized Blob-like File check (26 MB)
  const fakeHuge = Object.create(Blob.prototype);
  Object.defineProperty(fakeHuge, 'size', { value: 26 * 1024 * 1024 });
  Object.defineProperty(fakeHuge, 'type', { value: 'image/jpeg' });
  Object.defineProperty(fakeHuge, 'name', { value: 'huge.jpg' });
  assert.throws(() => validateImageFile(fakeHuge), /exceeds the maximum allowed limit/i);

  // Valid image passes cleanly
  assert.doesNotThrow(() => validateImageFile(new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'photo.jpg', { type: 'image/jpeg' })));
});

test('Audit 4B: Concurrent 100-request deduplication & 500-guest dataset RSVP analytics stress test', async t => {
  const origFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = origFetch; });

  let networkCalls = 0;
  globalThis.fetch = async () => {
    networkCalls++;
    await new Promise(r => setTimeout(r, 15));
    return Response.json({
      guest: { wedding_id: 'w-load', invite_code: 'LOAD-01', guest_name: 'VIP Load Guest', persons: 2 },
      wedding: { id: 'w-load', couple_name: 'A & B', template_style: 'template-01' },
      events: [{ event_name: 'Sangeet' }, { event_name: 'Wedding' }]
    });
  };

  // Clear first, then fire 100 concurrent calls for LOAD-01 -> must collapse into 1 fetch!
  const results = await Promise.all(
    Array.from({ length: 100 }, (_, idx) => fetchInvitationByCode('LOAD-01', idx === 0 ? { skipCache: true } : {}))
  );
  assert.equal(networkCalls, 1, '100 concurrent invitation opens for same code must share single in-flight request');
  assert.equal(results.length, 100);
  assert.ok(results.every(r => r.guest.name === 'VIP Load Guest'));

  // 500-guest stress computation
  const guests500 = Array.from({ length: 500 }, (_, i) => ({
    id: `g-${i}`,
    invite_code: `CODE-${i}`,
    guest_name: `Guest ${i}`,
    persons: (i % 4) + 1
  }));
  const rsvps500 = Array.from({ length: 500 }, (_, i) => ({
    guest_id: `g-${i}`,
    invite_code: `CODE-${i}`,
    guest_name: `Guest ${i}`,
    response: i % 5 === 0 ? 'Unable to attend' : (i % 5 === 1 ? 'Not sure yet' : 'Gladly accepting'),
    status: i % 5 === 0 ? 'declined' : (i % 5 === 1 ? 'maybe' : 'attending'),
    attending_count: i % 5 === 0 ? 0 : ((i % 4) + 1),
    attending_events: i % 5 === 0 ? [] : (i % 2 === 0 ? ['Sangeet', 'Wedding'] : ['Wedding'])
  }));

  const t0 = performance.now();
  const stats = computeStats({ guests: guests500, rsvps: rsvps500 });
  const evStats = computeEventStats(
    [{ event_name: 'Sangeet' }, { event_name: 'Wedding' }],
    stats.states
  );
  const elapsedMs = performance.now() - t0;

  assert.equal(stats.repliedInvites, 500);
  assert.equal(stats.invites.attending, 300);
  assert.equal(stats.invites.declined, 100);
  assert.equal(evStats.length, 2);
  assert.equal(evStats[1].attendees.length, 300);
  assert.ok(elapsedMs < 250, `Expected 500-guest computation < 250ms, took ${elapsedMs.toFixed(2)}ms`);
});
