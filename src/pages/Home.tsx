import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mic } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { DepositPiggyIcon, WithdrawCashIcon } from '../components/common/NavActionIcons';

const DEFAULT_NEWS_TEXT =
  'দীর্ঘ সময়ের জন্য বিশ্বাস যোগ্য সাইট 11xbdt.live ✅ দ্রুত ও নিরাপদ ডিপোজিট এবং উইথড্র সেবা ২৪/৭ চালু রয়েছে • যেকোনো সহায়তার জন্য অফিসিয়াল হোয়াটসঅ্যাপ সাপোর্টে যোগাযোগ করুন।';

interface OverlayRect {
  visible: boolean;
  left: number;
  top: number;
  width: number;
  height: number;
  clipTop: number;
}

const HIDDEN_RECT: OverlayRect = {
  visible: false,
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  clipTop: 0,
};

function getUnstyledIframeScrollbarWidth(): number {
  if (typeof document === 'undefined' || !document.body) return 0;
  try {
    const probe = document.createElement('iframe');
    probe.style.position = 'fixed';
    probe.style.top = '-9999px';
    probe.style.left = '-9999px';
    probe.style.width = '120px';
    probe.style.height = '120px';
    probe.style.border = '0';
    probe.style.visibility = 'hidden';
    probe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(probe);

    let width = 0;
    const doc = probe.contentDocument;
    if (doc) {
      doc.open();
      doc.write(
        '<!doctype html><html><body style="margin:0;padding:0;overflow-y:scroll;"><div style="height:300px;"></div></body></html>'
      );
      doc.close();
      width = Math.max(0, 120 - doc.documentElement.clientWidth);
    }
    probe.remove();
    return width;
  } catch {
    return 0;
  }
}

function setStyleIfChanged(el: HTMLElement | null, prop: keyof CSSStyleDeclaration, val: string) {
  if (!el) return;
  if ((el.style[prop] as string) !== val) {
    (el.style as unknown as Record<string, string>)[prop as string] = val;
  }
}

function applyRectToElement(
  el: HTMLElement | null,
  rect: OverlayRect,
  displayMode: 'inline-flex' | 'flex'
) {
  if (!el) return;
  if (!rect.visible) {
    setStyleIfChanged(el, 'display', 'none');
    return;
  }
  setStyleIfChanged(el, 'left', `${rect.left}px`);
  setStyleIfChanged(el, 'top', `${rect.top}px`);
  setStyleIfChanged(el, 'width', `${rect.width}px`);
  setStyleIfChanged(el, 'height', `${rect.height}px`);
  setStyleIfChanged(
    el,
    'clipPath',
    rect.clipTop > 0 ? `inset(${rect.clipTop}px 0 0 0)` : 'none'
  );
  setStyleIfChanged(el, 'display', displayMode);
}

function isTargetExposedInFrame(
  doc: Document,
  win: Window,
  targetEl: Element,
  rect: DOMRect,
  minTop: number
): boolean {
  const cx = Math.round(rect.left + rect.width / 2);
  const safeTop = Math.max(rect.top, minTop);
  const cy = Math.round(safeTop + Math.max(1, (rect.bottom - safeTop) / 2));
  if (cx < 0 || cy < 0 || cx >= win.innerWidth || cy >= win.innerHeight) {
    return false;
  }
  const hit = doc.elementFromPoint(cx, cy);
  if (!hit) return false;
  return hit === targetEl || targetEl.contains(hit);
}

function measureTargetRect(
  doc: Document,
  win: Window,
  frameRect: DOMRect,
  targetEl: Element | null | undefined,
  minTop: number
): OverlayRect {
  if (!targetEl || !targetEl.isConnected) return HIDDEN_RECT;
  const rect = targetEl.getBoundingClientRect();
  if (
    rect.width < 10 ||
    rect.height < 10 ||
    rect.bottom <= minTop + 1 ||
    rect.top >= win.innerHeight ||
    !isTargetExposedInFrame(doc, win, targetEl, rect, minTop)
  ) {
    return HIDDEN_RECT;
  }
  return {
    visible: true,
    left: frameRect.left + rect.left,
    top: frameRect.top + rect.top,
    width: rect.width,
    height: rect.height,
    clipTop: minTop > rect.top ? minTop - rect.top : 0,
  };
}

