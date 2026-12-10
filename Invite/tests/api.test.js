import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchInvitationByCode, fetchWeddingById, submitRsvp } from '../api.js';
import { SUPABASE_CONFIG } from '../supabase-config.js';

test.before(() => { SUPABASE_CONFIG.anonKey = 'test-publishable-key'; });

test('fetchInvitationByCode returns guest, wedding, and programme from the lookup RPC', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async (url, options) => {
    assert.equal(new URL(url).pathname, '/rest/v1/rpc/lookup_invitation');
    assert.equal(options.method, 'POST');
    assert.equal(JSON.parse(options.body).p_invite_code, 'VIP-AKBAR-01');
    return Response.json({
      guest: {
        wedding_id: 'c8675da8-54d0-4aef-9008-03fdd1a44702',
        invite_code: 'VIP-AKBAR-01',
        guest_name: 'Ayesha Rahman',
        family_members: 3,
        category: 'family',
        with_family: true
      },
      wedding: {
        id: 'c8675da8-54d0-4aef-9008-03fdd1a44702',
        couple_name: 'Tarana & Akbar',
        event_date: '2026-10-27',
        template_style: 'template-02',
        theme_color: '#123456',
        time: '18:30',
        venue: 'Garden Hall',
        theme_colors: { primary: '#123456', accent: '#abcdef' }
      },
      events: [{
        event_name: 'Mehndi',
        event_date: '2026-10-26',
        event_time: '19:00',
        note: 'Dinner follows'
      }]
    });
  };

  const result = await fetchInvitationByCode(' VIP-AKBAR-01 ');
  assert.equal(result.guest.name, 'Ayesha Rahman');
  assert.equal(result.guest.persons, 3);
  assert.equal(result.guest.with_family, true);
  assert.equal(result.wedding.bride_name, 'Tarana');
  assert.equal(result.wedding.groom_name, 'Akbar');
  assert.equal(result.wedding.date, '2026-10-27');
  assert.equal(result.wedding.template_id, 'template-02');
  assert.equal(result.wedding.time, '6:30 PM');
  assert.deepEqual(result.wedding.theme_colors, { primary: '#123456', accent: '#abcdef' });
  assert.equal(result.events[0].event_name, 'Mehndi');
  assert.equal(result.events[0].event_time, '7:00 PM');
});

test('fetchInvitationByCode reports missing codes and unknown invitations', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let requested = false;
  globalThis.fetch = async () => {
    requested = true;
    return Response.json(null);
  };

  await assert.rejects(fetchInvitationByCode(' '), /personalized invitation/i);
  assert.equal(requested, false);
  await assert.rejects(fetchInvitationByCode('UNKNOWN'), /code was not found/i);
});

test('fetchWeddingById reads the complete normalized payload from the RPC', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async (url, options) => {
    assert.equal(new URL(url).pathname, '/rest/v1/rpc/lookup_wedding');
    assert.equal(JSON.parse(options.body).p_wedding_id, 'wedding-uuid');
    return Response.json({
      wedding: {
        id: 'wedding-uuid',
        couple_name: 'Tarana & Akbar',
        event_date: '2026-10-27',
        template_style: 'template-02',
        theme_color: '#123456'
      },
      events: [{
        event_name: 'Nikah',
        event_date: '2026-10-27',
        event_time: '11:30',
        note: ''
      }]
    });
  };

  const result = await fetchWeddingById('wedding-uuid');
  assert.equal(result.wedding.date, '2026-10-27');
  assert.equal(result.wedding.bride_name, 'Tarana');
  assert.equal(result.events[0].event_name, 'Nikah');
  assert.equal(result.events[0].event_time, '11:30 AM');
});

