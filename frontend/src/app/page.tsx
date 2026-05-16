import { Suspense } from 'react';
import HomeContent from './HomeContent';

// La página depende de useSearchParams; deshabilitamos prerender estático
// envolviendo el contenido en Suspense (requerido por Next 16 con CSR bailout).
export default function HomePage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Cargando…</p>}>
      <HomeContent />
    </Suspense>
  );
}
