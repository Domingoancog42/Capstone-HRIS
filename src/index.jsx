import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import './styles/tailwind.css';
import { initializeTheme } from './utils/theme';

initializeTheme();

function resolveBrowserBasename() {
  if (typeof window === 'undefined') {
    return undefined;
  }

  const normalizedPath = `/${String(window.location.pathname ?? '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/')}`;
  const pathMatch = normalizedPath.match(/^(.*?\/hris)(?:\/|$)/i);

  return pathMatch?.[1] || undefined;
}

const root = createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter basename={resolveBrowserBasename()}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