const UPSTREAM_SITE_ORIGIN = 'https://11xbdt.live';

function isLiveUpstreamPath(reqPath: string): boolean {
  if (!reqPath) return false;
  const p = reqPath.toLowerCase();
  return (
    p === '/user/sports/live-matches' ||
    p.startsWith('/user/sports/live-matches/') ||
    p === '/user/sports/in-play' ||
    p.startsWith('/user/sports/in-play/') ||
    p === '/user/sports/inplay' ||
    p.startsWith('/user/sports/inplay/') ||
    p === '/user/sports/match-odds' ||
    p.startsWith('/user/sports/match-odds/') ||
    p === '/user/sports/match' ||
    p.startsWith('/user/sports/match/') ||
    p === '/user/sports/live' ||
    p.startsWith('/user/sports/live/')
  );
}

function redirectTopToLiveUpstream(pathAndSearch: string) {
  const safePath =
    pathAndSearch && pathAndSearch.startsWith('/')
      ? pathAndSearch
      : '/user/sports/live-matches';
  const targetUrl = `${UPSTREAM_SITE_ORIGIN}${safePath}`;
  try {
    (window.top || window).location.href = targetUrl;
  } catch {
    window.location.href = targetUrl;
  }
}

export default function Home() {
  const { paymentSettings } = useAppContext();
  const tickerText = paymentSettings.newsTickerText?.trim() || DEFAULT_NEWS_TEXT;

  const [useSameOriginProxy, setUseSameOriginProxy] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(
      (window as Window & { __XYZ_PROXY_ACTIVE__?: boolean }).__XYZ_PROXY_ACTIVE__
    );
  });

  const [scrollbarWidth, setScrollbarWidth] = useState<number>(0);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const signupRef = useRef<HTMLAnchorElement | null>(null);
  const newsRef = useRef<HTMLDivElement | null>(null);
  const depositRef = useRef<HTMLAnchorElement | null>(null);
  const withdrawRef = useRef<HTMLAnchorElement | null>(null);
  const supportRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (useSameOriginProxy) return;
    let active = true;
    const probe = async () => {
      try {
        const res = await fetch('/__proxy_health', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (active && data && data.proxied === true) {
            (window as Window & { __XYZ_PROXY_ACTIVE__?: boolean }).__XYZ_PROXY_ACTIVE__ = true;
            setUseSameOriginProxy(true);
            return;
          }
        }
      } catch {
        // Fallback to direct PHP endpoint check
      }
      try {
        const phpRes = await fetch('/__proxy.php?__xyz_mode=health', { cache: 'no-store' });
        if (phpRes.ok) {
          const data = await phpRes.json().catch(() => null);
          if (active && data && data.proxied === true) {
            (window as Window & { __XYZ_PROXY_ACTIVE__?: boolean }).__XYZ_PROXY_ACTIVE__ = true;
            setUseSameOriginProxy(true);
          }
        }
      } catch {
        // Proxy endpoint unavailable on pure static host
      }
    };
    void probe();
    return () => {
      active = false;
    };
  }, [useSameOriginProxy]);

  useEffect(() => {
    if (useSameOriginProxy) return;
    const sync = () => setScrollbarWidth(getUnstyledIframeScrollbarWidth());
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [useSameOriginProxy]);

  useEffect(() => {
    if (!useSameOriginProxy) return;

    let rafId = 0;
    let observer: MutationObserver | null = null;
    let attachedWin: Window | null = null;
    let attachedDoc: Document | null = null;

    const hideAll = () => {
      applyRectToElement(signupRef.current, HIDDEN_RECT, 'inline-flex');
      applyRectToElement(newsRef.current, HIDDEN_RECT, 'flex');
      applyRectToElement(depositRef.current, HIDDEN_RECT, 'flex');
      applyRectToElement(withdrawRef.current, HIDDEN_RECT, 'flex');
      applyRectToElement(supportRef.current, HIDDEN_RECT, 'flex');
    };

    const syncPositions = () => {
      if (document.hidden) return;
      const iframe = iframeRef.current;
      if (!iframe) return;

      let win: Window | null = null;
      let doc: Document | null = null;
      try {
        win = iframe.contentWindow;
        doc = iframe.contentDocument;
      } catch {
        return;
      }
      if (!win || !doc || !doc.body) {
        hideAll();
        return;
      }

      attachFrameListeners(win, doc);

      const path = win.location.pathname || '/';
      if (isLiveUpstreamPath(path)) {
        hideAll();
        redirectTopToLiveUpstream(`${path}${win.location.search || ''}`);
        return;
      }

      const isLoginPath = path === '/login' || path.startsWith('/login/');
      if (isLoginPath) {
        hideAll();
        return;
      }

      const loginEl = doc.querySelector('[class*="login-module"]');
      if (loginEl && loginEl.getBoundingClientRect().height > 100) {
        hideAll();
        return;
      }

      const innerFrames = doc.querySelectorAll('iframe');
      for (let i = 0; i < innerFrames.length; i++) {
        const r = innerFrames[i].getBoundingClientRect();
        if (r.width >= win.innerWidth * 0.75 && r.height >= win.innerHeight * 0.65) {
          hideAll();
          return;
        }
      }

      const headerEl = doc.querySelector('header[class*="TopNav-module"]');
      const frameRect = iframe.getBoundingClientRect();
      const headerBottom = headerEl ? Math.max(0, headerEl.getBoundingClientRect().bottom) : 0;

      const signupTarget = doc.querySelector(
        'header[class*="TopNav-module"] a[class*="guestSignup"]'
      );
      const newsTarget = doc.querySelector('[class*="NewsBar-module__"][class*="__box"]');
      const navGrid = doc.querySelector(
        'nav[class*="BottomNav-module"] [class*="BottomNav-module"][class*="__grid"]'
      );
      const sportsTarget = navGrid?.children?.[1] ?? null;
      const multiTarget = navGrid?.children?.[4] ?? null;
      const sabaTarget = doc.querySelector('a[class*="SabasButton-module"]');

      applyRectToElement(
        signupRef.current,
        measureTargetRect(doc, win, frameRect, signupTarget, 0),
        'inline-flex'
      );
      applyRectToElement(
        newsRef.current,
        measureTargetRect(doc, win, frameRect, newsTarget, headerBottom),
        'flex'
      );
      applyRectToElement(
        depositRef.current,
        measureTargetRect(doc, win, frameRect, sportsTarget, 0),
        'flex'
      );
      applyRectToElement(
        withdrawRef.current,
        measureTargetRect(doc, win, frameRect, multiTarget, 0),
        'flex'
      );

      const sabaRect = measureTargetRect(doc, win, frameRect, sabaTarget, headerBottom);
      if (sabaRect.visible) {
        const size = Math.min(58, Math.max(46, Math.round(sabaRect.width - 8)));
        const supportTop = sabaRect.top - size - 8;
        if (supportTop >= frameRect.top + headerBottom + 4) {
          applyRectToElement(
            supportRef.current,
            {
              visible: true,
              left: sabaRect.left + (sabaRect.width - size) / 2,
              top: supportTop,
              width: size,
              height: size,
              clipTop: 0,
            },
            'flex'
          );
          try {
            const sabaAnimTarget = sabaTarget?.querySelector('img') ?? sabaTarget;
            const sabaAnim = sabaAnimTarget?.getAnimations?.()[0];
            const supAnim = supportRef.current?.getAnimations?.()[0];
            if (
              sabaAnim &&
              supAnim &&
              typeof sabaAnim.currentTime === 'number' &&
              typeof supAnim.currentTime === 'number' &&
              Math.abs(supAnim.currentTime - sabaAnim.currentTime) > 35
            ) {
              supAnim.currentTime = sabaAnim.currentTime;
            }
          } catch {
            // Ignore browsers without getAnimations
          }
        } else {
          applyRectToElement(supportRef.current, HIDDEN_RECT, 'flex');
        }
      } else {
        applyRectToElement(supportRef.current, HIDDEN_RECT, 'flex');
      }
    };

    const scheduleSync = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncPositions();
      });
    };

    let attachedClickHandler: ((ev: MouseEvent) => void) | null = null;

    const detachFrameListeners = () => {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (attachedDoc && attachedClickHandler) {
        try {
          attachedDoc.removeEventListener('click', attachedClickHandler, true);
        } catch {
          // Ignore detached cross-origin documents
        }
      }
      attachedClickHandler = null;
      if (attachedWin) {
        try {
          attachedWin.removeEventListener('scroll', scheduleSync);
          attachedWin.removeEventListener('resize', scheduleSync);
          attachedWin.removeEventListener('popstate', syncPositions);
          attachedWin.removeEventListener('hashchange', syncPositions);
        } catch {
          // Ignore detached cross-origin windows
        }
      }
      attachedWin = null;
      attachedDoc = null;
    };

    const attachFrameListeners = (win: Window, doc: Document) => {
      if (attachedWin === win && attachedDoc === doc) return;
      detachFrameListeners();
      attachedWin = win;
      attachedDoc = doc;

      try {
        attachedClickHandler = (ev: MouseEvent) => {
          const rawTarget = ev.target as Node | null;
          if (!rawTarget) return;
          const el = rawTarget.nodeType === 1 ? (rawTarget as Element) : rawTarget.parentElement;
          if (!el) return;

          const tvTrigger = el.closest('[class*="TopNav-module"][class*="__tvSlot"], button.tv-btn');
          if (tvTrigger) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === 'function') {
              ev.stopImmediatePropagation();
            }
            const anchor = tvTrigger.closest('a[href]');
            let tvPath = '/user/sports/live-matches';
            if (anchor) {
              try {
                const parsed = new URL(anchor.getAttribute('href') || '', win.location.href);
                if (parsed.pathname && parsed.pathname !== '/') {
                  tvPath = `${parsed.pathname}${parsed.search}`;
                }
              } catch {
                // Keep default live-matches path
              }
            } else if (win.location.pathname && win.location.pathname.startsWith('/user/sports')) {
              tvPath = `${win.location.pathname}${win.location.search || ''}`;
            }
            redirectTopToLiveUpstream(tvPath);
            return;
          }

          const sportsCard = el.closest('[class*="SportsCards-module"]');
          if (sportsCard) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === 'function') {
              ev.stopImmediatePropagation();
            }
            const cardLink =
              el.closest('a[href]') ||
              sportsCard.closest('a[href]') ||
              sportsCard.querySelector('a[href]');
            let cardPath = '/user/sports/live-matches';
            if (cardLink) {
              try {
                const parsed = new URL(cardLink.getAttribute('href') || '', win.location.href);
                if (parsed.pathname && parsed.pathname !== '/') {
                  cardPath = `${parsed.pathname}${parsed.search}`;
                }
              } catch {
                // Keep default live-matches path
              }
            }
            redirectTopToLiveUpstream(cardPath);
            return;
          }

          const linkEl = el.closest('a[href]');
          if (linkEl) {
            const rawHref = linkEl.getAttribute('href') || '';
            if (rawHref && rawHref !== '#' && !rawHref.startsWith('javascript:')) {
              try {
                const parsed = new URL(rawHref, win.location.href);
                if (
                  (parsed.origin === win.location.origin || parsed.origin === UPSTREAM_SITE_ORIGIN) &&
                  isLiveUpstreamPath(parsed.pathname)
                ) {
                  ev.preventDefault();
                  ev.stopPropagation();
                  if (typeof ev.stopImmediatePropagation === 'function') {
                    ev.stopImmediatePropagation();
                  }
                  redirectTopToLiveUpstream(`${parsed.pathname}${parsed.search}`);
                }
              } catch {
                // Ignore malformed href
              }
            }
          }
        };
        doc.addEventListener('click', attachedClickHandler, true);

        win.addEventListener('scroll', scheduleSync, { passive: true });
        win.addEventListener('resize', scheduleSync, { passive: true });
        win.addEventListener('popstate', syncPositions);
        win.addEventListener('hashchange', syncPositions);

        const winAny = win as Window & { __xyzHistoryHooked?: boolean };
        if (!winAny.__xyzHistoryHooked) {
          winAny.__xyzHistoryHooked = true;
          (['pushState', 'replaceState'] as const).forEach((method) => {
            const orig = win.history[method];
            if (typeof orig === 'function') {
              win.history[method] = function (
                this: History,
                ...args: Parameters<History['pushState']>
              ) {
                const nextUrl = args[2];
                if (typeof nextUrl === 'string' && nextUrl) {
                  try {
                    const parsed = new URL(nextUrl, win.location.href);
                    if (isLiveUpstreamPath(parsed.pathname)) {
                      redirectTopToLiveUpstream(`${parsed.pathname}${parsed.search}`);
                      return;
                    }
                  } catch {
                    // Fall through to default push/replace
                  }
                }
                const ret = orig.apply(this, args);
                if (isLiveUpstreamPath(win.location.pathname)) {
                  redirectTopToLiveUpstream(`${win.location.pathname}${win.location.search || ''}`);
                  return ret;
                }
                syncPositions();
                scheduleSync();
                return ret;
              };
            }
          });
        }

        observer = new MutationObserver(scheduleSync);
        observer.observe(doc.body || doc.documentElement, {
          childList: true,
          subtree: true,
        });
      } catch {
        // Ignore if frame navigated cross-origin
      }
    };

    const handleFrameLoad = () => {
      syncPositions();
      window.setTimeout(syncPositions, 150);
      window.setTimeout(syncPositions, 500);
    };

    const iframeEl = iframeRef.current;
    iframeEl?.addEventListener('load', handleFrameLoad);
    window.addEventListener('resize', scheduleSync, { passive: true });

    syncPositions();
    const intervalId = window.setInterval(syncPositions, 750);

    return () => {
      window.clearInterval(intervalId);
      if (rafId) window.cancelAnimationFrame(rafId);
      iframeEl?.removeEventListener('load', handleFrameLoad);
      window.removeEventListener('resize', scheduleSync);
      detachFrameListeners();
    };
  }, [useSameOriginProxy]);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-white">
      <iframe
        ref={iframeRef}
        name="xyz-live-frame"
        src={useSameOriginProxy ? '/__proxy_home' : 'https://11xbdt.live/'}
        title="11xbdt.live"
        className="w-full h-full border-0 block"
        allow="autoplay; fullscreen; clipboard-write"
      />

      {useSameOriginProxy ? (
        <>
          <Link
            ref={signupRef}
            to="/register"
            style={{
              display: 'none',
              background: 'linear-gradient(-180deg, #666666 0%, #333333 100%)',
            }}
            className="fixed z-[1001] rounded-[4px] border border-black text-white text-[13.5px] font-bold items-center justify-center no-underline select-none hover:brightness-110 active:scale-[0.98] transition-[filter]"
          >
            Sign up
          </Link>

          <div
            ref={newsRef}
            style={{ display: 'none' }}
            className="fixed z-[999] bg-[#26313f] text-white items-center overflow-hidden select-none"
          >
            <div className="relative h-full bg-[#26313f] pl-[10px] pr-[16px] flex items-center gap-[6px] shrink-0 z-10 text-[13px] font-bold">
              <Mic className="w-[14px] h-[14px] text-slate-200 shrink-0" strokeWidth={2} />
              <span>News</span>
              <svg
                viewBox="0 0 12 32"
                className="absolute right-[-1px] top-0 h-full w-[12px] text-[#415769] pointer-events-none"
                preserveAspectRatio="none"
                fill="none"
                aria-hidden="true"
              >
                <path d="M1 0 L10 16 L1 32" stroke="currentColor" strokeWidth="1.25" />
              </svg>
            </div>

            <div className="flex-1 h-full pl-[6px] overflow-hidden flex items-center text-[13px] font-semibold">
              <div className="animate-ticker flex items-center whitespace-nowrap text-white">
                <span className="pr-16">{tickerText}</span>
                <span className="pr-16" aria-hidden="true">
                  {tickerText}
                </span>
              </div>
            </div>
          </div>

          <Link
            ref={depositRef}
            to="/deposit"
            style={{ display: 'none' }}
            className="fixed z-[41] flex-col items-center justify-center gap-[2px] py-[6px] bg-[#148035] text-white no-underline hover:brightness-110 active:brightness-95 transition-[filter] select-none"
          >
            <span className="h-[24px] flex items-center justify-center">
              <DepositPiggyIcon />
            </span>
            <span className="text-[10px] leading-[10px] font-normal whitespace-nowrap">
              Deposit
            </span>
          </Link>

          <Link
            ref={withdrawRef}
            to="/withdraw"
            style={{ display: 'none' }}
            className="fixed z-[41] flex-col items-center justify-center gap-[2px] py-[6px] bg-[#801436] text-white no-underline hover:brightness-110 active:brightness-95 transition-[filter] select-none"
          >
            <span className="h-[24px] flex items-center justify-center">
              <WithdrawCashIcon />
            </span>
            <span className="text-[10px] leading-[10px] font-normal whitespace-nowrap">
              Withdraw
            </span>
          </Link>

          <Link
            ref={supportRef}
            to="/contact"
            aria-label="24/7 Customer Support"
            style={{ display: 'none' }}
            className="animate-saba-bob fixed z-[46] rounded-full overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.45)] ring-1 ring-amber-400/70 hover:brightness-110 transition-[filter] select-none bg-[#8d1700]"
          >
            <img
              src="/assets/aistudio/depositphotos_164251754-stock-illustration-247-support-customer-care-team_88e665b2.jpg"
              alt="24/7 Support"
              className="w-full h-full object-cover object-[50%_48%] scale-[1.16] pointer-events-none"
              draggable={false}
            />
          </Link>
        </>
      ) : (
        <div
          style={{ right: `${scrollbarWidth}px` }}
          className="fixed top-0 bottom-0 left-0 pointer-events-none z-50 flex justify-center"
        >
          <div className="relative w-full max-w-[575px] h-full pointer-events-none">
            <Link
              to="/register"
              style={{
                background: 'linear-gradient(-180deg, #666666 0%, #333333 100%)',
              }}
              className="pointer-events-auto absolute top-[8.5px] right-[116px] w-[100px] h-[35px] rounded-[4px] border border-black text-white text-[13.5px] font-bold inline-flex items-center justify-center no-underline select-none hover:brightness-110 active:scale-[0.98] transition-all"
            >
              Sign up
            </Link>

            <div className="pointer-events-auto absolute top-[52px] left-0 right-0 h-[30px] bg-[#26313f] text-white flex items-center overflow-hidden select-none">
              <div className="relative h-full bg-[#26313f] pl-[10px] pr-[16px] flex items-center gap-[6px] shrink-0 z-10 text-[13px] font-bold">
                <Mic className="w-[14px] h-[14px] text-slate-200 shrink-0" strokeWidth={2} />
                <span>News</span>
                <svg
                  viewBox="0 0 12 32"
                  className="absolute right-[-1px] top-0 h-full w-[12px] text-[#415769] pointer-events-none"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M1 0 L10 16 L1 32" stroke="currentColor" strokeWidth="1.25" />
                </svg>
              </div>

              <div className="flex-1 h-full pl-[6px] overflow-hidden flex items-center text-[13px] font-semibold">
                <div className="animate-ticker flex items-center whitespace-nowrap text-white">
                  <span className="pr-16">{tickerText}</span>
                  <span className="pr-16" aria-hidden="true">
                    {tickerText}
                  </span>
                </div>
              </div>
            </div>

            <Link
              to="/contact"
              aria-label="24/7 Customer Support"
              className="animate-saba-bob pointer-events-auto absolute bottom-[154px] right-[12px] w-[58px] h-[58px] rounded-full overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.45)] ring-1 ring-amber-400/70 hover:brightness-110 transition-[filter] select-none bg-[#8d1700]"
            >
              <img
                src="/assets/aistudio/depositphotos_164251754-stock-illustration-247-support-customer-care-team_88e665b2.jpg"
                alt="24/7 Support"
                className="w-full h-full object-cover object-[50%_48%] scale-[1.16] pointer-events-none"
                draggable={false}
              />
            </Link>

            <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[59px] grid grid-cols-6">
              <div className="pointer-events-none" />
              <Link
                to="/deposit"
                className="pointer-events-auto h-full flex flex-col items-center justify-center gap-[2px] py-[6px] bg-[#148035] text-white no-underline hover:brightness-110 active:brightness-95 transition-all select-none"
              >
                <span className="h-[24px] flex items-center justify-center">
                  <DepositPiggyIcon />
                </span>
                <span className="text-[10px] leading-[10px] font-normal whitespace-nowrap">
                  Deposit
                </span>
              </Link>
              <div className="pointer-events-none" />
              <div className="pointer-events-none" />
              <Link
                to="/withdraw"
                className="pointer-events-auto h-full flex flex-col items-center justify-center gap-[2px] py-[6px] bg-[#801436] text-white no-underline hover:brightness-110 active:brightness-95 transition-all select-none"
              >
                <span className="h-[24px] flex items-center justify-center">
                  <WithdrawCashIcon />
                </span>
                <span className="text-[10px] leading-[10px] font-normal whitespace-nowrap">
                  Withdraw
                </span>
              </Link>
              <div className="pointer-events-none" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
