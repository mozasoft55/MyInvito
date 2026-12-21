import test from 'node:test';
import assert from 'node:assert/strict';

const wedding = {
  bride_name: '<script>alert(1)</script>',
  groom_name: 'Imran',
  date: '2027-02-14',
  time: '7:30 PM',
  venue: 'Grand Ballroom',
  address: 'Dhaka',
  map_url: 'https://example.com/venue',
  rsvp_contacts: '01700000000',
  message: 'A joyful celebration',
  invocation: 'With blessings',
  footer_text: 'The families'
};
const guest = { name: 'Nadia Rahman', persons: 2, with_family: false };
const events = [{ event_name: 'Nikah', event_date: '2027-02-14', event_time: '4:00 PM' }];

for (let number = 1; number <= 11; number++) {
  const templateId = `template-${String(number).padStart(2, '0')}`;
  test(`${templateId} renders the invitation contract and escapes wedding data`, async () => {
    const module = await import(`../templates/${templateId}.js`);
    const html = module.default({ guest, wedding, events });
    assert.equal(typeof html, 'string');
    assert.ok(html.length > 200);
    assert.match(html, /Nadia Rahman/);
    assert.match(html, /Imran/);
    assert.match(html, /Nikah/);
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  });
}

test('template-01 matches the cinematic Monsoon Majesty invitation design with live wedding details', async () => {
  const module = await import('../templates/template-01.js');
  const html = module.default({
    guest: { name: 'Anika Family', persons: 4, with_family: true },
    wedding: {
      bride_name: 'Anika Sharma',
      groom_name: 'Rohan Mukherjee',
      bride_parents: 'Mr. & Mrs. Sharma',
      groom_parents: 'Mr. & Mrs. Mukherjee',
      date: '2027-02-14',
      time: '7:30 PM',
      venue: 'Grand Ballroom',
      address: 'Dhaka',
      map_url: 'https://example.com/venue',
      rsvp_number: '+8801700000000',
      footer_text: 'The Sharma & Mukherjee Families'
    },
    events: [{ event_name: 'Shubho Bibaho', event_date: '2027-02-14', event_time: '7:30 PM' }]
  });

  assert.match(html, /class="t8/);
  assert.match(html, /Anika Sharma/);
  assert.match(html, /Rohan Mukherjee/);
  assert.match(html, /14 February 2027|14 · 02 · 2027/);
  assert.match(html, /Grand Ballroom/);
  assert.match(html, /Anika Family/);
  assert.match(html, /Shubho Bibaho/);
  assert.match(html, /The Sharma &amp; Mukherjee Families/);
  assert.match(html, /data-u="d"/);
  assert.match(html, /data-u="h"/);
  assert.match(html, /data-u="m"/);
  assert.match(html, /data-u="s"/);
  assert.match(html, /data-open/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
});

test('template-01 leaves unavailable guest actions disabled when wedding details are missing', async () => {
  const module = await import('../templates/template-01.js');
  const html = module.default({
    guest: { name: 'Nadia Rahman', persons: 2, with_family: false },
    wedding: { bride_name: 'Anika', groom_name: 'Rohan' },
    events: []
  });

  assert.match(html, /(?:Date to be announced|To be announced)/);
  assert.doesNotMatch(html, /calendar\.google\.com\/calendar\/render\?[^"]*action=TEMPLATE/);
});

test('template-01 uses the wedding date for the countdown when present', async () => {
  const module = await import('../templates/template-01.js');
  const html = module.default({
    guest: { name: 'Nadia Rahman', persons: 2, with_family: false },
    wedding: { bride_name: 'Anika', groom_name: 'Rohan', date: '2027-02-14', time: '7:30 PM' },
    events: [{ event_name: 'Wedding Ceremony', event_date: '2027-02-14', event_time: '7:30 PM' }]
  });

  assert.match(html, /data-when="\d+"/);
  assert.doesNotMatch(html, /Date to be announced/);
});

test('template-01 omits the countdown timestamp for an invalid wedding date', async () => {
  const module = await import('../templates/template-01.js');
  const html = module.default({
    guest: { name: 'Nadia Rahman', persons: 2, with_family: false },
    wedding: { bride_name: 'Anika', groom_name: 'Rohan', date: '2027-02-30' },
    events: []
  });

  assert.match(html, /data-when=""/);
  assert.match(html, /(?:Date to be announced|To be announced)/);
});

test('template-03 presents the Rajmahal Jharokha royal wedding invitation and guest actions', async () => {
  const module = await import('../templates/template-03.js');
  const html = module.default({
    guest: { name: 'Nadia Rahman', persons: 4, with_family: true },
    wedding: {
      bride_name: 'Madhurima',
      groom_name: 'Imran',
      date: '2027-02-14',
      time: '7:30 PM',
      venue: 'Grand Ballroom',
      address: 'Dhaka',
      map_url: 'https://example.com/venue',
      rsvp_number: '+8801700000000',
      rsvp_contacts: '01700000000',
      invocation: 'With the blessings of our families',
      footer_text: 'The Mukherjee & Rahman Families'
    },
    events: [{ event_name: 'Shubho Bibaho', event_date: '2027-02-14', event_time: '7:30 PM' }]
  });

  assert.match(html, /class="t9/);
  assert.match(html, /Madhurima/);
  assert.match(html, /Imran/);
  assert.match(html, /Grand Ballroom/);
  assert.match(html, /Nadia Rahman/);
  assert.match(html, /Shubho Bibaho/);
  assert.match(html, /data-u="d"/);
  assert.match(html, /data-u="h"/);
  assert.match(html, /data-u="m"/);
  assert.match(html, /data-u="s"/);
  assert.match(html, /data-open/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
});

test('template-03 countdown timestamp is omitted for an unknown wedding date', async () => {
  const module = await import('../templates/template-03.js');
  const html = module.default({
    guest: { name: 'Nadia Rahman', persons: 2, with_family: false },
    wedding: { bride_name: 'Madhurima', groom_name: 'Imran' },
    events: []
  });

  assert.match(html, /data-when=""/);
  assert.match(html, /(?:Date to be announced|To be announced)/);
});

test('template-03 renders unclipped Great Vibes cover text and dynamic wax seal initials', async () => {
  const fs = await import('node:fs');
  const module = await import('../templates/template-03.js');
  const html = module.default({
    guest: { name: 'Respected Guest' },
    wedding: { bride_name: 'Tarana', groom_name: 'Akbar' },
    events: []
  });

  assert.match(html, /class="t03-wax-disc"[^>]*><span>T &amp; A<\/span>/);
  const gfHtml = module.default({
    guest: { name: 'Respected Guest' },
    wedding: { bride_name: 'Tarana', groom_name: 'Akbar', name_order: 'groom_first' },
    events: []
  });
  assert.match(gfHtml, /class="t03-wax-disc"[^>]*><span>A &amp; T<\/span>/);

  const src = fs.readFileSync('templates/template-03.js', 'utf8');
  assert.match(src, /font:\s*400\s+13cqw\/1\.35\s+'Great Vibes'/);
  assert.match(src, /background-size:\s*220%\s+100%/);
  assert.match(src, /Math\.round\(u\.fs\)\s*\+\s*'px'/);
});

test('all 15 templates include RSVP icon trigger and index.html implements heartbeat, soft reminder, slide sheet & thank-you state', async () => {
  const fs = await import('node:fs');
  for (let i = 1; i <= 15; i++) {
    const id = `template-${String(i).padStart(2, '0')}`;
    const mod = await import(`../templates/${id}.js`);
    const html = mod.default({
      guest: { name: 'Respected Guest' },
      wedding: { bride_name: 'Tarana', groom_name: 'Akbar', date: '2027-01-15' },
      events: []
    });
    assert.ok(html.includes('id="open-rsvp-modal-btn"'), `${id} must include #open-rsvp-modal-btn`);
    assert.ok(html.includes('royal-rsvp-icon'), `${id} must include .royal-rsvp-icon for icon-only heartbeat`);
  }

  const compactIds = ['template-01', 'template-03', 'template-04', 'template-05', 'template-11', 'template-12', 'template-13', 'template-14', 'template-15'];
  for (const id of compactIds) {
    const mod = await import(`../templates/${id}.js`);
    const html = mod.default({
      guest: { name: 'Respected Guest' },
      wedding: { bride_name: 'Tarana', groom_name: 'Akbar', date: '2027-01-15', map_url: 'https://maps.google.com/?q=Taj' },
      events: []
    });
    assert.ok(html.includes('royal-standalone-rsvp-row'), `${id} must render standalone RSVP row outside venue/card buttons`);
    assert.ok(html.includes('royal-venue-rsvp-btn'), `${id} must use compact .royal-venue-rsvp-btn pill`);
    assert.ok(html.includes('<svg viewBox="0 0 24 24"'), `${id} must render gold SVG heart icon inside compact pill`);
    if (/template-1[1-5]/.test(id)) {
      assert.ok(!html.includes('royal-rsvp-hint'), `${id} must not render oversized multi-line hint`);
      assert.ok(!html.includes('royal-rsvp-arrow'), `${id} must not render oversized arrow`);
    }
    if (id === 'template-03') {
      const destCloseIdx = html.indexOf('<!-- Family Signature -->');
      const rsvpIdx = html.indexOf('royal-standalone-rsvp-row');
      const gridIdx = html.indexOf('class="venue-showcase-grid"');
      assert.ok(gridIdx !== -1 && rsvpIdx > gridIdx && rsvpIdx < destCloseIdx, 'template-03 RSVP pill must sit cleanly after .venue-showcase-grid and before .venue-signature');
      const cardSlice = html.slice(html.indexOf('class="dest-buttons"'), html.indexOf('<!-- Family Signature -->'));
      assert.ok(!cardSlice.includes('open-rsvp-modal-btn') || cardSlice.indexOf('</div>\n            </div>') < cardSlice.indexOf('open-rsvp-modal-btn'), 'template-03 RSVP must be outside .dest-buttons and .venue-dest-card');
    }
    if (id === 'template-15') {
      const venueCardStart = html.indexOf('id="t15-venue"');
      const rsvpRowIdx = html.indexOf('royal-standalone-rsvp-row');
      assert.ok(venueCardStart !== -1 && rsvpRowIdx > html.indexOf('id="t15-venue"') + 100 && !html.slice(venueCardStart, rsvpRowIdx).includes('open-rsvp-modal-btn'), 'template-15 RSVP pill must sit below #t15-venue outside the venue box');
    }
  }

  const indexHtml = fs.readFileSync('index.html', 'utf8');
  assert.ok(indexHtml.includes('@keyframes royalRsvpHeartbeat'), 'Heartbeat keyframes must exist');
  assert.ok(indexHtml.includes('#royalDockRsvp::after'), 'Bottom nav RSVP golden glow line must exist');
  assert.ok(indexHtml.includes('id="royalRsvpReminder"') && indexHtml.includes('Your Presence Matters!'), 'Scroll-gated soft reminder must exist');
  assert.ok(indexHtml.includes('id="royalRsvpThanks"') && indexHtml.includes('@keyframes royalThanksPop'), 'Thank-you pop state must exist');
  assert.ok(indexHtml.includes("document.body.classList.add('rsvp-open'") && indexHtml.includes("document.body.classList.add('rsvp-done')"), 'RSVP open/done body states must pause/stop heartbeat');
});

test('template-04 removes unwanted branding and retains working invitation navigation controls', async () => {
  const module = await import('../templates/template-04.js');
  const html = module.default({
    guest,
    wedding: { ...wedding, bride_name: 'Anika', groom_name: 'Rohan' },
    events
  });

  assert.match(html, /data-restart>Start Again ↻/);
  assert.match(html, /class="bf"/);
  assert.match(html, /id="intro"/);
  assert.doesNotMatch(html, /ROYAL WEDDING|A FAMILY WEDDING INVITATION|MADE WITH LOVE/);
});

test('template-04 renders the royal Butterfly invitation with dynamic data and authentic motifs', async () => {
  const module = await import('../templates/template-04.js');
  const html = module.default({
    guest: { name: 'Ayesha Rahman', persons: 3, with_family: true },
    wedding: {
      bride_name: 'Tarana',
      groom_name: 'Akbar',
      bride_full: 'Dr. Tarana Khatoon',
      groom_full: 'Md Akbar Ansari',
      bride_parents: 'Mrs. & Mr. Md Kalim Khan',
      groom_parents: 'Mrs. & Mr. Md Moin Ansari',
      date: '2026-10-27',
      time: '9:30 PM',
      venue: 'Shuubh Arambh Banquet',
      address: 'Howrah, West Bengal',
      map_url: 'https://maps.app.goo.gl/example',
      ceremony_title: 'Marriage Ceremony & Walima',
      invocation: 'In the name of Allah the most beneficent & merciful',
      footer_text: 'Md Kalim Khan & Family'
    },
    events: [
      { event_name: 'Nikah Mubarak', event_date: '2026-10-27', event_time: '21:30', note: 'Auspicious union' }
    ]
  });

  // Check Butterfly aesthetic and dynamic data markers
  assert.match(html, /WELCOME/);
  assert.match(html, /A CELEBRATION OF LOVE/);
  assert.match(html, /CORDIALLY INVITED/);
  assert.match(html, /Ayesha Rahman &amp; Family/);
  assert.match(html, /Akbar/);
  assert.match(html, /Tarana/);
  assert.match(html, /Mrs\. &amp; Mr\. Md Kalim Khan/);
  assert.match(html, /Mrs\. &amp; Mr\. Md Moin Ansari/);
  assert.match(html, /Nikah Mubarak/);
  assert.match(html, /WEDDING PROGRAMME/);
  assert.match(html, /id="t04-calendar"/);
  assert.match(html, /id="t04-maps"/);
  assert.match(html, /id="t04-scroll-reveal"/);
  assert.match(html, /id="t04-tassel-handle"/);
  assert.match(html, /data-restart>Start Again ↻/);
});

test('template-04 gracefully handles missing dates and venue links', async () => {
  const module = await import('../templates/template-04.js');
  const html = module.default({
    guest: { name: 'Zahid Khan', persons: 1, with_family: false },
    wedding: { bride_name: 'Zoya', groom_name: 'Faizan' },
    events: []
  });

  assert.match(html, /Date To Follow/);
  assert.match(html, /Venue To Follow/);
  assert.match(html, /Zahid Khan/);
  assert.doesNotMatch(html, /&amp; Family/);
});

test('template-05 renders five invitation screens with working navigation controls', async () => {
  const module = await import('../templates/template-05.js');
  const html = module.default({ guest, wedding, events });

  assert.equal((html.match(/class="t05-screen[^"]*" data-screen=/g) || []).length, 5);
  assert.match(html, /data-next>Begin Invitation/);
  assert.match(html, /data-prev/);
  assert.match(html, /data-step="4"/);
  assert.match(html, /data-restart/);
  assert.doesNotMatch(html, /(?:^|\n)\.h\s*\{[\s\S]*?position:\s*absolute/, 'template-05 cover .h rule must be scoped to #cv so it does not overlap .cal .h');
  assert.match(html, /#cv \.h\s*\{/, 'template-05 cover halves must be scoped under #cv .h');
  assert.match(html, /\.cal \.h\s*\{[\s\S]*?position:\s*static/, 'template-05 calendar month header must stay static inside CSS grid row 1');
});

test('all 15 confirmed templates render the adaptive Frosted Glass & Gold Foil Prime eCard footer with WhatsApp catalog link', async () => {
  const expectedHref = 'https://wa.me/919477929927?text=Hi%20Prime%20eCard%2C%20mujhe%20digital%20invitation%20card%20banwana%20hai.%20Please%20catalog%20share%20karein.';
  for (let i = 1; i <= 15; i++) {
    const id = String(i).padStart(2, '0');
    const mod = await import(`../templates/template-${id}.js`);
    const html = mod.default({ guest, wedding, events });

    assert.ok(html.includes('class="prime-ecard-footer'), `template-${id} must render .prime-ecard-footer`);
    assert.ok(html.includes('class="prime-glass-gold-badge"'), `template-${id} must render .prime-glass-gold-badge`);
    assert.ok(html.includes('backdrop-filter:blur(10px)'), `template-${id} must include frosted glass backdrop-filter CSS`);
    assert.ok(html.includes('max-width:100%') && !html.includes('.prime-glass-gold-badge{display:inline-flex;align-items:center;justify-content:center;gap:6px;max-width:100%;padding:8px 15px;border-radius:999px;background:linear-gradient(135deg,rgba(255,255,255,0.22)'), `template-${id} footer badge must allow clean wrapping inside narrow containers`);
    assert.ok(html.includes(`href="${expectedHref}"`), `template-${id} must include exact WhatsApp catalog link`);
    assert.ok(html.includes('target="_blank" rel="noopener noreferrer"'), `template-${id} footer link must open safely in new tab`);
    assert.ok(html.includes('Design by <strong class="prime-gold-foil-text">Prime eCard</strong>'), `template-${id} must display Design by Prime eCard`);
    assert.ok(html.includes('Create Your Own') && html.includes('WhatsApp: <u>9477929927</u> ↗'), `template-${id} must display 2-line Create Your Own + WhatsApp: 9477929927`);
  }
});

test('template-08 implements curtain-reveal frosted glass welcome, dual couple portraits, dynamic onboarding events, and <= 250KB total budget', async () => {
  const fs = await import('node:fs');
  const mod = await import('../templates/template-08.js');
  const html = mod.default({
    guest: { name: 'Aarav Sharma', persons: 2, with_family: false },
    wedding: {
      bride_name: 'Riya',
      groom_name: 'Kabir',
      bride_parents: 'Mr. & Mrs. Verma',
      groom_parents: 'Mr. & Mrs. Kapoor',
      bride_address: 'Ballygunge, Kolkata',
      groom_address: 'Gomti Nagar, Lucknow',
      bride_photo: 'https://example.com/riya.webp',
      groom_photo: 'https://example.com/kabir.webp',
      venue_photo: 'https://example.com/palace.webp',
      venue: 'Swarna Mandap Banquet',
      address: 'Park Street, Kolkata',
      date: '2027-02-14',
      time: '7:30 PM'
    },
    events: [
      { event_name: 'Haldi', event_date: '2027-02-12', event_time: '10:00 AM', note: 'Yellow dress code' },
      { event_name: 'Nikah', event_date: '2027-02-14', event_time: '8:00 PM', note: 'Dinner follows' }
    ]
  });

  // 1. Standalone Template-08 3D palace door intro (independent t8-cover.webp, zero reliance on template-13 assets)
  assert.match(html, /class="t8-gate"/);
  assert.match(html, /t8-cover\.webp/);
  assert.ok(!html.includes('template-13-cover.webp'), 'template-08 must not depend on template-13 assets');
  assert.match(html, /A CELEBRATION OF LOVE[\s\S]*Kabir[\s\S]*&amp; Riya/);
  assert.match(html, /CORDIALLY INVITED[\s\S]*Aarav Sharma/);
  assert.match(html, /2 Persons · Personal Invite/);
  assert.match(html, /id="t8-spark"/);

  // 2. Dual Couple Portraits + Parents + Full Addresses integrated directly under Ram-Sita (#t8-bless)
  assert.ok(!html.includes('id="t8-couple"'), 'template-08 must integrate couple grid directly inside #t8-bless, not as a separate section');
  const blessIdx = html.indexOf('id="t8-bless"');
  const coupleGridIdx = html.indexOf('class="t8-couple-grid"');
  const ringIdx = html.indexOf('id="t8-ring"');
  assert.ok(blessIdx !== -1 && coupleGridIdx > blessIdx && coupleGridIdx < ringIdx, 'Couple grid must sit inside #t8-bless directly beneath Ram-Sita and before #t8-ring');
  assert.ok(!/190svh/.test(html), 'Ring section must not add a 190svh blank scroll void');
  assert.match(html, /class="t8-couple-grid"/);
  assert.match(html, /https:\/\/example\.com\/riya\.webp/);
  assert.match(html, /https:\/\/example\.com\/kabir\.webp/);
  assert.match(html, /Ballygunge, Kolkata/);
  assert.match(html, /Gomti Nagar, Lucknow/);

  // 3. Dynamic Onboarding Events mapped to matching artwork
  assert.match(html, /\.\/assets\/haldi\.webp/);
  assert.match(html, /\.\/assets\/nikah\.webp/);
  assert.match(html, /Yellow dress code/);
  assert.match(html, /Dinner follows/);

  // 4. Template-08 bespoke assets + module size check & full independence from template-13 assets
  const t8CoverBytes = fs.statSync('assets/t8-cover.webp').size;
  const t8Assets = [
    't8-mandala.webp', 't8-bless.webp',
    't8-bh.webp', 't8-gh.webp', 't8-tip.webp',
    't8-petal-0.webp', 't8-petal-1.webp', 't8-petal-2.webp', 't8-petal-3.webp'
  ];
  const assetBytes = t8Assets.reduce((sum, name) => sum + fs.statSync(`assets/${name}`).size, 0);
  const jsBytes = fs.statSync('templates/template-08.js').size;
  assert.ok(t8CoverBytes > 0, 'assets/t8-cover.webp must exist independently');
  assert.ok(assetBytes + jsBytes < 250 * 1024, `template-08 below-fold bespoke assets + module (${((assetBytes + jsBytes) / 1024).toFixed(1)} KB) must be under 250 KB`);
});

test('All templates wait for Screen-0 cover decode before dismissing loader and reveal intro immediately', async () => {
  const fs = await import('node:fs');
  const indexHtml = fs.readFileSync('index.html', 'utf8');
  assert.match(indexHtml, /await waitForCoverAssetReady\(templateId, weddingPayload\.wedding, mount\)/);
  assert.match(indexHtml, /COVER_ASSET_MAP\s*=\s*\{[\s\S]*'template-08':[\s\S]*'template-15':/);
  assert.match(indexHtml, /'template-08':\s*'\.\/assets\/t8-cover\.webp'/);

  for (const id of ['12', '13', '14']) {
    const src = fs.readFileSync(`templates/template-${id}.js`, 'utf8');
    assert.ok(!/setTimeout\(\(\)\s*=>\s*\{\s*intro\.classList\.add\('ready'\)/.test(src), `template-${id} must not delay .ready behind 100ms timeout`);
    assert.match(src, /intro\.classList\.add\('ready'\)/, `template-${id} must mark intro ready immediately on mount`);
  }
});
