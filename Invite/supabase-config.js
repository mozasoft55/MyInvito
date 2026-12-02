/**
 * Dynamic Supabase Configuration
 * Dynamically switches between Live Production and Dev/Staging environments based on window.location.hostname.
 *
 * Live Production:
 *   - Prod URL: https://skpcxbdrmsnwmggjodkz.supabase.co/rest/v1/
 *   - Prod Key: sb_publishable_Xxud3zisWKsCjZhcKvemzw_IfuzV28Q
 *
 * All other hostnames (localhost, .pages.dev, staging):
 *   - Dev URL:  https://whaxbjpbpkdunsacfcms.supabase.co/rest/v1/
 *   - Dev Key:  sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS
 */

export const PROD_SUPABASE_CONFIG = Object.freeze({
  url: 'https://skpcxbdrmsnwmggjodkz.supabase.co',
  restUrl: 'https://skpcxbdrmsnwmggjodkz.supabase.co/rest/v1/',
  anonKey: 'sb_publishable_Xxud3zisWKsCjZhcKvemzw_IfuzV28Q',
  publishableKey: 'sb_publishable_Xxud3zisWKsCjZhcKvemzw_IfuzV28Q'
});

export const DEV_SUPABASE_CONFIG = Object.freeze({
  url: 'https://whaxbjpbpkdunsacfcms.supabase.co',
  restUrl: 'https://whaxbjpbpkdunsacfcms.supabase.co/rest/v1/',
  anonKey: 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS',
  publishableKey: 'sb_publishable_YHK5nLK9443G4tehEYLvsQ_7pKrynFS'
});

/**
 * Evaluates whether a hostname represents Live Production.
 * Any hostname that is localhost, IP, .pages.dev, .workers.dev, or contains staging/dev/preview is NOT production.
 */
export function isLiveProductionHost(hostname) {
  const host = String(hostname || '').toLowerCase().trim();
  if (!host) {
    if (typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'production') {
      return true;
    }
    return false;
  }

  // Explicit dev, staging, preview, and local hostnames
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.test') ||
    host.endsWith('.example') ||
    host.endsWith('.invalid') ||
    host.endsWith('.localhost') ||
    host.endsWith('.pages.dev') ||
    host.includes('staging') ||
    host.includes('dev.') ||
    host.startsWith('dev-') ||
    host.includes('-dev') ||
    host.includes('preview') ||
    host.includes('sandbox')
  ) {
    return false;
  }

  // Dedicated Live Production Cloudflare Workers hostnames
  if (
    host === 'myinvito.eweddinghubs.workers.dev' ||
    host === 'primeecard.eweddinghubs.workers.dev' ||
    host === 'eweddinghubs.eweddinghubs.workers.dev'
  ) {
    return true;
  }

  if (host.endsWith('.workers.dev')) {
    return false;
  }

  // Live Production Hostnames
  return (
    host === 'primeecard.com' ||
    host === 'www.primeecard.com' ||
    host.endsWith('.primeecard.com') ||
    host === 'myinvito.com' ||
    host === 'www.myinvito.com' ||
    host.endsWith('.myinvito.com') ||
    host === 'eweddinghubs.com' ||
    host === 'www.eweddinghubs.com' ||
    host.endsWith('.eweddinghubs.com')
  );
}

export function getActiveHostname() {
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    return window.location.hostname.toLowerCase().trim();
  }
  return '';
}

export function resolveSupabaseConfig(hostname) {
  const host = typeof hostname === 'string' ? hostname : getActiveHostname();
  return isLiveProductionHost(host) ? PROD_SUPABASE_CONFIG : DEV_SUPABASE_CONFIG;
}

let overriddenUrl = null;
let overriddenAnonKey = null;

export const SUPABASE_CONFIG = {
  get url() {
    if (overriddenUrl !== null) return overriddenUrl;
    return resolveSupabaseConfig().url;
  },
  set url(value) {
    overriddenUrl = value;
  },
  get restUrl() {
    const base = String(this.url || '').replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
    return `${base}/rest/v1/`;
  },
  get anonKey() {
    if (overriddenAnonKey !== null) return overriddenAnonKey;
    return resolveSupabaseConfig().anonKey;
  },
  set anonKey(value) {
    overriddenAnonKey = value;
  },
  get publishableKey() {
    return this.anonKey;
  },
  set publishableKey(value) {
    this.anonKey = value;
  },
  isLiveProduction(host) {
    return isLiveProductionHost(host !== undefined ? host : getActiveHostname());
  },
  get activeEnv() {
    return this.isLiveProduction() ? 'production' : 'development';
  },
  resolveConfig(host) {
    return resolveSupabaseConfig(host);
  },
  resetOverrides() {
    overriddenUrl = null;
    overriddenAnonKey = null;
  }
};
