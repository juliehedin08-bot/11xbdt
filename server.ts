import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer, type ViteDevServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const UPSTREAM_ORIGIN = 'https://11xbdt.live';

// Load public Firebase client config (projectId / firestoreDatabaseId) for live Bengali news ticker lookup
let defaultFirebaseProjectId = 'gen-lang-client-0985191878';
let defaultFirebaseDatabaseId = 'ai-studio-playbajisupport-44fb5976-d002-41e8-a024-c94e048abe1e';
try {
  const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
      projectId?: string;
      firestoreDatabaseId?: string;
    };
    if (parsed.projectId) defaultFirebaseProjectId = parsed.projectId;
    if (parsed.firestoreDatabaseId) defaultFirebaseDatabaseId = parsed.firestoreDatabaseId;
  }
} catch {
  // Keep defaults
}

const LOCAL_SPA_PREFIXES = [
  '/admin',
  '/register',
  '/deposit',
  '/withdraw',
  '/status',
  '/profile',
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
];

const VITE_INTERNAL_PREFIXES = [
  '/@vite',
  '/@react-refresh',
  '/@fs',
  '/@id',
  '/__vite_ping',
  '/src/',
  '/node_modules/',
  '/manifest.webmanifest',
  '/firebase-applet-config.json',
];

const LOCAL_STATIC_ROOTS = [
  path.join(__dirname, 'dist'),
  path.join(__dirname, 'public'),
];

const UPSTREAM_RESERVED_SLUGS = new Set([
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
]);

interface CachedReferralCodeEntry {
  id?: string;
  code: string;
  codeLower: string;
  label?: string;
  isActive: boolean;
  createdAt?: string;
}

let cachedReferralCodeSet: Set<string> = new Set();
let cachedReferralCodesList: CachedReferralCodeEntry[] = [];
let referralCodesFetchedAt = 0;
let referralCodesLastMissRefreshAt = 0;
let referralCodesBackoffUntil = 0;

let cachedPaymentSettingsData: Record<string, unknown> | null = null;
let paymentSettingsFetchedAt = 0;
let paymentSettingsBackoffUntil = 0;

function decodeFirestoreValue(val: any): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    const vals = Array.isArray(val.arrayValue?.values) ? val.arrayValue.values : [];
    return vals.map((item: any) => decodeFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDocumentFields(fields: Record<string, any> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

async function fetchReferralCodeSetFromFirestore(force = false): Promise<Set<string>> {
  const now = Date.now();
  if (!force && now < referralCodesBackoffUntil) {
    return cachedReferralCodeSet;
  }
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    defaultFirebaseProjectId
  )}/databases/${encodeURIComponent(defaultFirebaseDatabaseId || '(default)')}/documents/settings/referral_codes`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (res.status === 429) {
      referralCodesBackoffUntil = Date.now() + 60_000;
      return cachedReferralCodeSet;
    }
    if (!res.ok) return cachedReferralCodeSet;
    const json = (await res.json()) as { fields?: Record<string, any> };
    const decoded = decodeFirestoreDocumentFields(json.fields);
    const rawCodes = Array.isArray(decoded.codes) ? decoded.codes : [];
    const nextSet = new Set<string>();
    const nextList: CachedReferralCodeEntry[] = [];
    for (const item of rawCodes) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const code = String(entry.code || '').trim();
      const codeLower = String(entry.codeLower || code).trim().toLowerCase();
      if (!codeLower) continue;
      nextSet.add(codeLower);
      nextList.push({
        id: typeof entry.id === 'string' ? entry.id : undefined,
        code: code || codeLower,
        codeLower,
        label: typeof entry.label === 'string' ? entry.label : undefined,
        isActive: entry.isActive !== false,
        createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : undefined,
      });
    }
    cachedReferralCodeSet = nextSet;
    cachedReferralCodesList = nextList;
    referralCodesFetchedAt = Date.now();
    referralCodesBackoffUntil = 0;
    return nextSet;
  } catch {
    return cachedReferralCodeSet;
  }
}

async function fetchPaymentSettingsFromFirestore(force = false): Promise<Record<string, unknown> | null> {
  const now = Date.now();
  if (!force && cachedPaymentSettingsData && now - paymentSettingsFetchedAt < 60_000) {
    return cachedPaymentSettingsData;
  }
  if (!force && now < paymentSettingsBackoffUntil) {
    return cachedPaymentSettingsData;
  }
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    defaultFirebaseProjectId
  )}/databases/${encodeURIComponent(defaultFirebaseDatabaseId || '(default)')}/documents/settings/payment`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (res.status === 429) {
      paymentSettingsBackoffUntil = Date.now() + 60_000;
      return cachedPaymentSettingsData;
    }
    if (!res.ok) return cachedPaymentSettingsData;
    const json = (await res.json()) as { fields?: Record<string, any> };
    const decoded = decodeFirestoreDocumentFields(json.fields);
    if (Object.keys(decoded).length > 0) {
      cachedPaymentSettingsData = decoded;
      paymentSettingsFetchedAt = Date.now();
      paymentSettingsBackoffUntil = 0;
    }
    return cachedPaymentSettingsData;
  } catch {
    return cachedPaymentSettingsData;
  }
}

async function getCachedReferralCodesList(): Promise<CachedReferralCodeEntry[]> {
  const now = Date.now();
  if (now - referralCodesFetchedAt > 60_000) {
    await fetchReferralCodeSetFromFirestore();
  }
  return cachedReferralCodesList;
}

async function isReferralShortRoute(reqPath: string): Promise<boolean> {
  const match = reqPath.match(/^\/([a-zA-Z0-9_-]{2,50})\/?$/);
  if (!match) return false;
  const slugLower = match[1].toLowerCase();
  if (UPSTREAM_RESERVED_SLUGS.has(slugLower)) return false;

  const now = Date.now();
  if (now - referralCodesFetchedAt > 60_000) {
    await fetchReferralCodeSetFromFirestore();
  } else if (!cachedReferralCodeSet.has(slugLower) && now - referralCodesLastMissRefreshAt > 15_000) {
    referralCodesLastMissRefreshAt = now;
    await fetchReferralCodeSetFromFirestore();
  }
  return cachedReferralCodeSet.has(slugLower);
}