test('submitRsvp saves responses through the invite-code RPC without trusting a wedding ID', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async (url, options) => {
    assert.equal(new URL(url).pathname, '/rest/v1/rpc/submit_invitation_rsvp');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), {
      p_invite_code: 'VIP-AKBAR-01',
      p_status: 'attending',
      p_attending_count: 2,
      p_wishes_message: 'Congratulations!'
    });
    return Response.json({ success: true, message: 'Your RSVP has been saved.' });
  };

  const result = await submitRsvp({
    inviteCode: 'VIP-AKBAR-01',
    response: 'attending',
    attendees: 2,
    wishesMessage: ' Congratulations! ',
    capacity: 3
  });
  assert.equal(result.success, true);
});

test('submitRsvp rejects an attendee count above invitation capacity before requesting', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let requested = false;
  globalThis.fetch = async () => { requested = true; };

  await assert.rejects(submitRsvp({
    inviteCode: 'VIP-AKBAR-01',
    response: 'attending',
    attendees: 4,
    capacity: 3
  }), /between 1 and 3/);
  assert.equal(requested, false);
});

test('submitRsvp sends zero attendees for declined and tentative responses', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const submitted = [];
  globalThis.fetch = async (_url, options) => {
    submitted.push(JSON.parse(options.body));
    return Response.json({ success: true });
  };

  for (const status of ['declined', 'tentative']) {
    await submitRsvp({
      inviteCode: 'VIP-AKBAR-01',
      response: status,
      attendees: 3,
      capacity: 3
    });
  }
  assert.deepEqual(submitted.map(body => [body.p_status, body.p_attending_count]), [
    ['declined', 0],
    ['tentative', 0]
  ]);
});

test('fetchInvitationByCode retries transient HTTP 408 once, but never retries HTTP 404 or caller aborts', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });

  // 1. HTTP 408: should retry once
  let attempts408 = 0;
  globalThis.fetch = async () => {
    attempts408++;
    if (attempts408 === 1) {
      return new Response(JSON.stringify({ message: 'Request Timeout' }), { status: 408 });
    }
    return Response.json({
      guest: { wedding_id: 'w1', invite_code: 'CODE-408', guest_name: 'Test', family_members: 1 },
      wedding: { couple_name: 'A & B', template_style: 'template-02', event_date: '2026-12-05' },
      events: []
    });
  };

  const res408 = await fetchInvitationByCode('CODE-408');
  assert.equal(attempts408, 2, 'HTTP 408 should trigger exactly one retry');
  assert.equal(res408.guest.name, 'Test');

  // 2. HTTP 404: client error, should NOT retry
  let attempts404 = 0;
  globalThis.fetch = async () => {
    attempts404++;
    return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
  };

  await assert.rejects(fetchInvitationByCode('CODE-404'), /Not Found/);
  assert.equal(attempts404, 1, 'HTTP 404 should never be retried');

  // 3. Caller Abort: should NOT retry
  let attemptsAbort = 0;
  const callerController = new AbortController();
  globalThis.fetch = async () => {
    attemptsAbort++;
    callerController.abort();
    const abortErr = new Error('The user aborted a request.');
    abortErr.name = 'AbortError';
    throw abortErr;
  };

  await assert.rejects(
    fetchInvitationByCode('CODE-ABORT', { signal: callerController.signal }),
    /cancelled|aborted/i
  );
  assert.equal(attemptsAbort, 1, 'Explicit caller abort should never be retried');
});

test('fetchInvitationByCode aborts immediately if caller cancels during the 400ms retry backoff and never starts a second request', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });

  let fetchCallCount = 0;
  const callerController = new AbortController();

  globalThis.fetch = async () => {
    fetchCallCount++;
    if (fetchCallCount === 1) {
      // Simulate transient 503 gateway error, then abort callerController during backoff (at 50ms)
      setTimeout(() => {
        callerController.abort();
      }, 50);
      return new Response(JSON.stringify({ message: 'Service Unavailable' }), { status: 503 });
    }
    // If a second request ever starts, this should fail the test
    fetchCallCount++;
    return Response.json({ success: true });
  };

  const startTime = Date.now();
  await assert.rejects(
    fetchInvitationByCode('CODE-ABORT-DURING-BACKOFF', { signal: callerController.signal }),
    /cancelled|aborted/i
  );
  const elapsed = Date.now() - startTime;

  assert.equal(fetchCallCount, 1, 'Second network request must NEVER start when caller aborts during backoff');
  assert.ok(elapsed < 350, `Backoff should terminate early upon abort (elapsed: ${elapsed}ms)`);
});

