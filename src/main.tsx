import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { initFirebaseDatabase } from './lib/firebase';
import './index.css';

function shouldRedirectProxyFrame(): boolean {
  if (typeof window !== 'undefined' && window.name === 'xyz-live-frame' && window.location.pathname === '/') {
    window.location.replace('/__proxy_home' + window.location.search + window.location.hash);
    return true;
  }
  return false;
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then(async (regs) => {
      const hadSw = regs.length > 0;
      await Promise.all(regs.map((r) => r.unregister()));
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if (hadSw) {
        try {
          if (sessionStorage.getItem('sw_cleanup_reloaded') !== '1') {
            sessionStorage.setItem('sw_cleanup_reloaded', '1');
            window.location.reload();
          }
        } catch {
          // Ignore storage restrictions
        }
      }
    })
    .catch(() => {});
}

if (!shouldRedirectProxyFrame()) {
  void initFirebaseDatabase();

  const rootEl = document.getElementById('root');
  if (rootEl) {
    createRoot(rootEl).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  }
}