function isLocalSpaRoute(reqPath: string): boolean {
  if (reqPath === '/' || reqPath === '/index.html') return true;
  return LOCAL_SPA_PREFIXES.some(
    (prefix) => reqPath === prefix || reqPath.startsWith(prefix + '/')
  );
}

function isViteInternalRoute(req: Request): boolean {
  const reqPath = req.path;
  if (VITE_INTERNAL_PREFIXES.some((prefix) => reqPath.startsWith(prefix))) {
    return true;
  }
  const q = req.query as Record<string, unknown>;
  if (
    'import' in q ||
    'raw' in q ||
    'url' in q ||
    'inline' in q ||
    'worker' in q ||
    'sharedworker' in q ||
    'html-proxy' in q
  ) {
    return true;
  }
  return false;
}

function findLocalStaticFile(reqPath: string): string | null {
  if (!reqPath || reqPath === '/' || reqPath === '/index.html' || reqPath === '/sw.js') return null;
  const cleanRel = reqPath.replace(/^\/+/, '');
  if (
    cleanRel.startsWith('.') ||
    cleanRel.includes('/.') ||
    cleanRel.toLowerCase().endsWith('.php')
  ) {
    return null;
  }
  const roots = IS_PROD ? [LOCAL_STATIC_ROOTS[0]] : [LOCAL_STATIC_ROOTS[1]];
  for (const root of roots) {
    const resolved = path.resolve(root, cleanRel);
    if (!resolved.startsWith(root + path.sep)) continue;
    try {
      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        return resolved;
      }
    } catch {
      // Ignore fs errors
    }
  }
  return null;
}

function injectSpaProxyFlag(html: string): string {
  const flagScript = '<script>window.__XYZ_PROXY_ACTIVE__=true;</script>';
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head([^>]*)>/i, `<head$1>${flagScript}`);
  }
  return `${flagScript}${html}`;
}

interface CachedAssetEntry {
  status: number;
  contentType: string;
  cacheControl: string;
  body: Buffer;
  expiresAt: number;
}

const ASSET_CACHE_MAX_ENTRIES = 300;
const ASSET_CACHE_MAX_BYTES = 50 * 1024 * 1024;
const ASSET_CACHE_MAX_ITEM_BYTES = 2 * 1024 * 1024;
const assetCache = new Map<string, CachedAssetEntry>();
let assetCacheTotalBytes = 0;

function isImmutableNextAsset(upstreamPath: string): boolean {
  return upstreamPath.startsWith('/_next/static/');
}

function isCacheableStaticAsset(upstreamPath: string, contentType: string): boolean {
  if (isImmutableNextAsset(upstreamPath)) return true;
  if (
    upstreamPath.startsWith('/brand/') ||
    upstreamPath.startsWith('/assets/images/') ||
    upstreamPath.startsWith('/_next/image')
  ) {
    return true;
  }
  const cleanPath = upstreamPath.split('?')[0].toLowerCase();
  if (/\.(?:js|css|woff2?|ttf|eot|png|jpe?g|webp|gif|svg|ico|avif)$/.test(cleanPath)) {
    return true;
  }
  return (
    contentType.startsWith('image/') ||
    contentType.startsWith('font/') ||
    contentType.includes('javascript') ||
    contentType.includes('text/css')
  );
}

function getCachedAsset(key: string): CachedAssetEntry | null {
  const entry = assetCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    assetCache.delete(key);
    assetCacheTotalBytes = Math.max(0, assetCacheTotalBytes - entry.body.byteLength);
    return null;
  }
  // Refresh LRU position
  assetCache.delete(key);
  assetCache.set(key, entry);
  return entry;
}

function setCachedAsset(key: string, entry: CachedAssetEntry): void {
  if (entry.body.byteLength > ASSET_CACHE_MAX_ITEM_BYTES) return;
  const existing = assetCache.get(key);
  if (existing) {
    assetCacheTotalBytes = Math.max(0, assetCacheTotalBytes - existing.body.byteLength);
    assetCache.delete(key);
  }
  while (
    assetCache.size >= ASSET_CACHE_MAX_ENTRIES ||
    assetCacheTotalBytes + entry.body.byteLength > ASSET_CACHE_MAX_BYTES
  ) {
    const oldestKey = assetCache.keys().next().value;
    if (!oldestKey) break;
    const oldest = assetCache.get(oldestKey);
    assetCache.delete(oldestKey);
    if (oldest) {
      assetCacheTotalBytes = Math.max(0, assetCacheTotalBytes - oldest.body.byteLength);
    }
  }
  assetCache.set(key, entry);
  assetCacheTotalBytes += entry.body.byteLength;
}

interface CachedHomeHtml {
  html: string;
  fetchedAt: number;
}

const HOME_HTML_FRESH_MS = 30 * 1000;
const HOME_HTML_STALE_MS = 10 * 60 * 1000;
let cachedGuestHomeHtml: CachedHomeHtml | null = null;
let homeHtmlRefreshInFlight: Promise<string | null> | null = null;

const DEFAULT_BENGALI_NEWS =
  'দীর্ঘ সময়ের জন্য বিশ্বাস যোগ্য সাইট 11xbdt.live ✅ দ্রুত ও নিরাপদ ডিপোজিট এবং উইথড্র সেবা ২৪/৭ চালু রয়েছে • যেকোনো সহায়তার জন্য অফিসিয়াল হোয়াটসঅ্যাপ সাপোর্টে যোগাযোগ করুন।';

