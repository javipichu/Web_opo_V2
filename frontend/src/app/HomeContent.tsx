'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Filters } from '@/components/Filters';
import { ItemCard } from '@/components/ItemCard';
import { ApiError, api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { ItemType, ListFilters, ListResponse } from '@/lib/types';

const PAGE_SIZE = 20;

function parseFilters(params: URLSearchParams): ListFilters {
  const type = params.get('type');
  return {
    search: params.get('search') || undefined,
    type: (type as ItemType) || undefined,
    region: params.get('region') || undefined,
    province: params.get('province') || undefined,
    is_actionable: params.get('is_actionable') === 'false' ? false : true,
    from: params.get('from') || undefined,
    to: params.get('to') || undefined,
    limit: PAGE_SIZE,
    offset: Number(params.get('offset') ?? 0),
  };
}

export default function HomePage() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading: authLoading, refresh } = useAuth();
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect a login si no hay sesión
  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [user, authLoading, router]);

  const filters = parseFilters(params);
  const filtersKey = params.toString();
  const userId = user?.id;

  // Disparar listado al cambiar usuario (login/logout) o filtros. NO dependemos del
  // objeto `user` completo porque `refresh()` lo sustituye y crearía un bucle.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .listItems(filters)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        // Solo refresca la cuota si la query la pudo haber consumido (había filtros)
        if (filtersKey) refresh();
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.status === 429
              ? /cuota/i.test(err.message)
                ? 'Has agotado tu cuota mensual. Pasa a Premium o espera al próximo reset.'
                : 'Demasiadas peticiones seguidas. Espera unos segundos y vuelve a intentarlo.'
              : err.message
            : 'Error de red';
        setError(msg);
        setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // refresh y filters son estables / derivables de filtersKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, filtersKey]);

  const goToOffset = (newOffset: number) => {
    const next = new URLSearchParams(params.toString());
    if (newOffset <= 0) next.delete('offset');
    else next.set('offset', String(newOffset));
    const qs = next.toString();
    router.replace(qs ? `/?${qs}` : '/');
  };

  if (authLoading || !user) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Oportunidades</h1>

      <Filters />

      {error && (
        <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading && <p className="text-sm text-slate-500">Cargando resultados…</p>}

      {!loading && data && data.items.length === 0 && (
        <p className="rounded border border-slate-200 bg-white p-6 text-center text-slate-500">
          Sin resultados para estos filtros.
        </p>
      )}

      {!loading && data && data.items.length > 0 && (
        <>
          <ul className="space-y-3">
            {data.items.map((it) => (
              <li key={it.id}>
                <ItemCard item={it} />
              </li>
            ))}
          </ul>

          <div className="mt-6 flex items-center justify-between text-sm">
            <button
              onClick={() => goToOffset(Math.max(0, (filters.offset ?? 0) - PAGE_SIZE))}
              disabled={(filters.offset ?? 0) === 0}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              ← Anterior
            </button>
            <span className="text-slate-500">
              Resultados {(filters.offset ?? 0) + 1}–
              {(filters.offset ?? 0) + data.items.length}
            </span>
            <button
              onClick={() => goToOffset((filters.offset ?? 0) + PAGE_SIZE)}
              disabled={!data.has_more}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Siguiente →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
