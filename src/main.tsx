import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

// Inside the desktop shell the title bar is hidden; CSS adds a drag strip.
if (navigator.userAgent.includes('Electron')) {
  document.body.classList.add('in-electron');
}

if (import.meta.env.DEV) {
  import('./seed').then(({ seedDemo, resetData }) => {
    (window as unknown as Record<string, unknown>).__seedDemo = seedDemo;
    (window as unknown as Record<string, unknown>).__resetData = resetData;
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