test('fetchInvitationByCode falls back to REST tables on PGRST202 missing RPC error', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });

  globalThis.fetch = async (url, options = {}) => {
    const u = new URL(url);
    if (u.pathname === '/rest/v1/rpc/lookup_invitation') {
      return new Response(JSON.stringify({
        code: 'PGRST202',
        details: 'Searched for the function public.lookup_invitation with parameter p_invite_code...',
        hint: null,
        message: 'Could not find the function public.lookup_invitation(p_invite_code) in the schema cache'
      }), { status: 404 });
    }
    if (u.pathname === '/rest/v1/guests') {
      assert.ok(u.searchParams.get('invite_code').includes('INV-DEV-05'));
      return Response.json([{
        id: 'g-dev-1',
        wedding_id: 'w-dev-05',
        invite_code: 'INV-DEV-05',
        guest_name: 'Riya Sen',
        family_members: 2,
        category: 'Person',
        with_family: false
      }]);
    }
    if (u.pathname === '/rest/v1/weddings') {
      return Response.json([{
        id: 'w-dev-05',
        couple_name: 'Pari & Param',
        bride_name: 'Pari',
        groom_name: 'Param',
        event_date: '2027-02-20',
        template_style: 'template-05',
        theme_name: 'emerald',
        theme_color: '#0F4D3A'
      }]);
    }
    if (u.pathname === '/rest/v1/wedding_details') {
      return Response.json([{
        wedding_id: 'w-dev-05',
        ceremony_time: '19:30',
        venue: 'Royal Palace Banquet',
        address: 'Park Street, Kolkata',
        bride_parents: 'Mr. Kalam',
        groom_parents: 'Mr. Abdul'
      }]);
    }
    if (u.pathname === '/rest/v1/events') {
      return Response.json([{
        event_name: 'Mehndi',
        event_date: '2027-02-18',
        event_time: '17:00',
        note: 'Garden Lawn'
      }]);
    }
    if (u.pathname === '/rest/v1/rsvp_contacts') {
      return Response.json([{
        contact_name: 'Host',
        phone: '+919999999999',
        is_primary: true
      }]);
    }
    if (u.pathname === '/rest/v1/themes') {
      return Response.json([{
        theme_name: 'emerald',
        primary_color: '#0F4D3A',
        primary_dark_color: '#06281E',
        accent_color: '#C9A24A',
        paper_top_color: '#F7FBF4',
        paper_bottom_color: '#DFEAD6',
        text_color: '#12332A'
      }]);
    }
    throw new Error('Unexpected fetch URL: ' + url);
  };

  const result = await fetchInvitationByCode('INV-DEV-05', { skipCache: true });
  assert.equal(result.guest.name, 'Riya Sen');
  assert.equal(result.guest.persons, 2);
  assert.equal(result.wedding.template_id, 'template-05');
  assert.equal(result.wedding.bride_name, 'Pari');
  assert.equal(result.wedding.groom_name, 'Param');
  assert.equal(result.wedding.venue, 'Royal Palace Banquet');
  assert.equal(result.wedding.time, '7:30 PM');
  assert.equal(result.wedding.rsvp_number, '+919999999999');
  assert.equal(result.events[0].event_name, 'Mehndi');
  assert.equal(result.events[0].event_time, '5:00 PM');
  assert.equal(result.events[0].note, 'Garden Lawn');
});

