import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initFirebaseDatabase } from './lib/firebase';
import './index.css';

if (typeof window !== 'undefined' && window.name === 'xyz-live-frame' && window.location.pathname === '/') {
  window.location.replace('/__proxy_home' + window.location.search + window.location.hash);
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

async function startApp() {
  void initFirebaseDatabase();
  const { default: App } = await import('./App.tsx');

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

void startApp();