function buildTopLevelOverlaySnippet(): string {
  return `<style id="xyz-overlay-styles">
  #xyz-signup-btn,#xyz-news-bar,#xyz-deposit-btn,#xyz-withdraw-btn,#xyz-support-btn{position:fixed;display:none;box-sizing:border-box;font-family:ui-sans-serif,system-ui,sans-serif;user-select:none;-webkit-user-select:none;text-decoration:none}
  #xyz-signup-btn{z-index:1001;border-radius:4px;border:1px solid #000;background:linear-gradient(-180deg,#666 0%,#333 100%);color:#fff;font-size:13.5px;font-weight:700;align-items:center;justify-content:center;cursor:pointer}
  #xyz-news-bar{z-index:999;background:#26313f;color:#fff;align-items:center;overflow:hidden}
  #xyz-news-label{position:relative;height:100%;background:#26313f;padding:0 16px 0 10px;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;flex-shrink:0;z-index:2}
  #xyz-news-track{flex:1;height:100%;padding-left:6px;overflow:hidden;display:flex;align-items:center;font-size:13px;font-weight:600}
  @keyframes xyzNewsMarquee{0%{transform:translate3d(0,0,0)}100%{transform:translate3d(-50%,0,0)}}
  #xyz-news-marquee{display:inline-flex;width:max-content;white-space:nowrap;animation:xyzNewsMarquee 26s linear infinite}
  #xyz-deposit-btn,#xyz-withdraw-btn{z-index:41;color:#fff;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 0;font-size:10px;line-height:10px;font-weight:400;cursor:pointer}
  #xyz-deposit-btn{background:#148035}
  #xyz-withdraw-btn{background:#801436}
  .xyz-nav-icon{height:24px;display:flex;align-items:center;justify-content:center}
  #xyz-support-btn{z-index:46;border-radius:9999px;overflow:hidden;background:#8d1700;border:1px solid rgba(251,191,36,0.7);box-shadow:0 4px 14px rgba(0,0,0,0.45);cursor:pointer;align-items:center;justify-content:center;animation:xyzSabaBob 2s ease-in-out infinite;will-change:transform}
  @keyframes xyzSabaBob{0%,100%{transform:translateY(0px)}50%{transform:translateY(-10px)}}
  #xyz-support-btn img{width:100%;height:100%;object-fit:cover;object-position:50% 48%;transform:scale(1.16);pointer-events:none}
</style>
<script id="xyz-overlay-script">
(function(){
  if(window.name==='xyz-live-frame'||window.__xyzOverlayInitialized)return;
  window.__xyzOverlayInitialized=true;
  var DEFAULT_PROJ=${JSON.stringify(defaultFirebaseProjectId)};
  var DEFAULT_DB=${JSON.stringify(defaultFirebaseDatabaseId)};
  var newsText=${JSON.stringify(DEFAULT_BENGALI_NEWS)};
  function resolveTarget(){return{projectId:DEFAULT_PROJ,databaseId:DEFAULT_DB||'(default)'}}
  function createEl(tag,id,html){var el=document.createElement(tag);el.id=id;if(html)el.innerHTML=html;return el}
  var signupBtn=createEl('a','xyz-signup-btn','Sign up');signupBtn.href='/register';
  var newsBar=createEl('div','xyz-news-bar','<div id="xyz-news-label"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg><span>News</span><svg viewBox="0 0 12 32" style="position:absolute;right:-1px;top:0;height:100%;width:12px;color:#415769;pointer-events:none" preserveAspectRatio="none" fill="none"><path d="M1 0 L10 16 L1 32" stroke="currentColor" stroke-width="1.25"/></svg></div><div id="xyz-news-track"><div id="xyz-news-marquee"><span class="xyz-news-copy" style="padding-right:64px"></span><span class="xyz-news-copy" style="padding-right:64px" aria-hidden="true"></span></div></div>');
  var depositBtn=createEl('a','xyz-deposit-btn','<span class="xyz-nav-icon"><svg width="26" height="24" viewBox="0 0 32 30" style="overflow:visible" aria-hidden="true"><path d="M6.5 18.2 C4.2 18.2 3.8 16.0 5.3 15.2 C6.4 14.6 7.0 15.7 6.1 16.4" fill="none" stroke="#9fd87d" stroke-width="1.6" stroke-linecap="round"/><rect x="9.5" y="23.5" width="3.1" height="4.2" rx="1.4" fill="#9fd87d"/><rect x="19.0" y="23.5" width="3.1" height="4.2" rx="1.4" fill="#9fd87d"/><ellipse cx="15.8" cy="19.2" rx="9.2" ry="6.7" fill="#bce69f"/><path d="M7.4 20.6 C8.8 24.1 12.1 25.8 16.2 25.8 C20.3 25.8 23.3 24.0 24.4 20.8 C22.0 23.2 19.0 24.2 15.8 24.2 C12.4 24.2 9.4 23.0 7.4 20.6 Z" fill="#a3dc82"/><rect x="23.4" y="17.2" width="3.4" height="4.3" rx="1.5" fill="#a8df88"/><line x1="25.1" y1="18.5" x2="25.1" y2="20.2" stroke="#2c6b3d" stroke-width="0.9" stroke-linecap="round"/><path d="M19.8 13.6 L22.7 11.4 L22.4 15.0 Z" fill="#a8df88"/><circle cx="21.4" cy="17.1" r="1.05" fill="#1e532e"/><path d="M11.6 13.2 Q15.3 12.5 18.8 13.3" stroke="#1b4d2b" stroke-width="1.5" stroke-linecap="round" fill="none"/><circle cx="15.1" cy="7.9" r="5.6" fill="#f09468" stroke="#c86b42" stroke-width="0.9"/><circle cx="13.5" cy="6.4" r="1.05" fill="#3a1e14"/><circle cx="16.7" cy="9.4" r="1.05" fill="#3a1e14"/><line x1="16.9" y1="5.8" x2="13.3" y2="10.0" stroke="#3a1e14" stroke-width="1.35" stroke-linecap="round"/></svg></span><span>Deposit</span>');
  depositBtn.href='/deposit';
  var withdrawBtn=createEl('a','xyz-withdraw-btn','<span class="xyz-nav-icon"><svg width="26" height="24" viewBox="0 0 32 30" style="overflow:visible" aria-hidden="true"><g transform="translate(13.5, 11.5) rotate(-42)"><rect x="-7.5" y="-3.2" width="15" height="6.4" rx="2.6" fill="#f5e6d3"/><rect x="-5.4" y="-1.4" width="10.8" height="2.8" rx="1.2" fill="#4f1220"/></g><g transform="translate(17.5, 16.0) rotate(48)"><rect x="-5.0" y="-6.2" width="10.2" height="12.2" rx="1.4" fill="#df2b45"/><rect x="-3.4" y="-4.3" width="7.0" height="8.6" rx="0.8" fill="none" stroke="#f48b99" stroke-width="0.9"/><circle cx="0.1" cy="0.1" r="1.8" fill="#f48b99"/></g><path d="M11.6 15.8 L9.1 18.4 L7.7 17.0 L7.6 21.8 L12.4 21.7 L11.0 20.3 L13.5 17.7 Z" fill="#53d4df" stroke="#279aa6" stroke-width="0.6" stroke-linejoin="round"/></svg></span><span>Withdraw</span>');
  withdrawBtn.href='/withdraw';
  function formatWaPhone(p){var c=String(p||'').replace(/\\D/g,'');if(c.indexOf('01')===0)c='88'+c;return c||'8801700000000'}
  function updateSupportWa(p){supportBtn.href='https://wa.me/'+formatWaPhone(p);supportBtn.target='_blank';supportBtn.rel='noopener noreferrer'}
  var supportBtn=createEl('a','xyz-support-btn','<img src="/assets/aistudio/depositphotos_164251754-stock-illustration-247-support-customer-care-team_88e665b2.jpg" alt="24/7 Support" draggable="false" />');
  updateSupportWa('8801700000000');supportBtn.setAttribute('aria-label','24/7 Customer Support');
  function updateNews(t){newsText=t||newsText;var s=newsBar.querySelectorAll('.xyz-news-copy');for(var i=0;i<s.length;i++)s[i].textContent=newsText}
  updateNews(newsText);
  function loadNews(){fetch('/api/public-settings').then(function(r){return r.ok?r.json():null}).then(function(d){var p=d&&d.paymentSettings;if(!p)return;var v=p.newsTickerText;if(typeof v==='string'&&v.trim())updateNews(v.trim());var w=(typeof p.supportWhatsappNumber==='string'&&p.supportWhatsappNumber.trim())||(typeof p.whatsappNumber==='string'&&p.whatsappNumber.trim());if(w)updateSupportWa(w)}).catch(function(){})}
  function ensureMounted(){if(!document.body)return false;if(!signupBtn.isConnected)document.body.appendChild(signupBtn);if(!newsBar.isConnected)document.body.appendChild(newsBar);if(!depositBtn.isConnected)document.body.appendChild(depositBtn);if(!withdrawBtn.isConnected)document.body.appendChild(withdrawBtn);if(!supportBtn.isConnected)document.body.appendChild(supportBtn);return true}
  function isHiddenContext(){var p=window.location.pathname||'/';if(p==='/login'||p.indexOf('/login/')===0)return true;var l=document.querySelector('[class*="login-module"]');if(l&&l.getBoundingClientRect().height>100)return true;var f=document.querySelectorAll('iframe');for(var i=0;i<f.length;i++){var r=f[i].getBoundingClientRect();if(r.width>=window.innerWidth*0.75&&r.height>=window.innerHeight*0.65)return true}return false}
  function isExposed(t,o,r,m){var cx=Math.round(r.left+r.width/2);var st=Math.max(r.top,m||0);var cy=Math.round(st+Math.max(1,(r.bottom-st)/2));if(cx<0||cy<0||cx>=window.innerWidth||cy>=window.innerHeight)return false;var h=document.elementFromPoint(cx,cy);return Boolean(h&&(h===o||o.contains(h)||h===t||t.contains(h)))}
  function setS(el,p,v){if(el.style[p]!==v)el.style[p]=v}
  function placeRect(o,t,d,m){if(!t||!t.isConnected){setS(o,'display','none');return}var r=t.getBoundingClientRect();var b=m||0;if(r.width<10||r.height<10||r.bottom<=b+1||r.top>=window.innerHeight||!isExposed(t,o,r,b)){setS(o,'display','none');return}setS(o,'left',r.left+'px');setS(o,'top',r.top+'px');setS(o,'width',r.width+'px');setS(o,'height',r.height+'px');setS(o,'clipPath',b>r.top?'inset('+(b-r.top)+'px 0 0 0)':'none');setS(o,'display',d)}
  function sync(){if(!ensureMounted())return;if(isHiddenContext()){setS(signupBtn,'display','none');setS(newsBar,'display','none');setS(depositBtn,'display','none');setS(withdrawBtn,'display','none');setS(supportBtn,'display','none');return}var he=document.querySelector('header[class*="TopNav-module"]');var hb=he?Math.max(0,he.getBoundingClientRect().bottom):0;placeRect(signupBtn,document.querySelector('header[class*="TopNav-module"] a[class*="guestSignup"]'),'inline-flex',0);placeRect(newsBar,document.querySelector('[class*="NewsBar-module__"][class*="__box"]'),'flex',hb);var ng=document.querySelector('nav[class*="BottomNav-module"] [class*="BottomNav-module"][class*="__grid"]');placeRect(depositBtn,ng&&ng.children?ng.children[1]:null,'flex',0);placeRect(withdrawBtn,ng&&ng.children?ng.children[4]:null,'flex',0);var sb=document.querySelector('a[class*="SabasButton-module"]');if(sb&&sb.isConnected){var sr=sb.getBoundingClientRect();if(sr.width>=10&&sr.height>=10&&sr.bottom>hb+1&&sr.top<window.innerHeight&&isExposed(sb,supportBtn,sr,hb)){var sz=Math.min(58,Math.max(46,Math.round(sr.width-8)));var st=sr.top-sz-8;if(st>=hb+4){setS(supportBtn,'left',(sr.left+(sr.width-sz)/2)+'px');setS(supportBtn,'top',st+'px');setS(supportBtn,'width',sz+'px');setS(supportBtn,'height',sz+'px');setS(supportBtn,'display','flex');try{var si=sb.querySelector('img')||sb;var sa=si.getAnimations&&si.getAnimations()[0];var sp=supportBtn.getAnimations&&supportBtn.getAnimations()[0];if(sa&&sp&&typeof sa.currentTime==='number'&&typeof sp.currentTime==='number'&&Math.abs(sp.currentTime-sa.currentTime)>35)sp.currentTime=sa.currentTime}catch(_){}}else setS(supportBtn,'display','none')}else setS(supportBtn,'display','none')}else setS(supportBtn,'display','none')}
  var raf=false;function sched(){if(raf)return;raf=true;requestAnimationFrame(function(){raf=false;sync()})}
  function isOwn(n){return n&&n.nodeType===1&&(n===signupBtn||signupBtn.contains(n)||n===newsBar||newsBar.contains(n)||n===depositBtn||depositBtn.contains(n)||n===withdrawBtn||withdrawBtn.contains(n)||n===supportBtn||supportBtn.contains(n))}
  function boot(){loadNews();sync();setTimeout(sync,150);setTimeout(sync,500);new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){if(!isOwn(ms[i].target)){sched();return}}}).observe(document.body||document.documentElement,{childList:true,subtree:true});window.addEventListener('scroll',sched,{passive:true});window.addEventListener('resize',sched,{passive:true});window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);['pushState','replaceState'].forEach(function(m){var o=history[m];if(typeof o==='function')history[m]=function(){var r=o.apply(this,arguments);sync();sched();return r}});setInterval(sync,750)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
</script>`;
}

