import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Defect 1: Newly created orders have strictly isolated guests and RSVPs without cross-order leakage', () => {
  const onboardCode = fs.readFileSync('onboard/app.js', 'utf8');
  const dashCode = fs.readFileSync('dashboard/app.js', 'utf8');

  // Verify onboard isolates guest and rsvp keys upon order submission
  assert.ok(
    onboardCode.includes("localStorage.setItem('customer-dashboard-guests-' + currentOrderReference, JSON.stringify([]));"),
    'onboard/app.js must initialize customer-dashboard-guests- as empty array for new order'
  );
  assert.ok(
    onboardCode.includes("localStorage.setItem('customer-dashboard-rsvps-' + currentOrderReference, JSON.stringify([]));"),
    'onboard/app.js must initialize customer-dashboard-rsvps- as empty array for new order'
  );

  // Verify dashboard/app.js getStoredLocalRsvps isolates keys when a specific order reference is present
  assert.ok(
    dashCode.includes("const isSpecific = Boolean(ref && ref !== 'default');"),
    'dashboard/app.js must check if ref is a specific order reference'
  );

  // Verify cleanServerGuests filters out Sample Preview Guest
  assert.ok(
    dashCode.includes("g.guest_name === 'Sample Preview Guest'"),
    'dashboard/app.js cleanServerGuests must filter out Sample Preview Guest'
  );
});

test('Defect 2: Floating Bottom Navigation Bar dates click smoothly scrolls to Wedding Programme / Events section (#p4)', () => {
  const t03Code = fs.readFileSync('templates/template-03.js', 'utf8');
  const indexHtml = fs.readFileSync('index.html', 'utf8');

  // Verify data-nav="dates" and data-nav="date" target Wedding Programme #p4
  assert.ok(
    t03Code.includes("target === 'dates' || target === 'date' || target === 'events' || target === 'programme'"),
    'template-03.js must handle dates and date clicking to point to events/programme'
  );
  assert.ok(
    t03Code.includes("const pProg = root.querySelector('#p4') || root.querySelector('#p3');"),
    'template-03.js must select #p4 (Wedding Programme) for dates target'
  );
  assert.ok(
    t03Code.includes("scrollToTarget(pProg)"),
    'template-03.js must smoothly scroll to Wedding Programme target'
  );

  // Verify index.html floating dock scrollToDates includes #p4 and scrolls #scroller
  assert.ok(
    indexHtml.includes("'#p4'"),
    'index.html scrollToDates must include #p4 for Template-03 Wedding Programme'
  );
  assert.ok(
    indexHtml.includes("scroller.scrollTo({ top: el.offsetTop, behavior: 'smooth' });"),
    'index.html scrollToDates must scroll internal #scroller'
  );

  // Verify duplicate floating nav bar is removed from Template-03 to prevent stacking behind main dock
  assert.ok(
    !t03Code.includes('<nav class="bottom-nav-bar" id="t03-bottom-nav"'),
    'template-03.js must NOT output duplicate bottom-nav-bar HTML markup'
  );
  assert.ok(
    /\.bottom-nav-bar\s*\{\s*display:\s*none\s*!important;\s*\}/.test(t03Code),
    'template-03.js must suppress .bottom-nav-bar with display: none !important'
  );
});

test('Template-03 Page 2: Bride and Groom photos and typography are enlarged and mobile-optimized', () => {
  const t03Code = fs.readFileSync('templates/template-03.js', 'utf8');

  // Verify mobile photo size is 96px (enlarged from 58px)
  assert.ok(
    t03Code.includes('width: 96px !important;'),
    'template-03.js mobile .ph width must be 96px'
  );
  assert.ok(
    t03Code.includes('height: 96px !important;'),
    'template-03.js mobile .ph height must be 96px'
  );

  // Verify mobile couple name size is 32px (enlarged from 20px)
  assert.ok(
    t03Code.includes('font-size: 32px !important;'),
    'template-03.js mobile .nm font-size must be 32px'
  );

  // Verify card has bottom clearance above main floating dock
  assert.ok(
    t03Code.includes('bottom: max(78px, env(safe-area-inset-bottom, 78px)) !important;'),
    'template-03.js card must have clearance above floating dock'
  );
});

