import { Suspense } from 'react';
import AlertsContent from './AlertsContent';

export default function AlertsPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Cargando…</p>}>
      <AlertsContent />
    </Suspense>
  );
}
