/** main.jsx - app entry: seeds IndexedDB, then renders the router. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import { AuthProvider } from './hooks/useAuth';
import { initData } from './hooks/useData';
import { flushOutbox } from './lib/sync';
import 'leaflet/dist/leaflet.css';
import './styles/app.css';
import './styles/visual.css';
import './styles/nav.css';
import './styles/pages.css';

// Apply the saved theme before the first paint so there is no light-mode flash.
try {
  const theme = JSON.parse(localStorage.getItem('theme') ?? '"light"');
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.fontSize = `${JSON.parse(localStorage.getItem('fontSize') ?? '100')}%`;
} catch {
  /* storage blocked: default theme */
}

initData()
  .catch((e) => console.error('Could not load local data', e))
  .finally(() => {
    flushOutbox();
    createRoot(document.getElementById('root')).render(
      <StrictMode>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </StrictMode>,
    );
  });
