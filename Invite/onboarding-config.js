import { SUPABASE_CONFIG } from './supabase-config.js';

export const ONBOARDING_CONFIG = Object.freeze({
  get supabaseUrl() {
    return (SUPABASE_CONFIG.url || '').replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  },
  get publishableKey() {
    return SUPABASE_CONFIG.anonKey;
  },
  get onboardingEndpoint() {
    return `${this.supabaseUrl}/functions/v1/onboarding`;
  },
  dashboardEndpoint: null, // Managed directly via manage_customer_dashboard SQL RPC
  get verifyPaymentEndpoint() {
    return `${this.supabaseUrl}/functions/v1/verify-payment`;
  },
  turnstileSiteKey: 'SET_CLOUDFLARE_TURNSTILE_SITE_KEY',
  defaultUpiVpa: '9477929927@okbizaxis',
  defaultMerchantName: 'Prime eCard'
});