function processUpstreamHtml(html: string, injectFrameInit: boolean): string {
  let processed = html;
  if (injectFrameInit) {
    const initPathScript =
      '<script id="xyz-frame-init">try{history.replaceState(null,"","/");}catch(e){}</script>';
    if (/<head[^>]*>/i.test(processed)) {
      processed = processed.replace(/<head([^>]*)>/i, `<head$1>${initPathScript}`);
    } else {
      processed = `${initPathScript}${processed}`;
    }
  } else {
    const snippet = buildTopLevelOverlaySnippet();
    if (/<\/body>/i.test(processed)) {
      processed = processed.replace(/<\/body>/i, `${snippet}</body>`);
    } else {
      processed = `${processed}${snippet}`;
    }
  }
  // Use a space before > so nginx sub_filter '</head>' does not inject the parent iframe shim into the inner 11xbdt.live frame
  processed = processed.replace(/<\/head>/gi, '</head >');
  return processed;
}

async function fetchAndWarmGuestHomeHtml(): Promise<string | null> {
  if (homeHtmlRefreshInFlight) return homeHtmlRefreshInFlight;
  homeHtmlRefreshInFlight = (async () => {
    try {
      const upstreamRes = await fetch(`${UPSTREAM_ORIGIN}/`, {
        method: 'GET',
        headers: {
          host: '11xbdt.live',
          origin: UPSTREAM_ORIGIN,
          referer: `${UPSTREAM_ORIGIN}/`,
          'user-agent':
            'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
          accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        redirect: 'manual',
      });
      const ct = upstreamRes.headers.get('content-type') || '';
      if (upstreamRes.status !== 200 || !ct.includes('text/html')) {
        return null;
      }
      const rawHtml = await upstreamRes.text();
      const processed = processUpstreamHtml(rawHtml, true);
      cachedGuestHomeHtml = { html: processed, fetchedAt: Date.now() };
      void warmCriticalHomeAssets(rawHtml);
      return processed;
    } catch {
      return null;
    } finally {
      homeHtmlRefreshInFlight = null;
    }
  })();
  return homeHtmlRefreshInFlight;
}

async function warmCriticalHomeAssets(rawHtml: string): Promise<void> {
  const matches = [
    ...rawHtml.matchAll(/(?:src|href)="(\/(?:_next\/static\/chunks|brand)[^"]+)"/g),
  ].map((m) => m[1]);
  const uniqueAssets = [...new Set(matches)].slice(0, 32);
  await Promise.all(
    uniqueAssets.map(async (assetPath) => {
      if (getCachedAsset(assetPath)) return;
      try {
        const res = await fetch(new URL(assetPath, UPSTREAM_ORIGIN).toString(), {
          method: 'GET',
          headers: {
            host: '11xbdt.live',
            origin: UPSTREAM_ORIGIN,
            referer: `${UPSTREAM_ORIGIN}/`,
          },
        });
        if (res.status !== 200) return;
        const ct = res.headers.get('content-type') || '';
        if (!isCacheableStaticAsset(assetPath, ct)) return;
        const buf = Buffer.from(await res.arrayBuffer());
        const ttlMs = isImmutableNextAsset(assetPath) ? 24 * 60 * 60 * 1000 : 15 * 60 * 1000;
        const cc = isImmutableNextAsset(assetPath)
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=900, stale-while-revalidate=3600';
        setCachedAsset(assetPath, {
          status: 200,
          contentType: ct,
          cacheControl: cc,
          body: buf,
          expiresAt: Date.now() + ttlMs,
        });
      } catch {
        // Ignore background warm failures
      }
    })
  );
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') return true;
  const origin = String(req.headers.origin || '');
  const referer = String(req.headers.referer || '');
  if (origin.startsWith('https://') || referer.startsWith('https://')) return true;
  const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  if (reqHost && !/^(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?::\d+)?$/i.test(reqHost)) {
    return true;
  }
  return false;
}

