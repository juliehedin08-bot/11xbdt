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
    .then((regs) => Promise.all(regs.map((r) => r.unregister())))
    .catch(() => {});
  if ('caches' in window) {
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .catch(() => {});
  }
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
