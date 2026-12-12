import { lazy, Suspense } from 'react';
import { App } from './App';

// Tools that students never need are split out so the quiz loads fast.
const QRCodeGenerator = lazy(() => import('./components/QRCodeGenerator'));
const MascotGallery = lazy(() => import('./components/MascotGallery'));

export function Root() {
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/qr') {
    return (
      <Suspense fallback={null}>
        <QRCodeGenerator />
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
