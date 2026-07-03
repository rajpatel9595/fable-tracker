import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

if (import.meta.env.DEV) {
  import('./seed').then(({ seedDemo, resetData }) => {
    (window as any).__seedDemo = seedDemo;
    (window as any).__resetData = resetData;
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
