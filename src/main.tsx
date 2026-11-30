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
  const isHomeRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/' || window.location.pathname === '/index.html');

  const appModulePromise = import('./App.tsx');

  if (isHomeRoute) {
    void initFirebaseDatabase()
      .then((info) => {
        if (info.source === 'domain_registry' && info.mode === 'custom' && typeof window !== 'undefined') {
          const marker = sessionStorage.getItem('mbdt_db_sync_reload');
          if (info.updatedAt && marker !== info.updatedAt) {
            sessionStorage.setItem('mbdt_db_sync_reload', info.updatedAt);
            window.location.reload();
          }
        }
      })
      .catch((err) => {
        console.warn('Database initialization notice:', err);
      });
  } else {
    try {
      await initFirebaseDatabase();
    } catch (err) {
      console.warn('Database initialization notice:', err);
    }
  }

  const { default: App } = await appModulePromise;

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

void startApp();
