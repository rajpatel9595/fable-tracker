import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import TrayApp from './TrayApp';
import './styles.css';

// Inside the desktop shell the title bar is hidden; CSS adds a drag strip.
// The tray window loads the same bundle with #tray and gets the compact app.
const isTray = window.location.hash === '#tray';
if (navigator.userAgent.includes('Electron') && !isTray) {
  document.body.classList.add('in-electron');
}

if (import.meta.env.DEV) {
  import('./seed').then(({ seedDemo, resetData }) => {
    (window as unknown as Record<string, unknown>).__seedDemo = seedDemo;
    (window as unknown as Record<string, unknown>).__resetData = resetData;
  });
}

// PWA: offline shell + installability on iPhone/Android. Only in production
// web builds — never in dev (cache pain) or Electron (file://, no SW).
if (
  import.meta.env.PROD &&
  'serviceWorker' in navigator &&
  !navigator.userAgent.includes('Electron') &&
  (location.protocol === 'https:' || location.hostname === 'localhost')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    // Ask the browser to protect our storage from eviction where supported.
    navigator.storage?.persist?.().catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isTray ? <TrayApp /> : <App />}</StrictMode>,
);
