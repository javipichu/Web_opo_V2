import { Suspense } from 'react';
import OpportunitiesContent from './OpportunitiesContent';

export default function OpportunitiesPage() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-6xl px-4 py-8 text-slate-500">Cargando…</p>}>
      <OpportunitiesContent />
    </Suspense>
  );
}
