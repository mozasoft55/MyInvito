import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  normalizeOrderReference,
  classifyRpcFailure,
  computePollRetryDelayMs
} from '../onboarding-core.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

test('onboarding-core helpers: normalizeOrderReference, classifyRpcFailure, and backoff calculation', () => {
  assert.equal(normalizeOrderReference('  ord-1a1baf15 \n'), 'ORD-1A1BAF15');
  assert.equal(normalizeOrderReference(''), '');

  const p0002 = classifyRpcFailure({ status: 500, code: 'P0002', message: 'Order not found.', success: false });
  assert.equal(p0002.isError, true);
  assert.equal(p0002.isNotFound, true);
  assert.equal(p0002.isTerminal, true);

  const pgrst202 = classifyRpcFailure({
    status: 404,
    code: 'PGRST202',
    message: 'Could not find the function public.get_guest_tracking(p_order_reference) in the schema cache'
  });
  assert.equal(pgrst202.isError, true);
  assert.equal(pgrst202.isTerminal, true);
  assert.equal(pgrst202.isNotFound, true);

  const auth401 = classifyRpcFailure({ status: 401, message: 'Unauthorized' });
  assert.equal(auth401.isError, true);
  assert.equal(auth401.isAuthError, true);
  assert.equal(auth401.isTerminal, true);

  const transient503 = classifyRpcFailure({ status: 503, message: 'Service Unavailable' });
  assert.equal(transient503.isError, true);
  assert.equal(transient503.isTerminal, false);
  assert.equal(transient503.isNotFound, false);

  const okRes = classifyRpcFailure({ status: 200, success: true });
  assert.equal(okRes.isError, false);
  assert.equal(okRes.isTerminal, false);

  assert.equal(computePollRetryDelayMs(1, 4000, 30000), 4000);
  assert.equal(computePollRetryDelayMs(2, 4000, 30000), 8000);
  assert.equal(computePollRetryDelayMs(3, 4000, 30000), 16000);
  assert.equal(computePollRetryDelayMs(5, 4000, 30000), 30000);
});

test('onboard/app.js: disables automatic background polling and checks status only on manual refresh or resume', () => {
  const onboardCode = fs.readFileSync(path.join(rootDir, 'onboard/app.js'), 'utf8');

  assert.match(onboardCode, /const AUTO_POLLING_ENABLED\s*=\s*false/, 'Auto-polling must be explicitly disabled');
  assert.match(onboardCode, /function stopPaymentStatusPolling/, 'stopPaymentStatusPolling helper must exist');
  assert.match(onboardCode, /isCheckingPaymentStatus/, 'In-flight guard must prevent duplicate manual clicks');
  assert.match(onboardCode, /if \(errInfo\.isTerminal\)[\s\S]{0,120}applyOrderLookupErrorState\(errInfo,\s*normalizedRef\)/, 'Must render explicit order error state instead of silent Pending Verification');
  assert.match(onboardCode, /p_order_reference:\s*normalizedRef/, 'Must send normalized p_order_reference');
  assert.ok(!/statusPollingInterval\s*=\s*setInterval/.test(onboardCode), 'Must not run setInterval auto-refresh loop');
  assert.ok(!/statusPollingInterval\s*=\s*setTimeout/.test(onboardCode), 'Must not schedule background polling timers');
  assert.match(onboardCode, /refreshStatusBtn\.addEventListener\('click',\s*\(\)\s*=>\s*checkPaymentStatus\(\{\s*silent:\s*false\s*\}\)\)/, 'Customer Refresh Status button must trigger manual status check');
  assert.match(onboardCode, /if \(checkIsPaymentVerified\(latestPaymentStatus[\s\S]{0,450}location\.href = `\.\.\/dashboard\/\?order=/, 'Manual check redirects to dashboard once verified');
  assert.match(onboardCode, /\['paid', 'partially paid', 'verified', 'settled', 'confirmed'\]/, 'Must treat confirmed payment_status as verified');
});

test('dashboard/app.js: aligns request reference, guards empty order, loads tracking sequentially after dashboard load, and surfaces P0002 clearly', () => {
  const dashCode = fs.readFileSync(path.join(rootDir, 'dashboard/app.js'), 'utf8');

  assert.match(dashCode, /if \(!normalizedRef\)[\s\S]{0,160}showError\(/, 'Must not fire RPCs when orderReference is empty');
  assert.match(dashCode, /const data = await dashboardRequest\('load'\)/, 'Must load manage_customer_dashboard before tracking');
  assert.ok(
    !/Promise\.all\(\[dashboardRequest\('load'\),\s*loadTracking\(\)\]/.test(dashCode),
    'Must not invoke get_guest_tracking blindly in parallel with an unconfirmed dashboard load'
  );
  assert.match(dashCode, /getTrackingRpcDisabledKey/, 'Must avoid repeating known 404/PGRST202 get_guest_tracking failures');
  assert.match(dashCode, /for \(const g of cleanServerGuests\)/, 'Must populate open tracking counts from manage_customer_dashboard guests payload');
  assert.match(dashCode, /data && data\.guest_goal/, 'resolveGoal must hydrate guest_goal from manage_customer_dashboard load payload');
  assert.match(dashCode, /const serverGoal = resolveServerGoal\(data, tracking\);\s*if \(serverGoal > 0\)/, 'Server goal must take precedence over stale unsynced local goal');
  assert.ok(!dashCode.includes("startsWith('invite-open-')"), 'Dashboard must not fabricate Opened status from localStorage invite-open-* keys');
  assert.match(dashCode, /if \(err && err\.isNotFound\)/, 'Must distinguish P0002 / Order not found explicitly in dashboard UI');
  assert.match(dashCode, /p_order_reference:\s*normalizedRef/, 'Must normalize order reference on dashboard RPCs');

  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.ok(!indexHtml.includes('SUPABASE_CONFIG?.url'), 'index.html must not reference unimported SUPABASE_CONFIG directly');
  assert.match(indexHtml, /import \{[^}]*trackInviteOpen[^}]*\} from '\.\/api\.js'/, 'index.html must import trackInviteOpen from api.js');
  assert.match(indexHtml, /trackInviteOpen\(inviteCode\)/, 'index.html must invoke trackInviteOpen(inviteCode) via api.js');
});

test('SQL migration 20261203: defines get_guest_tracking and set_guest_goal safely with grants and schema reload', () => {
  const sql = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/20261203_fix_guest_tracking_and_dashboard_rpc.sql'),
    'utf8'
  );
  assert.match(sql, /create or replace function public\.get_guest_tracking\(/);
  assert.match(sql, /create or replace function public\.set_guest_goal\(/);
  assert.match(sql, /'found', false/);
  assert.match(sql, /grant execute on function public\.get_guest_tracking\(text, text\) to anon, authenticated, service_role;/);
  assert.match(sql, /notify pgrst, 'reload schema';/);
});
