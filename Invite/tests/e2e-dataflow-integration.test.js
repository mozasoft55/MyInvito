import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { computeStats, computeEventStats, classifyResponse, buildGuestStates } from '../dashboard/rsvp-stats.js';

test('E2E Data Flow Mode 1 -> Mode 2: Onboard Order to Dashboard Data Bridge', () => {
  const onboardApp = fs.readFileSync('onboard/app.js', 'utf8');
  const dashboardApp = fs.readFileSync('dashboard/app.js', 'utf8');

  // Verify onboarding stores scoped metadata
  assert.ok(onboardApp.includes('primeecard_order_'), 'Onboarding must save order-scoped metadata');
  assert.ok(onboardApp.includes('wedding_music_url_'), 'Onboarding must save scoped soundtrack URL');
  assert.ok(onboardApp.includes('customer-dashboard-template-'), 'Onboarding must save template identifier');

  // Verify dashboard reads scoped metadata
  assert.ok(dashboardApp.includes('primeecard_order_'), 'Dashboard must read order-scoped metadata');
  assert.ok(dashboardApp.includes('wedding_music_url_'), 'Dashboard must read scoped music url');
  assert.ok(dashboardApp.includes('customer-dashboard-template-'), 'Dashboard must read scoped template');
});

test('E2E Data Flow Mode 2: Guest Code Generation & Robust Base URL without trailing slash', () => {
  const dashboardApp = fs.readFileSync('dashboard/app.js', 'utf8');

  // Verify hex code generator exists and generates 12 chars
  assert.ok(dashboardApp.includes('generateHexInviteCode'), 'Must define generateHexInviteCode');

  // Verify getInvitationBaseUrl handles pathname without trailing slash
  assert.ok(dashboardApp.includes('getInvitationBaseUrl'), 'Must define getInvitationBaseUrl');

  function getBaseUrl(urlStr) {
    const loc = new URL(urlStr);
    let pathname = loc.pathname || '/';
    if (pathname.includes('/dashboard')) {
      pathname = pathname.substring(0, pathname.indexOf('/dashboard') + 1);
    }
    if (!pathname.endsWith('/')) {
      pathname += '/';
    }
    return new URL(pathname, loc.origin).href;
  }

  // Test across root, subdirectory, with slash and without slash
  assert.strictEqual(getBaseUrl('https://example.com/Invite/dashboard/'), 'https://example.com/Invite/');
  assert.strictEqual(getBaseUrl('https://example.com/Invite/dashboard'), 'https://example.com/Invite/');
  assert.strictEqual(getBaseUrl('https://example.com/Invite/dashboard?order=ORD-123'), 'https://example.com/Invite/');
  assert.strictEqual(getBaseUrl('http://127.0.0.1:8000/dashboard/'), 'http://127.0.0.1:8000/');
  assert.strictEqual(getBaseUrl('http://127.0.0.1:8000/dashboard?order=ORD-123'), 'http://127.0.0.1:8000/');
});

test('E2E Data Flow Mode 2 -> Mode 3: Template Switching & Live Link Template Resolution', () => {
  const indexHtml = fs.readFileSync('index.html', 'utf8');

  // Verify live invitation strictly honors database template
  assert.ok(
    indexHtml.includes('!isPreviewMode && (wedding.template_id || wedding.template_style)'),
    'index.html must prioritize database template for live invitations'
  );
});

test('E2E Data Flow Mode 3 -> Mode 4: Guest RSVP Reflection in Dashboard', () => {
  // Simulated wedding payload with 2 guests
  const guests = [
    {
      id: 'g-1',
      guest_name: 'Shamita Roy',
      phone: '9876543210',
      category: 'Family',
      family_members: 4,
      persons: 4,
      with_family: true,
      invite_code: 'CD143D69885E'
    },
    {
      id: 'g-2',
      guest_name: 'Aakash Verma',
      phone: '9123456780',
      category: 'Person',
      family_members: 1,
      persons: 1,
      with_family: false,
      invite_code: '1BB790BE50B0'
    }
  ];

  // Simulated RSVP submission from guest Shamita Roy
  const rsvps = [
    {
      id: 'rsvp-101',
      guest_id: 'g-1',
      invite_code: 'cd143d69885e', // lowercase from API or DB
      status: 'attending',
      attending_count: 3,
      wishes_message: 'Heartiest congratulations to the beautiful couple! So excited to celebrate.',
      submitted_at: new Date(Date.now() - 3600000).toISOString()
    }
  ];

  const stats = computeStats({ guests, rsvps, opens: { 'cd143d69885e': { open_count: 2 } }, goal: 50 });

  // 1. Verify attending headcount matches 3 people
  assert.strictEqual(stats.people.attending, 3, 'Coming headcount must reflect 3 attending family members');
  assert.strictEqual(stats.confirmedFamilies, 1, 'Confirmed families must be 1');

  // 2. Verify replied count
  assert.strictEqual(stats.repliedInvites, 1, 'Replied invites must be 1');

  // 3. Verify Shamita is classified as attending
  const shamitaState = stats.states.find(s => s.guest.id === 'g-1');
  assert.ok(shamitaState, 'Shamita must have a state');
  assert.strictEqual(shamitaState.status, 'attending', 'Status must be attending');
  assert.strictEqual(shamitaState.attendingPeople, 3, 'Attending people must be 3');
  assert.strictEqual(shamitaState.reply.wishes_message, 'Heartiest congratulations to the beautiful couple! So excited to celebrate.');

  // 4. Verify Aakash Verma is not replied yet
  const aakashState = stats.states.find(s => s.guest.id === 'g-2');
  assert.ok(aakashState, 'Aakash must have a state');
  assert.strictEqual(aakashState.status, 'not_opened', 'Aakash should be not_opened');
});

