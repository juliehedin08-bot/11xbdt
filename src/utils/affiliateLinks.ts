export const RESERVED_ROUTE_SLUGS = new Set([
  'admin',
  'register',
  'deposit',
  'withdraw',
  'status',
  'profile',
  'how-it-works',
  'contact',
  'terms',
  'privacy',
  'rules',
  'casino-rules',
  'kyc',
  'responsible-gaming',
  'about',
  'self-exclusion',
  'underage-policy',
  'login',
  'logout',
  'signin',
  'signup',
  'auth',
  'user',
  'api',
  'brand',
  'assets',
  '_next',
  'sports',
  'casino',
  'live',
  'cricket',
  'slots',
  'table',
  'fishing',
  'lottery',
  'promotions',
  'faq',
  'vip',
  'support',
  'help',
  'sw.js',
  'index.html',
]);

export const STATIC_PUBLIC_PATHS = new Set([
  '/',
  '/index.html',
  '/deposit',
  '/withdraw',
  '/status',
  '/how-it-works',
  '/contact',
  '/terms',
  '/privacy',
  '/rules',
  '/casino-rules',
  '/kyc',
  '/responsible-gaming',
  '/about',
  '/self-exclusion',
  '/underage-policy',
  '/register',
  '/register/join-affiliate',
  '/register/join affiliate',
  '/register/join%20affiliate',
  '/profile',
]);

const PENDING_REF_STORAGE_KEY = '11xbdt_pending_referral_code';

export function isRegisterStyleRoute(pathname: string): boolean {
  const clean = (pathname || '').replace(/\/+$/, '') || '/';
  const decoded = (() => {
    try {
      return decodeURIComponent(clean);
    } catch {
      return clean;
    }
  })();
  if (
    clean === '/register' ||
    clean === '/register/join-affiliate' ||
    decoded === '/register/join affiliate'
  ) {
    return true;
  }
  return isSingleSegmentReferralPath(clean);
}

export function isSingleSegmentReferralPath(pathname: string): boolean {
  if (!pathname || pathname === '/' || STATIC_PUBLIC_PATHS.has(pathname)) return false;
  if (pathname.startsWith('/admin')) return false;
  const match = pathname.match(/^\/([a-zA-Z0-9_-]{2,50})\/?$/);
  if (!match) return false;
  return !RESERVED_ROUTE_SLUGS.has(match[1].toLowerCase());
}

export function isValidReferralSlug(raw: string): boolean {
  const clean = raw.trim();
  if (!/^[a-zA-Z0-9_-]{2,50}$/.test(clean)) return false;
  return !RESERVED_ROUTE_SLUGS.has(clean.toLowerCase());
}

export function sanitizeReferralSlugCandidate(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length >= 2 && !RESERVED_ROUTE_SLUGS.has(cleaned.toLowerCase())) {
    return cleaned.slice(0, 30);
  }
  const suffix = Math.floor(100 + Math.random() * 900);
  return `11x${suffix}`;
}

export const DEFAULT_AFFILIATE_ORIGIN = 'https://11xbdt.win';

function isInternalPreviewHostname(hostname: string): boolean {
  const host = (hostname || '').trim().toLowerCase();
  if (!host) return true;
  if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0') return true;
  return (
    host.endsWith('.run.app') ||
    host.endsWith('.aistudio.google.com') ||
    host.includes('aistudio') ||
    host.endsWith('.web.app') ||
    host.endsWith('.firebaseapp.com') ||
    host.endsWith('.netlify.app') ||
    host.endsWith('.workers.dev') ||
    host.endsWith('.pages.dev') ||
    host.endsWith('.vercel.app')
  );
}

export function normalizeAffiliateDomainInput(raw?: string): string {
  const trimmed = (raw || '').trim().replace(/\s+/g, '').replace(/\/+$/, '');
  if (!trimmed) return '';
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && parsed.hostname) {
      return parsed.origin;
    }
  } catch {
    // Ignore malformed domain
  }
  return '';
}

export function getAffiliateBaseOrigin(customDomain?: string): string {
  const configured = normalizeAffiliateDomainInput(customDomain);
  if (configured) return configured;

  if (typeof window !== 'undefined' && window.location?.origin) {
    const host = window.location.hostname || '';
    if (!isInternalPreviewHostname(host)) {
      return window.location.origin.replace(/\/+$/, '');
    }
  }
  return DEFAULT_AFFILIATE_ORIGIN;
}

export function buildAgentReferralLink(code: string, customDomain?: string): string {
  const clean = code.trim();
  if (!clean) return '';
  const origin = getAffiliateBaseOrigin(customDomain);
  return `${origin}/${encodeURIComponent(clean)}`;
}

export function savePendingReferralCode(code: string): void {
  if (typeof window === 'undefined') return;
  const clean = code.trim();
  if (!clean) return;
  try {
    window.localStorage.setItem(PENDING_REF_STORAGE_KEY, clean);
  } catch {
    // Ignore storage errors
  }
}

export function getPendingReferralCode(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(PENDING_REF_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function clearPendingReferralCode(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_REF_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
