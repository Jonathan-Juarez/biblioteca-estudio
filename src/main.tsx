import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { appStorage } from './core/storage/app_storage';
import { applyAccentPreset, settingsLocalSource } from './features/settings/data/sources/settings_local_source';
import './index.css';
import App from './App.tsx';

const legacyHashPath = window.location.hash.startsWith('#/') ? window.location.hash.slice(1) : '';
if (legacyHashPath) {
  const [legacyPath, query] = legacyHashPath.split('?');
  const destination = legacyPath === '/projector'
    ? '/projector'
    : legacyPath === '/'
      ? '/app'
      : `/app${legacyPath}`;
  window.history.replaceState(window.history.state, '', `${destination}${query ? `?${query}` : ''}`);
}

// Inicializar tema y tamaño de fuente antes de montar React
appStorage.setTheme(appStorage.getTheme());
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (appStorage.getTheme() === 'system') appStorage.setTheme('system');
});
const initialSettings = settingsLocalSource.read();
applyAccentPreset(initialSettings.accentPreset);
document.documentElement.style.setProperty('--reader-font-size', `${initialSettings.fontSize}px`);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Registra el Service Worker en producción para soporte PWA y caché offline
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
