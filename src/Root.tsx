import { lazy, Suspense } from 'react';
import { App } from './App';

// Tools that students never need are split out so the quiz loads fast.
const QRCodeGenerator = lazy(() => import('./components/QRCodeGenerator'));
const MascotGallery = lazy(() => import('./components/MascotGallery'));
const Poster = lazy(() => import('./components/Poster'));

export function Root() {
  // works both at the domain root and under a sub-path (GitHub Pages: /food-personality-app/)
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  const path = window.location.pathname.replace(base, '').replace(/\/+$/, '');
  if (path === '/qr') {
    return (
      <Suspense fallback={null}>
        <QRCodeGenerator />
      </Suspense>
    );
  }
  if (path === '/poster') {
    return (
      <Suspense fallback={null}>
        <Poster />
      </Suspense>
    );
  }
  if (path === '/mascots') {
    return (
      <Suspense fallback={null}>
        <MascotGallery />
      </Suspense>
    );
  }
  return <App />;
}