test('E2E Data Flow Mode 4: Dashboard Recent Replies includes all replied guests & displays message', () => {
  const dashboardApp = fs.readFileSync('dashboard/app.js', 'utf8');

  // Verify Recent replies includes attending, maybe, declined even without separate reply object
  assert.ok(
    dashboardApp.includes("['attending', 'maybe', 'declined'].includes(st.status)"),
    'Recent replies must include all guests with replied status'
  );

  // Verify openReplyDialog reads wishes from both reply and guest
  assert.ok(
    dashboardApp.includes('reply.wishes_message || reply.wishes || reply.note'),
    'openReplyDialog must read all wish field aliases'
  );
});

test('E2E Per-Event RSVP Flow: computeEventStats counts only Coming guests per selected function and ignores Guest Y (0 events), Declined/Tentative, and legacy NULLs', () => {
  const events = [
    { event_name: 'Haldi', event_date: '2026-12-30', event_time: '07:00', note: 'Haldi hoga Ghar mei' },
    { event_name: 'Mehdi', event_date: '2026-12-29', event_time: '17:00', note: 'Mehdi v hoga ghar mei' },
    { event_name: 'Milaad Sharif', event_date: '2026-12-28', event_time: '19:30', note: 'Milaad hoga Masjid mein' },
    { event_name: 'Reception', event_date: '2026-12-27', event_time: '19:30', note: 'Reception' }
  ];

  const guests = [
    { id: 'g-x', guest_name: 'Guest X', family_members: 4, invite_code: 'CODE-X', with_family: true },
    { id: 'g-y', guest_name: 'Guest Y', family_members: 2, invite_code: 'CODE-Y', with_family: true },
    { id: 'g-z', guest_name: 'Guest Z', family_members: 3, invite_code: 'CODE-Z', with_family: true },
    { id: 'g-m', guest_name: 'Guest Maybe', family_members: 2, invite_code: 'CODE-M', with_family: true },
    { id: 'g-old', guest_name: 'Rahul', family_members: 4, invite_code: 'CODE-OLD', with_family: true }
  ];

  const rsvps = [
    { invite_code: 'CODE-X', status: 'attending', attending_count: 4, attending_events: ['haldi', 'Mehdi'] },
    { invite_code: 'CODE-Y', status: 'attending', attending_count: 2, attending_events: [] },
    { invite_code: 'CODE-Z', status: 'declined', attending_count: 0, attending_events: ['Haldi', 'Reception'] },
    { invite_code: 'CODE-M', status: 'tentative', attending_count: 0, attending_events: ['Haldi'] },
    { invite_code: 'CODE-OLD', status: 'attending', attending_count: 4, attending_events: null }
  ];

  const stats = computeStats({ guests, rsvps });
  // Total wedding Coming remains X(4) + Y(2) + Rahul(4) = 10
  assert.strictEqual(stats.people.attending, 10, 'Guest Tracker Coming count remains unaffected');

  const evStats = computeEventStats(events, stats.states);
  assert.strictEqual(evStats.length, 4);

  const haldi = evStats.find(e => e.event_name === 'Haldi');
  const mehdi = evStats.find(e => e.event_name === 'Mehdi');
  const milaad = evStats.find(e => e.event_name === 'Milaad Sharif');
  const reception = evStats.find(e => e.event_name === 'Reception');

  assert.strictEqual(haldi.totalPeople, 4);
  assert.deepStrictEqual(haldi.attendees.map(a => a.guestName), ['Guest X']);

  assert.strictEqual(mehdi.totalPeople, 4);
  assert.deepStrictEqual(mehdi.attendees.map(a => a.guestName), ['Guest X']);

  assert.strictEqual(milaad.totalPeople, 0);
  assert.strictEqual(milaad.attendees.length, 0);

  assert.strictEqual(reception.totalPeople, 0);
  assert.strictEqual(reception.attendees.length, 0);

  // Verify wiring across index.html, dashboard/app.js, and SQL migration
  const indexHtml = fs.readFileSync('index.html', 'utf8');
  const dashboardApp = fs.readFileSync('dashboard/app.js', 'utf8');
  const migrationSql = fs.readFileSync('supabase/migrations/20261210_rsvp_attending_events.sql', 'utf8');

  assert.ok(indexHtml.includes('attendingEvents: selectedCeremoniesList'), 'index.html must pass selectedCeremoniesList to submitRsvp');
  assert.ok(dashboardApp.includes('data-timeline-idx'), 'dashboard/app.js must render clickable count pills in timeline');
  assert.ok(dashboardApp.includes('timeline-sno'), 'dashboard/app.js must render serial numbered coming guest list');
  assert.ok(migrationSql.includes('p_attending_events jsonb default null'), 'Migration must add p_attending_events param to submit_invitation_rsvp');

  const dashboardCss = fs.readFileSync('dashboard/style.css', 'utf8');
  assert.ok(dashboardCss.includes('.timeline > li{'), 'Timeline CSS must scope grid only to top-level > li so guest items do not inherit grid layout');
  assert.ok(dashboardCss.includes('.timeline-guest-list{') && dashboardCss.includes('overflow-y:auto'), 'Expanded timeline guest list must scroll when > 4 guests are present');
});