function getProxyOrigin(req: Request, isSecure: boolean): string {
  const originHeader = String(req.headers.origin || '').trim();
  if (originHeader.startsWith('http://') || originHeader.startsWith('https://')) {
    try {
      return new URL(originHeader).origin;
    } catch {
      // Fall through to host header
    }
  }
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  if (!host) return UPSTREAM_ORIGIN;
  return `${isSecure ? 'https' : 'http'}://${host}`;
}

function hasAuthSessionCookie(cookieHeader: unknown): boolean {
  if (typeof cookieHeader !== 'string' || !cookieHeader) return false;
  const pairs = cookieHeader.split(';');
  for (const part of pairs) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const name = part.slice(0, eqIdx).trim().toLowerCase();
    if (!name || name.includes('csrf-token') || name.includes('callback-url')) continue;
    if (/(?:session|token|auth|jwt|sid|user)/.test(name)) {
      return true;
    }
  }
  return false;
}

function rewriteSetCookie(cookieHeader: string, isSecureRequest: boolean): string {
  let updated = cookieHeader.replace(/;\s*domain=[^;]+/gi, '');
  if (isSecureRequest) {
    if (!/;\s*secure\b/i.test(updated)) {
      updated += '; Secure';
    }
    if (/;\s*samesite=/i.test(updated)) {
      updated = updated.replace(/;\s*samesite=[^;]*/gi, '; SameSite=None');
    } else {
      updated += '; SameSite=None';
    }
  } else {
    updated = updated.replace(/;\s*secure\b/gi, '');
    updated = updated.replace(/;\s*samesite=none\b/gi, '; SameSite=Lax');
  }
  return updated;
}