test('fetchWeddingById and submitRsvp fall back to REST tables on PGRST202 missing RPC error', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });

  const rsvpCalls = [];
  globalThis.fetch = async (url, options = {}) => {
    const u = new URL(url);
    if (u.pathname === '/rest/v1/rpc/lookup_wedding' || u.pathname === '/rest/v1/rpc/submit_invitation_rsvp') {
      return new Response(JSON.stringify({
        code: 'PGRST202',
        message: 'Could not find the function in the schema cache'
      }), { status: 404 });
    }
    if (u.pathname === '/rest/v1/weddings') {
      return Response.json([{
        id: 'w-dev-05',
        couple_name: 'Pari & Param',
        event_date: '2027-02-20',
        template_style: 'template-05'
      }]);
    }
    if (u.pathname === '/rest/v1/wedding_details') return Response.json([{}]);
    if (u.pathname === '/rest/v1/events') return Response.json([]);
    if (u.pathname === '/rest/v1/rsvp_contacts') return Response.json([]);
    if (u.pathname === '/rest/v1/guests') {
      if ((options.method || 'GET') === 'PATCH') {
        return new Response('', { status: 204 });
      }
      return Response.json([{
        id: 'g-dev-1',
        wedding_id: 'w-dev-05',
        invite_code: 'INV-DEV-05',
        family_members: 3
      }]);
    }
    if (u.pathname === '/rest/v1/rsvps') {
      rsvpCalls.push({ method: options.method || 'GET', body: options.body ? JSON.parse(options.body) : null });
      if ((options.method || 'GET') === 'GET') {
        return Response.json([]);
      }
      return new Response('', { status: 201 });
    }
    throw new Error('Unexpected fetch URL: ' + url);
  };

  const weddingRes = await fetchWeddingById('w-dev-05');
  assert.equal(weddingRes.wedding.template_id, 'template-05');
  assert.equal(weddingRes.wedding.bride_name, 'Pari');

  const rsvpRes = await submitRsvp({
    inviteCode: 'INV-DEV-05',
    response: 'attending',
    attendees: 2,
    wishesMessage: 'Warm wishes!',
    capacity: 3
  });
  assert.equal(rsvpRes.success, true);
  assert.equal(rsvpCalls.length, 2);
  assert.equal(rsvpCalls[1].method, 'POST');
  assert.equal(rsvpCalls[1].body.attending_count, 2);
  assert.equal(rsvpCalls[1].body.wishes_message, 'Warm wishes!');
});

test('submitRsvp sends p_attending_events when provided and falls back cleanly to 4-arg RPC if schema not migrated yet', async t => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });

  const rpcBodies = [];
  globalThis.fetch = async (url, options) => {
    assert.equal(new URL(url).pathname, '/rest/v1/rpc/submit_invitation_rsvp');
    const body = JSON.parse(options.body);
    rpcBodies.push(body);
    if ('p_attending_events' in body && rpcBodies.length === 2) {
      return Response.json({ code: 'PGRST202', message: 'Could not find the function public.submit_invitation_rsvp' }, { status: 404 });
    }
    return Response.json({ success: true });
  };

  await submitRsvp({
    inviteCode: 'VIP-EV-01',
    response: 'attending',
    attendees: 2,
    wishesMessage: 'See you at Haldi',
    capacity: 3,
    attendingEvents: ['Haldi', 'Haldi', 'Mehdi']
  });

  assert.deepEqual(rpcBodies[0].p_attending_events, ['Haldi', 'Mehdi']);

  await submitRsvp({
    inviteCode: 'VIP-EV-02',
    response: 'attending',
    attendees: 1,
    wishesMessage: '',
    capacity: 2,
    attendingEvents: []
  });

  assert.equal(rpcBodies.length, 3);
  assert.deepEqual(rpcBodies[1].p_attending_events, []);
  assert.equal('p_attending_events' in rpcBodies[2], false);
});
