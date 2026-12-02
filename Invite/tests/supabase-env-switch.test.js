import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPABASE_CONFIG,
  PROD_SUPABASE_CONFIG,
  DEV_SUPABASE_CONFIG,
  isLiveProductionHost,
  resolveSupabaseConfig
} from '../supabase-config.js';
import { ONBOARDING_CONFIG } from '../onboarding-config.js';

test('isLiveProductionHost accurately recognizes Live Production hostnames', () => {
  assert.equal(isLiveProductionHost('primeecard.com'), true);
  assert.equal(isLiveProductionHost('www.primeecard.com'), true);
  assert.equal(isLiveProductionHost('myinvito.com'), true);
  assert.equal(isLiveProductionHost('www.myinvito.com'), true);
  assert.equal(isLiveProductionHost('eweddinghubs.com'), true);
  assert.equal(isLiveProductionHost('www.eweddinghubs.com'), true);
});

test('isLiveProductionHost rejects localhost, IPs, and local domains', () => {
  assert.equal(isLiveProductionHost('localhost'), false);
  assert.equal(isLiveProductionHost('127.0.0.1'), false);
  assert.equal(isLiveProductionHost('0.0.0.0'), false);
  assert.equal(isLiveProductionHost('::1'), false);
  assert.equal(isLiveProductionHost('wedding.local'), false);
  assert.equal(isLiveProductionHost('test.localhost'), false);
});

test('isLiveProductionHost rejects Cloudflare Pages and generic Workers preview domains, while allowing dedicated Prod Workers', () => {
  assert.equal(isLiveProductionHost('mcard.pages.dev'), false);
  assert.equal(isLiveProductionHost('dev-preview.pages.dev'), false);
  assert.equal(isLiveProductionHost('wedding.workers.dev'), false);
  assert.equal(isLiveProductionHost('dev-myinvito.eweddinghubs.workers.dev'), false);
  assert.equal(isLiveProductionHost('staging-myinvito.eweddinghubs.workers.dev'), false);
  assert.equal(isLiveProductionHost('myinvito.eweddinghubs.workers.dev'), true);
});

test('isLiveProductionHost rejects staging, dev, and preview subdomains', () => {
  assert.equal(isLiveProductionHost('staging.primeecard.com'), false);
  assert.equal(isLiveProductionHost('dev.primeecard.com'), false);
  assert.equal(isLiveProductionHost('staging.myinvito.com'), false);
  assert.equal(isLiveProductionHost('dev.myinvito.com'), false);
  assert.equal(isLiveProductionHost('preview.myinvito.com'), false);
  assert.equal(isLiveProductionHost('sandbox.primeecard.com'), false);
});

