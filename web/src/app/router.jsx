/**
 * router.jsx - route table.
 * Main pages are imported eagerly so switching tabs is instant (no "Loading" flash).
 * Only the heavy Reports page (charts) is lazy, and it is prefetched when the browser is idle.
 */
import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import App from './App';
import NotFound from '../features/NotFound';
import HomePage from '../features/recommender/HomePage';
import ExplorePage from '../features/explore/ExplorePage';
import DestinationPage from '../features/destination/DestinationPage';
import PassportPage from '../features/passport/PassportPage';
import CommunityPage from '../features/community/CommunityPage';
import HelpPage from '../features/help/HelpPage';
import SettingsPage from '../features/settings/SettingsPage';
import AccountPage from '../features/auth/AccountPage';

const loadReports = () => import('../features/reports/ReportsPage');
const ReportsPage = lazy(loadReports);

// Warm up the charts bundle after first paint so the Reports tab opens instantly.
if (typeof window !== 'undefined') {
  const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500));
  idle(() => loadReports());
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'explore', element: <ExplorePage /> },
      { path: 'place/:id', element: <DestinationPage /> },
      { path: 'passport', element: <PassportPage /> },
      { path: 'community', element: <CommunityPage /> },
      {
        path: 'reports',
        element: (
          <Suspense fallback={<div className="skeleton" aria-busy="true" />}>
            <ReportsPage />
          </Suspense>
        ),
      },
      { path: 'help', element: <HelpPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'account', element: <AccountPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
