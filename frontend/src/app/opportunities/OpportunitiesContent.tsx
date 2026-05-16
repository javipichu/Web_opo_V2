'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Filters } from '@/components/Filters';
import { ItemCard } from '@/components/ItemCard';
import { LoginGate } from '@/components/LoginGate';
import { ApiError, api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { ItemSummary, ItemType, ListFilters, ListResponse } from '@/lib/types';

const PAGE_SIZE = 20;
const PUBLIC_LIMIT = 12;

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

export default function OpportunitiesContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading: authLoading, refresh } = useAuth();

  // Estado para usuario logueado (lista completa con filtros)
  const [data, setData] = useState<ListResponse | null>(null);
  // Estado para usuario público (solo highlights)
  const [publicItems, setPublicItems] = useState<ItemSummary[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filters = parseFilters(params);
  const filtersKey = params.toString();
  const userId = user?.id;

  // Carga privada con filtros: solo si hay sesión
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, filtersKey]);

  // Carga pública: sin sesión, mostrar highlights
  useEffect(() => {
    if (authLoading || userId) return;
    let cancelled = false;
    setLoading(true);
    api
      .listHighlights(PUBLIC_LIMIT)
      .then((r) => {
        if (!cancelled) setPublicItems(r.items);
      })
      .catch(() => {
        if (!cancelled) setError('No hemos podido cargar oportunidades ahora mismo.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, userId]);

  const goToOffset = (newOffset: number) => {
    const next = new URLSearchParams(params.toString());
    if (newOffset <= 0) next.delete('offset');
    else next.set('offset', String(newOffset));
    const qs = next.toString();
    router.replace(qs ? `/opportunities?${qs}` : '/opportunities');
  };

  if (authLoading) {
    return <p className="mx-auto max-w-6xl px-4 py-8 text-slate-500">Cargando…</p>;
  }

  // === Vista pública ===
  if (!user) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Oportunidades
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-600">
            Una muestra de las publicaciones más recientes en BOE y boletines
            oficiales. Crea una cuenta gratuita para acceder a filtros, búsqueda
            avanzada y alertas.
          </p>
        </header>

        {error && (
          <p className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error}
          </p>
        )}

        {loading && !publicItems && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <li
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </ul>
        )}

        {publicItems && publicItems.length > 0 && (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {publicItems.map((it) => (
                <li key={it.id}>
                  <ItemCard item={it} />
                </li>
              ))}
            </ul>

            <div className="mt-10">
              <LoginGate
                title="¿Quieres ver más y filtrar por tu zona?"
                description="Con una cuenta gratuita accedes a la lista completa, filtros por comunidad, búsqueda y alertas guardadas."
                nextHref="/opportunities"
              />
            </div>
          </>
        )}
      </div>
    );
  }

  // === Vista autenticada (lista completa con filtros) ===
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-slate-900">
        Oportunidades
      </h1>

      <Filters />

      {error && (
        <p className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading && <p className="text-sm text-slate-500">Cargando resultados…</p>}

      {!loading && data && data.items.length === 0 && (
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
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
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-50"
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
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Siguiente →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
