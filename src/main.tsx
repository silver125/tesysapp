import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './lib/rhds'
import './index.css'
import App from './App.tsx'

// A tab opened before deployment can refer to a dashboard chunk that has
// since been replaced. Retry once, preserving the authenticated route.
window.addEventListener('vite:preloadError', event => {
  if (!navigator.onLine || !/^\/(medico|empresa)(\/|$)/.test(location.pathname)) return;
  try {
    const key = 'tessy-dashboard-reload';
    if (Date.now() - Number(sessionStorage.getItem(key)) < 60000) return;
    sessionStorage.setItem(key, String(Date.now()));
    event.preventDefault();
    location.reload();
  } catch { /* Let the error boundary handle browsers without session storage. */ }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