async function proxyToUpstream(req: Request, res: Response, overrideUpstreamPath?: string) {
  try {
    const upstreamPath = overrideUpstreamPath ?? (req.originalUrl || '/');
    const targetUrl = new URL(upstreamPath, UPSTREAM_ORIGIN);
    if (targetUrl.origin !== UPSTREAM_ORIGIN) {
      res.status(400).send('Invalid request path');
      return;
    }

    const method = req.method.toUpperCase();
    const isReadMethod = method === 'GET' || method === 'HEAD';
    const isAuthRoute = upstreamPath.startsWith('/api/auth');
    const isApiRoute = upstreamPath.startsWith('/api/');
    const hasSessionCookie = hasAuthSessionCookie(req.headers.cookie);

    // Fast path 1: Guest /__proxy_home HTML stale-while-revalidate cache
    if (overrideUpstreamPath === '/' && isReadMethod && !hasSessionCookie && cachedGuestHomeHtml) {
      const age = Date.now() - cachedGuestHomeHtml.fetchedAt;
      if (age < HOME_HTML_STALE_MS) {
        if (age >= HOME_HTML_FRESH_MS) {
          void fetchAndWarmGuestHomeHtml();
        }
        res.status(200);
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.setHeader('cache-control', 'no-store, no-cache, must-revalidate');
        if (method === 'HEAD') {
          res.end();
        } else {
          res.send(cachedGuestHomeHtml.html);
        }
        return;
      }
    }

    // Fast path 2: In-memory LRU cache for immutable /_next/static/* and static images/fonts
    if (isReadMethod && !overrideUpstreamPath && !isApiRoute) {
      const cachedAsset = getCachedAsset(upstreamPath);
      if (cachedAsset) {
        res.status(cachedAsset.status);
        if (cachedAsset.contentType) res.setHeader('content-type', cachedAsset.contentType);
        res.setHeader('cache-control', cachedAsset.cacheControl);
        if (method === 'HEAD') {
          res.end();
        } else {
          res.send(cachedAsset.body);
        }
        return;
      }
    }

    const isSecure = isHttpsRequest(req);
    const proxyOrigin = getProxyOrigin(req, isSecure);

    const headers = new Headers();
    for (const [key, val] of Object.entries(req.headers)) {
      if (!val) continue;
      const lower = key.toLowerCase();
      if (
        lower === 'host' ||
        lower === 'connection' ||
        lower === 'upgrade' ||
        lower === 'keep-alive' ||
        lower === 'transfer-encoding' ||
        lower === 'content-length' ||
        lower === 'accept-encoding' ||
        lower === 'origin' ||
        lower === 'referer' ||
        lower === 'x-forwarded-host' ||
        lower === 'x-forwarded-proto' ||
        lower === 'x-forwarded-server' ||
        lower === 'forwarded' ||
        lower === 'if-none-match' ||
        lower === 'if-modified-since' ||
        lower === 'sec-fetch-dest' ||
        lower === 'sec-fetch-mode' ||
        lower === 'sec-fetch-site' ||
        lower === 'sec-fetch-user' ||
        lower === 'upgrade-insecure-requests'
      ) {
        continue;
      }
      headers.set(key, Array.isArray(val) ? val.join(', ') : val);
    }

    const rawReferer = String(req.headers.referer || '');
    const rewrittenReferer = rawReferer.startsWith(proxyOrigin)
      ? UPSTREAM_ORIGIN + rawReferer.slice(proxyOrigin.length)
      : UPSTREAM_ORIGIN + upstreamPath;

    headers.set('host', '11xbdt.live');
    headers.set('origin', UPSTREAM_ORIGIN);
    headers.set('referer', rewrittenReferer);
    headers.set('x-forwarded-proto', 'https');
    headers.set('x-forwarded-host', '11xbdt.live');

    const hasBody = !isReadMethod;
    let bodyPayload: BodyInit | undefined;
    if (hasBody && Buffer.isBuffer(req.body) && req.body.length > 0) {
      if (isAuthRoute && proxyOrigin !== UPSTREAM_ORIGIN) {
        const textBody = req.body.toString('utf8');
        const rewrittenBody = textBody
          .split(proxyOrigin)
          .join(UPSTREAM_ORIGIN)
          .split(encodeURIComponent(proxyOrigin))
          .join(encodeURIComponent(UPSTREAM_ORIGIN));
        bodyPayload = rewrittenBody;
      } else {
        bodyPayload = new Uint8Array(req.body);
      }
    }

    const upstreamRes = await fetch(targetUrl.toString(), {
      method: req.method,
      headers,
      body: bodyPayload,
      redirect: 'manual',
    });

    res.status(upstreamRes.status);

    upstreamRes.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (
        lower === 'content-encoding' ||
        lower === 'content-length' ||
        lower === 'transfer-encoding' ||
        lower === 'connection' ||
        lower === 'set-cookie' ||
        lower === 'x-frame-options' ||
        lower === 'content-security-policy' ||
        lower === 'content-security-policy-report-only'
      ) {
        return;
      }
      if (lower === 'location') {
        const rewritten = value.startsWith(UPSTREAM_ORIGIN)
          ? value.slice(UPSTREAM_ORIGIN.length) || '/'
          : value;
        res.setHeader('location', rewritten);
        return;
      }
      res.setHeader(key, value);
    });

    const setCookies =
      typeof upstreamRes.headers.getSetCookie === 'function'
        ? upstreamRes.headers.getSetCookie()
        : [];
    if (setCookies.length > 0) {
      res.setHeader(
        'set-cookie',
        setCookies.map((c) => rewriteSetCookie(c, isSecure))
      );
    }

    if (upstreamRes.status === 304) {
      res.status(304).end();
      return;
    }

    const contentType = upstreamRes.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      const rawHtml = await upstreamRes.text();
      const html = processUpstreamHtml(rawHtml, overrideUpstreamPath === '/');
      if (overrideUpstreamPath === '/' && upstreamRes.status === 200 && !hasSessionCookie) {
        cachedGuestHomeHtml = { html, fetchedAt: Date.now() };
        void warmCriticalHomeAssets(rawHtml);
      }
      res.setHeader('cache-control', 'no-store, no-cache, must-revalidate');
      res.send(html);
      return;
    }

    if (isAuthRoute && contentType.includes('application/json')) {
      const rawJson = await upstreamRes.text();
      const rewrittenJson =
        proxyOrigin !== UPSTREAM_ORIGIN
          ? rawJson
              .split(UPSTREAM_ORIGIN)
              .join(proxyOrigin)
              .split(encodeURIComponent(UPSTREAM_ORIGIN))
              .join(encodeURIComponent(proxyOrigin))
          : rawJson;
      res.setHeader('cache-control', 'no-store, no-cache, must-revalidate');
      res.send(rewrittenJson);
      return;
    }

    const buf = Buffer.from(await upstreamRes.arrayBuffer());
    if (
      isReadMethod &&
      !overrideUpstreamPath &&
      !isApiRoute &&
      upstreamRes.status === 200 &&
      setCookies.length === 0 &&
      isCacheableStaticAsset(upstreamPath, contentType)
    ) {
      const ttlMs = isImmutableNextAsset(upstreamPath) ? 24 * 60 * 60 * 1000 : 15 * 60 * 1000;
      const cc = isImmutableNextAsset(upstreamPath)
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=900, stale-while-revalidate=3600';
      res.setHeader('cache-control', cc);
      setCachedAsset(upstreamPath, {
        status: 200,
        contentType,
        cacheControl: cc,
        body: buf,
        expiresAt: Date.now() + ttlMs,
      });
    }
    res.send(buf);
  } catch (err) {
    console.error('Upstream proxy error:', err);
    res.status(502).send('Upstream service temporarily unavailable');
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  let vite: ViteDevServer | null = null;
  if (!IS_PROD) {
    process.env.DISABLE_HMR = 'true';
    vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'custom',
    });
  }

  const rawBodyParser = express.raw({ type: '*/*', limit: '10mb' });

  // Health check used by Home.tsx to detect reverse-proxy mode
  app.get('/__proxy_health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ proxied: true });
  });

  // Server-cached public settings & referral codes (reduces Firestore reads by 99% across visitors)
  app.get('/api/public-settings', async (_req: Request, res: Response) => {
    const [paymentSettings, referralCodes] = await Promise.all([
      fetchPaymentSettingsFromFirestore(),
      getCachedReferralCodesList(),
    ]);
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    res.json({
      paymentSettings,
      referralCodes,
    });
  });

  const resolveAllowedNtfyUrl = (rawUrl: string): string | null => {
    try {
      const parsed = new URL(rawUrl || 'https://ntfy.sh');
      if (parsed.protocol !== 'https:') return null;
      const host = parsed.hostname.toLowerCase();
      if (
        !host ||
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '::1' ||
        host.endsWith('.local') ||
        host.endsWith('.internal') ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
        /^169\.254\./.test(host)
      ) {
        return null;
      }
      return parsed.origin + parsed.pathname.replace(/\/+$/, '');
    } catch {
      return null;
    }
  };

  app.post('/api/ntfy-send', express.json({ limit: '64kb' }), async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, any>;
      const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
      if (!topic || topic.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(topic)) {
        res.status(400).json({ success: false, message: 'Invalid ntfy topic' });
        return;
      }
      const targetServer = resolveAllowedNtfyUrl(body.serverUrl || 'https://ntfy.sh');
      if (!targetServer) {
        res.status(400).json({ success: false, message: 'Invalid ntfy server URL' });
        return;
      }
      const payload = {
        topic,
        title: typeof body.title === 'string' ? body.title.slice(0, 200) : '',
        message: typeof body.message === 'string' ? body.message.slice(0, 4000) : '',
        priority: [1, 2, 3, 4, 5].includes(body.priority) ? body.priority : 4,
        ...(Array.isArray(body.tags) ? { tags: body.tags.slice(0, 8) } : {}),
        ...(Array.isArray(body.actions) && body.actions.length > 0
          ? { actions: body.actions.slice(0, 3) }
          : {}),
      };
      const rawToken = typeof body.authToken === 'string' ? body.authToken.trim().replace(/\s+/g, '') : '';
      const authToken =
        rawToken && rawToken.length <= 256 && /^[A-Za-z0-9._~+/=-]+$/.test(rawToken)
          ? rawToken
          : '';
      const upstreamHeaders: Record<string, string> = {
        'content-type': 'application/json',
        ...(authToken ? { authorization: `Bearer ${authToken}` } : {}),
      };
      const payloadJson = JSON.stringify(payload);
      let upstream: globalThis.Response | null = null;
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          upstream = await fetch(targetServer, {
            method: 'POST',
            headers: upstreamHeaders,
            body: payloadJson,
          });
          if (upstream.ok || (upstream.status !== 429 && upstream.status < 500)) {
            break;
          }
        } catch (fetchErr) {
          lastErr = fetchErr;
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 300));
        }
      }
      if (!upstream) {
        throw lastErr instanceof Error ? lastErr : new Error('ntfy upstream unreachable');
      }
      if (upstream.ok) {
        res.setHeader('Cache-Control', 'no-store');
        res.json({ success: true });
        return;
      }
      const errText = await upstream.text().catch(() => '');
      res.setHeader('Cache-Control', 'no-store');
      res.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502).json({
        success: false,
        message: errText || `HTTP ${upstream.status}`,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err?.message || 'ntfy relay error' });
    }
  });

  app.post('/api/invalidate-public-settings', (_req: Request, res: Response) => {
    paymentSettingsFetchedAt = 0;
    paymentSettingsBackoffUntil = 0;
    referralCodesFetchedAt = 0;
    referralCodesBackoffUntil = 0;
    res.json({ ok: true });
  });

  // Self-destroying service worker cleanup so any old Workbox SW stops hijacking /
  const swKillSwitch = `
    self.addEventListener('install', function () { self.skipWaiting(); });
    self.addEventListener('activate', function (event) {
      event.waitUntil((async function () {
        try {
          var keys = await caches.keys();
          await Promise.all(keys.map(function (k) { return caches.delete(k); }));
        } catch (_) {}
        try { await self.registration.unregister(); } catch (_) {}
        try {
          var clients = await self.clients.matchAll({ type: 'window' });
          for (var i = 0; i < clients.length; i++) {
            clients[i].navigate(clients[i].url);
          }
        } catch (_) {}
      })());
    });
  `;

  app.get(['/sw.js', '/dev-dist/sw.js'], (_req: Request, res: Response) => {
    res
      .status(200)
      .setHeader('Content-Type', 'application/javascript; charset=utf-8')
      .setHeader('Service-Worker-Allowed', '/')
      .setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
      .setHeader('Clear-Site-Data', '"cache"')
      .send(swKillSwitch);
  });

  app.get('/registerSW.js', (_req: Request, res: Response) => {
    res
      .status(200)
      .setHeader('Content-Type', 'application/javascript; charset=utf-8')
      .setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
      .setHeader('Clear-Site-Data', '"cache"')
      .send('');
  });

  app.use(async (req: Request, res: Response, next: NextFunction) => {
    const reqPath = req.path;

    try {
      // 1. Vite dev internals (HMR disabled, modules, React transforms)
      if (!IS_PROD && vite && reqPath === '/@vite/client') {
        const transformed = await vite.transformRequest('/@vite/client');
        if (transformed?.code) {
          const safeCode = transformed.code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket disabled */'
            )
            .replace(
              'throw new Error("send was called before connect");',
              'return;'
            )
            .replace(
              'throw new Error("invoke was called before connect");',
              'return;'
            );
          res
            .status(200)
            .setHeader('Content-Type', 'application/javascript; charset=utf-8')
            .send(safeCode);
          return;
        }
      }
      if (!IS_PROD && vite && isViteInternalRoute(req)) {
        return vite.middlewares(req, res, next);
      }

      // 2. Local static assets (dist/ or public/) — serves /assets/aistudio/*, /pwa-*, etc.
      const localFile = findLocalStaticFile(reqPath);
      if (localFile) {
        return res.sendFile(localFile);
      }

      // 3. Dedicated same-origin proxy endpoint for the live 11xbdt.live homepage iframe
      if (reqPath === '/__proxy_home') {
        return rawBodyParser(req, res, () => {
          void proxyToUpstream(req, res, '/');
        });
      }

      // 4. Local React SPA routes (/, /admin, /register, /deposit, /withdraw, /status, policies)
      // Always pass Next.js App Router RSC/Server-Action requests through to upstream 11xbdt.live
      const isNextRscOrAction =
        req.headers['rsc'] === '1' ||
        '_rsc' in req.query ||
        'next-router-state-tree' in req.headers ||
        'next-action' in req.headers;

      const isLocalOrRefRoute =
        !isNextRscOrAction &&
        (isLocalSpaRoute(reqPath) || (await isReferralShortRoute(reqPath)));

      if (isLocalOrRefRoute) {
        if (!IS_PROD && vite) {
          const templatePath = path.join(__dirname, 'index.html');
          let html = fs.readFileSync(templatePath, 'utf-8');
          html = await vite.transformIndexHtml(req.originalUrl, html);
          html = injectSpaProxyFlag(html);
          res
            .status(200)
            .setHeader('Content-Type', 'text/html')
            .setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
            .send(html);
          return;
        }
        const distIndex = path.join(__dirname, 'dist', 'index.html');
        if (fs.existsSync(distIndex)) {
          const html = injectSpaProxyFlag(fs.readFileSync(distIndex, 'utf-8'));
          res
            .status(200)
            .setHeader('Content-Type', 'text/html')
            .setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
            .send(html);
          return;
        }
      }

      // 5. Everything else (/login, /user/*, /_next/*, /brand/*, /assets/images/*, /api/*) proxies to 11xbdt.live
      return rawBodyParser(req, res, () => {
        void proxyToUpstream(req, res);
      });
    } catch (err) {
      next(err);
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT} (prod=${IS_PROD})`);
    setTimeout(() => {
      void fetchAndWarmGuestHomeHtml();
    }, 250);
  });
}

void startServer();