test('Defect 3: Simplified 4-Card Dashboard Overview, Footer Area, and Payment Receipt & Order Summary Modal', () => {
  const dashHtml = fs.readFileSync('dashboard/index.html', 'utf8');
  const dashCss = fs.readFileSync('dashboard/style.css', 'utf8');
  const dashApp = fs.readFileSync('dashboard/app.js', 'utf8');

  // 1. Verify exactly 4 clean cards exist in HTML
  assert.ok(dashHtml.includes('class="overview-grid"'), 'dashboard/index.html must have overview-grid container');
  assert.ok(dashHtml.includes('id="card-order-reference"'), 'Card 1: ORDER REFERENCE card must exist');
  assert.ok(dashHtml.includes('id="card-booking-date"'), 'Card 2: BOOKING DATE card must exist');
  assert.ok(dashHtml.includes('id="card-order-status"'), 'Card 3: ORDER STATUS card must exist');
  assert.ok(dashHtml.includes('id="card-card-expiry"'), 'Card 4: VALID UNTIL card must exist');

  // Verify copy button for Order Reference exists
  assert.ok(dashHtml.includes('id="copy-order-ref-btn"'), 'Copy order reference button must exist');

  // 2. Verify footer area below divider
  assert.ok(dashHtml.includes('class="overview-footer-bar"'), 'Footer action bar must exist');
  assert.ok(dashHtml.includes('id="overview-amount-paid-line"'), 'Amount paid display line must exist');
  assert.ok(dashHtml.includes('id="open-invoice-modal"'), 'View Invoice & Price Breakdown button must exist');

  // 3. Verify Payment Receipt & Order Summary modal overlay
  assert.ok(dashHtml.includes('id="invoice-modal"'), 'invoice-modal dialog must exist');
  assert.ok(dashHtml.includes('Payment Receipt &amp; Order Summary'), 'Modal title must be Payment Receipt & Order Summary');
  assert.ok(dashHtml.includes('class="invoice-col-left"'), 'Left column (Order Info) must exist');
  assert.ok(dashHtml.includes('class="invoice-col-right"'), 'Right column (Cost Breakdown) must exist');
  assert.ok(dashHtml.includes('id="modal-order-ref"'), 'Modal Order Reference must exist');
  assert.ok(dashHtml.includes('id="modal-template"'), 'Modal Template must exist');
  assert.ok(dashHtml.includes('id="modal-soundtrack"'), 'Modal Soundtrack must exist');
  assert.ok(dashHtml.includes('id="modal-booking-date"'), 'Modal Booking Date must exist');
  assert.ok(dashHtml.includes('id="modal-list-price"'), 'Modal Standard Package List Price must exist');
  assert.ok(dashHtml.includes('id="modal-discount"'), 'Modal Discount must exist');
  assert.ok(dashHtml.includes('id="modal-total-payable"'), 'Modal Total Payable must exist');
  assert.ok(dashHtml.includes('id="modal-advance-paid"'), 'Modal Advance Paid must exist');
  assert.ok(dashHtml.includes('id="modal-final-payment"'), 'Modal Final Payment must exist');
  assert.ok(dashHtml.includes('id="modal-balance"'), 'Modal Balance Outstanding must exist');
  assert.ok(dashHtml.includes('id="print-receipt-btn"'), 'Print Receipt button must exist');
  assert.ok(dashHtml.includes('id="download-invoice-btn"'), 'Download PDF Invoice button must exist');

  // 4. Verify CSS styling
  assert.ok(dashCss.includes('.overview-grid'), 'dashboard/style.css must style overview-grid');
  assert.ok(dashCss.includes('.overview-card'), 'dashboard/style.css must style overview-card');
  assert.ok(dashCss.includes('.invoice-modal'), 'dashboard/style.css must style invoice-modal');
  assert.ok(dashCss.includes('.badge-confirmed'), 'dashboard/style.css must style badge-confirmed');

  // 5. Verify App JS logic
  assert.ok(dashApp.includes("copyBtn.addEventListener('click'"), 'dashboard/app.js must bind copy-order-ref-btn');
  assert.ok(dashApp.includes("openDialog(invModal)"), 'dashboard/app.js must open invoice modal');
  assert.ok(dashApp.includes("closeDialog(invModal)"), 'dashboard/app.js must close invoice modal');
  assert.ok(dashApp.includes("modal-total-payable"), 'dashboard/app.js must populate modal-total-payable');
});