test('resolveSupabaseConfig returns exact Prod and Dev URLs and keys', () => {
  const prod = resolveSupabaseConfig('primeecard.com');
  assert.equal(prod.url, 'https://skpcxbdrmsnwmggjodkz.supabase.co');
  assert.equal(prod.restUrl, 'https://skpcxbdrmsnwmggjodkz.supabase.co/rest/v1/');
  assert.equal(prod.anonKey, 'sb_publishable_Xxud3zisWKsCjZhcKvemzw_IfuzV28Q');
  assert.equal(prod.publishableKey, 'sb_publishable_Xxud3zisWKsCjZhcKvemzw_IfuzV28Q');

  const devLocal = resolveSupabaseConfig('localhost');
  assert.equal(devLocal.url, 'https://whaxbjpbpkdunsacfcms.supabase.co');
  assert.equal(devLocal.restUrl, 'https://whaxbjpbpkdunsacfcms.supabase.co/rest/v1/');
  assert.equal(devLocal.anonKey, 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS');
  assert.equal(devLocal.publishableKey, 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS');

  const devPages = resolveSupabaseConfig('my-site.pages.dev');
  assert.equal(devPages.url, 'https://whaxbjpbpkdunsacfcms.supabase.co');
  assert.equal(devPages.restUrl, 'https://whaxbjpbpkdunsacfcms.supabase.co/rest/v1/');
  assert.equal(devPages.anonKey, 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS');

  const devStaging = resolveSupabaseConfig('staging.primeecard.com');
  assert.equal(devStaging.url, 'https://whaxbjpbpkdunsacfcms.supabase.co');
  assert.equal(devStaging.restUrl, 'https://whaxbjpbpkdunsacfcms.supabase.co/rest/v1/');
  assert.equal(devStaging.anonKey, 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS');
});

test('SUPABASE_CONFIG dynamic getters switch with window.location.hostname', () => {
  SUPABASE_CONFIG.resetOverrides();
  const originalWindow = globalThis.window;

  try {
    // 1. Simulate Localhost
    globalThis.window = { location: { hostname: 'localhost' } };
    assert.equal(SUPABASE_CONFIG.url, 'https://whaxbjpbpkdunsacfcms.supabase.co');
    assert.equal(SUPABASE_CONFIG.restUrl, 'https://whaxbjpbpkdunsacfcms.supabase.co/rest/v1/');
    assert.equal(SUPABASE_CONFIG.anonKey, 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS');
    assert.equal(SUPABASE_CONFIG.activeEnv, 'development');

    // 2. Simulate Cloudflare Pages
    globalThis.window = { location: { hostname: 'mcard.pages.dev' } };
    assert.equal(SUPABASE_CONFIG.url, 'https://whaxbjpbpkdunsacfcms.supabase.co');
    assert.equal(SUPABASE_CONFIG.restUrl, 'https://whaxbjpbpkdunsacfcms.supabase.co/rest/v1/');
    assert.equal(SUPABASE_CONFIG.anonKey, 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS');
    assert.equal(SUPABASE_CONFIG.activeEnv, 'development');

    // 3. Simulate Staging Subdomain
    globalThis.window = { location: { hostname: 'staging.primeecard.com' } };
    assert.equal(SUPABASE_CONFIG.url, 'https://whaxbjpbpkdunsacfcms.supabase.co');
    assert.equal(SUPABASE_CONFIG.restUrl, 'https://whaxbjpbpkdunsacfcms.supabase.co/rest/v1/');
    assert.equal(SUPABASE_CONFIG.anonKey, 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS');
    assert.equal(SUPABASE_CONFIG.activeEnv, 'development');

    // 4. Simulate Live Production
    globalThis.window = { location: { hostname: 'primeecard.com' } };
    assert.equal(SUPABASE_CONFIG.url, 'https://skpcxbdrmsnwmggjodkz.supabase.co');
    assert.equal(SUPABASE_CONFIG.restUrl, 'https://skpcxbdrmsnwmggjodkz.supabase.co/rest/v1/');
    assert.equal(SUPABASE_CONFIG.anonKey, 'sb_publishable_Xxud3zisWKsCjZhcKvemzw_IfuzV28Q');
    assert.equal(SUPABASE_CONFIG.activeEnv, 'production');

    // 5. Simulate Live Production (myinvito.com)
    globalThis.window = { location: { hostname: 'www.myinvito.com' } };
    assert.equal(SUPABASE_CONFIG.url, 'https://skpcxbdrmsnwmggjodkz.supabase.co');
    assert.equal(SUPABASE_CONFIG.restUrl, 'https://skpcxbdrmsnwmggjodkz.supabase.co/rest/v1/');
    assert.equal(SUPABASE_CONFIG.anonKey, 'sb_publishable_Xxud3zisWKsCjZhcKvemzw_IfuzV28Q');
    assert.equal(SUPABASE_CONFIG.activeEnv, 'production');
  } finally {
    globalThis.window = originalWindow;
    SUPABASE_CONFIG.resetOverrides();
  }
});

test('ONBOARDING_CONFIG dynamically reflects active environment and endpoint URLs', () => {
  SUPABASE_CONFIG.resetOverrides();
  const originalWindow = globalThis.window;

  try {
    // Staging
    globalThis.window = { location: { hostname: 'staging.primeecard.com' } };
    assert.equal(ONBOARDING_CONFIG.supabaseUrl, 'https://whaxbjpbpkdunsacfcms.supabase.co');
    assert.equal(ONBOARDING_CONFIG.publishableKey, 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS');
    assert.equal(ONBOARDING_CONFIG.onboardingEndpoint, 'https://whaxbjpbpkdunsacfcms.supabase.co/functions/v1/onboarding');
    assert.equal(ONBOARDING_CONFIG.verifyPaymentEndpoint, 'https://whaxbjpbpkdunsacfcms.supabase.co/functions/v1/verify-payment');

    // Production
    globalThis.window = { location: { hostname: 'primeecard.com' } };
    assert.equal(ONBOARDING_CONFIG.supabaseUrl, 'https://skpcxbdrmsnwmggjodkz.supabase.co');
    assert.equal(ONBOARDING_CONFIG.publishableKey, 'sb_publishable_Xxud3zisWKsCjZhcKvemzw_IfuzV28Q');
    assert.equal(ONBOARDING_CONFIG.onboardingEndpoint, 'https://skpcxbdrmsnwmggjodkz.supabase.co/functions/v1/onboarding');
    assert.equal(ONBOARDING_CONFIG.verifyPaymentEndpoint, 'https://skpcxbdrmsnwmggjodkz.supabase.co/functions/v1/verify-payment');

    // Dedicated Production Workers domain
    globalThis.window = { location: { hostname: 'myinvito.eweddinghubs.workers.dev' } };
    assert.equal(ONBOARDING_CONFIG.supabaseUrl, 'https://skpcxbdrmsnwmggjodkz.supabase.co');
    assert.equal(ONBOARDING_CONFIG.publishableKey, 'sb_publishable_Xxud3zisWKsCjZhcKvemzw_IfuzV28Q');

    // Dev Workers domain
    globalThis.window = { location: { hostname: 'dev-myinvito.eweddinghubs.workers.dev' } };
    assert.equal(ONBOARDING_CONFIG.supabaseUrl, 'https://whaxbjpbpkdunsacfcms.supabase.co');
    assert.equal(ONBOARDING_CONFIG.publishableKey, 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS');
  } finally {
    globalThis.window = originalWindow;
    SUPABASE_CONFIG.resetOverrides();
  }
});

test('admin/app.js surfaces explicit email_not_confirmed guidance instead of masking every 400 error', async () => {
  const fs = await import('node:fs');
  const adminJs = fs.readFileSync(new URL('../admin/app.js', import.meta.url), 'utf8');
  assert.ok(
    adminJs.includes('email_not_confirmed') && adminJs.includes('not confirmed yet'),
    'admin/app.js must surface unconfirmed email errors clearly instead of showing Incorrect email or password'
  );
});
