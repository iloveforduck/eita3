import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

const App = lazy(() => import('./App.tsx'));
const StandaloneAdminPage = lazy(() =>
  import('./components/StandaloneAdminPage.tsx').then((m) => ({
    default: m.StandaloneAdminPage,
  }))
);

function isStandaloneAdminRoute(): boolean {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const eitaaBasePath = '/eitaa/';
  return (
    path === '/admin' ||
    path.startsWith('/admin/') ||
    path === `${eitaaBasePath}admin` ||
    path.startsWith(`${eitaaBasePath}admin/`) ||
    hash === '#/admin' ||
    hash.startsWith('#/admin/') ||
    params.get('view') === 'admin'
  );
}

const isAdmin = isStandaloneAdminRoute();

createRoot(document.getElementById('root')!).render(
  <Suspense
    fallback={
      <div className="h-full w-full bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-sky-400 animate-spin" />
      </div>
    }
  >
    {isAdmin ? <StandaloneAdminPage /> : <App />}
  </Suspense>
);