test('Template-05 Redesign: Pari & Param Royal Emerald & Gold Theme, Wax Seal Centering, Jhumar Animation, Programme Redesign & Floating Dock', async () => {
  const t05Code = fs.readFileSync('templates/template-05.js', 'utf8');
  const t05Stats = fs.statSync('templates/template-05.js');

  // 1. File size must be strictly under 200 KB (currently ~46 KB)
  assert.ok(
    t05Stats.size < 200 * 1024,
    `template-05.js file size must be under 200 KB, but was ${t05Stats.size} bytes`
  );

  // 2. Wax seal monogram text centered and small in size
  assert.ok(
    t05Code.includes('.t05-seal-monogram'),
    'template-05.js must include .t05-seal-monogram for centered small text'
  );
  assert.ok(
    t05Code.includes('clamp(13px, 4.8cqw, 20px)'),
    'template-05.js wax seal monogram must use clamp for small, elegant font sizing'
  );

  // 3. Jhumar animation: movement and lighting
  assert.ok(
    t05Code.includes('jhumarSwayL') && t05Code.includes('jhumarSwayR'),
    'template-05.js must include jhumar pendulum sway movement keyframes'
  );
  assert.ok(
    t05Code.includes('.t05-jhumar-light') && t05Code.includes('jhumarFlicker'),
    'template-05.js must include jhumar pulsating/flickering warm lighting aura'
  );

  // 4. Wedding Programme redesign: large cards with event images, timing, venue, comments
  assert.ok(
    t05Code.includes('.t05-event-card'),
    'template-05.js must define .t05-event-card layout'
  );
  assert.ok(
    t05Code.includes('.t05-event-photo-wrap') && t05Code.includes('.t05-event-img'),
    'template-05.js must display event photo artwork'
  );
  assert.ok(
    t05Code.includes('.t05-event-comment'),
    'template-05.js must render event comment/note'
  );

  // 5. Floating button navigation dock
  assert.ok(
    t05Code.includes('class="t05-dock'),
    'template-05.js must include floating navigation dock'
  );
  assert.ok(
    t05Code.includes('data-nav="dates"') && t05Code.includes('data-nav="events"') && t05Code.includes('data-nav="venue"'),
    'template-05.js floating dock must navigate to dates, events, and venue'
  );

  // 6. 100% Mobile Optimized
  assert.ok(
    t05Code.includes('@media (max-width: 480px)'),
    'template-05.js must include mobile media query optimizations'
  );
  assert.ok(
    t05Code.includes('container-type: size'),
    'template-05.js must use responsive container queries'
  );

  // 7. Verify dynamic rendering with test data
  const module = await import('../templates/template-05.js');
  const html = module.default({
    guest: { name: 'Pooja Roy', persons: 2, with_family: false },
    wedding: {
      bride_name: 'Pari',
      groom_name: 'Param',
      bride_parents: 'Mrs. & Mr. Kalam',
      groom_parents: 'Mrs. & Mr. Abdul',
      bride_address: 'Kolkata, West Bengal',
      groom_address: 'Howrah, West Bengal',
      event_date: '2027-02-20T19:00:00',
      venue_name: 'Royal Palace Banquet',
      venue_address: 'Park Street, Kolkata'
    },
    events: [
      { name: 'Mehndi', date: '2027-02-18', time: '5:00 PM', venue: 'Lawn', note: 'Dinner served after auspicious vows' }
    ]
  });

  assert.ok(html.includes('Pari'), 'Must render bride name');
  assert.ok(html.includes('Param'), 'Must render groom name');
  assert.ok(html.includes('PP') || html.includes('P &amp; P'), 'Must render seal initials');
  assert.ok(html.includes('Dinner served after auspicious vows'), 'Must render event comment');
  assert.ok(html.includes('t05-jhumar-lantern'), 'Must render animated jhumar lanterns');
  assert.ok(html.includes('t05-dock'), 'Must render floating button navigation dock');

  // 8. Verify Mobile & Desktop visual parity + guaranteed bride, groom, hall photo rendering
  assert.ok(
    t05Code.includes('height: 49.8cqh;') && t05Code.includes('height: 50.2cqh;') && t05Code.includes('height: 100cqh;'),
    'template-05.js cover flaps must use container height units so mobile and desktop align without a gap'
  );
  assert.ok(
    html.includes('class="t05-photo-img"') && html.includes('./assets/template-06-bride.webp') && html.includes('./assets/template-06-groom.webp'),
    'template-05.js must render fallback bride and groom portrait images when custom photos are empty'
  );
  assert.ok(
    html.includes('class="t05-banquet-img"') && html.includes('./assets/template-06-shubho-bibaho.webp'),
    'template-05.js must render fallback banquet hall image when custom venue photo is empty'
  );

  const customHtml = module.default({
    guest: { name: 'Rahim', persons: 1 },
    wedding: {
      bride_name: 'Jamela',
      groom_name: 'Jalim',
      image1: 'https://cdn.example.com/custom-groom.webp',
      image2: 'https://cdn.example.com/custom-bride.webp',
      image4: 'https://cdn.example.com/custom-hall.webp'
    },
    events: []
  });
  assert.ok(customHtml.includes('https://cdn.example.com/custom-bride.webp'), 'Must bind image2 alias to bride portrait');
  assert.ok(customHtml.includes('https://cdn.example.com/custom-groom.webp'), 'Must bind image1 alias to groom portrait');
  assert.ok(customHtml.includes('https://cdn.example.com/custom-hall.webp'), 'Must bind image4 alias to banquet hall photo');
});

