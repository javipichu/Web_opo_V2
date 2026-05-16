'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { ItemSummary } from '@/lib/types';

const TYPE_LABEL: Record<ItemSummary['type'], string> = {
  oposicion: 'Oposición',
  subvencion: 'Subvención',
  licitacion: 'Licitación',
  otro: 'Otro',
};

const TYPE_TONE: Record<ItemSummary['type'], string> = {
  oposicion: 'bg-blue-50 text-blue-700',
  subvencion: 'bg-emerald-50 text-emerald-700',
  licitacion: 'bg-amber-50 text-amber-700',
  otro: 'bg-slate-100 text-slate-700',
};

export function FeaturedOpportunities() {
  const [items, setItems] = useState<ItemSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .listHighlights(6)
      .then((r) => {
        if (!cancelled) setItems(r.items);
      })
      .catch(() => {
        if (!cancelled) setError('No hemos podido cargar destacados ahora mismo.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="bg-slate-50/60 py-16">
      <div className="mx-auto max-w-6xl px-4">
        <header className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Oportunidades recientes
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Una muestra de lo último publicado en boletines oficiales. La lista
              completa y los filtros avanzados están disponibles al iniciar sesión.
            </p>
          </div>
          <Link
            href="/opportunities"
            className="self-start whitespace-nowrap rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400"
          >
            Ver todas →
          </Link>
        </header>

        {error && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error}
          </p>
        )}

        {!items && !error && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <li
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </ul>
        )}

        {items && items.length === 0 && (
          <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            Aún no hay oportunidades destacadas. Vuelve pronto.
          </p>
        )}

        {items && items.length > 0 && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it) => (
              <li key={it.id}>
                <Link
                  href={`/opportunities/${it.id}`}
                  className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300"
                >
                  <div className="mb-3 flex items-center gap-2 text-xs">
                    <span
                      className={`rounded px-2 py-0.5 font-medium ${TYPE_TONE[it.type]}`}
                    >
                      {TYPE_LABEL[it.type]}
                    </span>
                    {it.stage && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                        {it.stage.replace(/_/g, ' ')}
                      </span>
                    )}
                    {it.published_at && (
                      <time className="ml-auto text-slate-500">{it.published_at}</time>
                    )}
                  </div>

                  <h3 className="mb-2 line-clamp-3 text-base font-medium leading-snug text-slate-900">
                    {it.title}
                  </h3>

                  {it.summary && (
                    <p className="mb-3 line-clamp-2 text-sm text-slate-600">
                      {it.summary}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {[it.province, it.region].filter(Boolean).join(' · ') ||
                        'Estatal'}
                    </span>
                    {it.source && <span>{it.source}</span>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
