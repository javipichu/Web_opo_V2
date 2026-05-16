'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AlertCard } from '@/components/AlertCard';
import { AlertForm } from '@/components/AlertForm';
import { ApiError, api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { Alert } from '@/lib/types';

export default function AlertsContent() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login?next=%2Falerts');
  }, [user, authLoading, router]);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { alerts } = await api.listAlerts();
      setAlerts(alerts);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Error de red';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) fetchAlerts();
  }, [user?.id, fetchAlerts]);

  const handleDeleted = (id: number) => {
    setAlerts((prev) => prev?.filter((a) => a.id !== id) ?? null);
  };

  const handleSeen = (id: number) => {
    setAlerts((prev) =>
      prev?.map((a) => (a.id === id ? { ...a, new_count: 0 } : a)) ?? null,
    );
  };

  if (authLoading || !user) {
    return <p className="mx-auto max-w-6xl px-4 py-8 text-slate-500">Cargando…</p>;
  }

  const totalNew = alerts?.reduce((sum, a) => sum + a.new_count, 0) ?? 0;
  const limit = user.plan === 'premium' ? Infinity : 3;
  const remaining = limit === Infinity ? null : Math.max(0, limit - (alerts?.length ?? 0));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Mis alertas</h1>
        <p className="mt-1 text-sm text-slate-600">
          {totalNew > 0
            ? `${totalNew} oportunidad${totalNew === 1 ? '' : 'es'} nueva${totalNew === 1 ? '' : 's'} desde tu última visita.`
            : 'No hay novedades en tus alertas.'}
          {remaining !== null && (
            <>
              {' '}
              <span className="text-slate-400">
                ({remaining} alerta{remaining === 1 ? '' : 's'} libre
                {remaining === 1 ? '' : 's'} en tu plan {user.plan})
              </span>
            </>
          )}
        </p>
      </header>

      {error && (
        <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {(remaining === null || remaining > 0) && (
        <div className="mb-6">
          <AlertForm onCreated={fetchAlerts} />
        </div>
      )}

      {loading && <p className="text-sm text-slate-500">Cargando alertas…</p>}

      {!loading && alerts && alerts.length === 0 && (
        <p className="rounded border border-slate-200 bg-white p-6 text-center text-slate-500">
          Aún no tienes alertas. Crea la primera arriba.
        </p>
      )}

      {!loading && alerts && alerts.length > 0 && (
        <ul className="space-y-3">
          {alerts.map((a) => (
            <li key={a.id}>
              <AlertCard alert={a} onDeleted={handleDeleted} onSeen={handleSeen} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
