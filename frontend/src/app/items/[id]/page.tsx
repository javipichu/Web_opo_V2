'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { ItemDetail } from '@/lib/types';

const TYPE_LABEL: Record<ItemDetail['type'], string> = {
  oposicion: 'Oposición',
  subvencion: 'Subvención',
  licitacion: 'Licitación',
  otro: 'Otro',
};

export default function ItemDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    const id = Number(params.id);
    if (!Number.isFinite(id) || id <= 0) {
      setError('Identificador inválido');
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .getItem(id)
      .then(({ item }) => {
        setItem(item);
        setError(null);
      })
      .catch((err) => {
        const msg =
          err instanceof ApiError
            ? err.status === 404
              ? 'No encontramos esta oportunidad.'
              : err.message
            : 'Error de red';
        setError(msg);
        setItem(null);
      })
      .finally(() => setLoading(false));
  }, [params.id, user]);

  if (authLoading || (!user && !error)) {
    return <p className="text-slate-500">Cargando…</p>;
  }

  if (loading) return <p className="text-slate-500">Cargando…</p>;

  if (error || !item) {
    return (
      <div>
        <Link href="/" className="text-sm text-slate-500 underline">
          ← Volver
        </Link>
        <p className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error ?? 'No disponible'}
        </p>
      </div>
    );
  }

  const location = [item.province, item.region].filter(Boolean).join(' · ');
  const md = item.metadata ?? {};
  const urlHtml = typeof md.url_html === 'string' ? md.url_html : null;
  const urlPdf = typeof md.url_pdf === 'string' ? md.url_pdf : null;
  const departamento = typeof md.departamento === 'string' ? md.departamento : null;

  return (
    <article>
      <Link href="/" className="text-sm text-slate-500 underline">
        ← Volver
      </Link>

      <header className="mt-4 mb-6">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
            {TYPE_LABEL[item.type]}
          </span>
          {item.stage && (
            <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
              {item.stage.replace(/_/g, ' ')}
            </span>
          )}
          {!item.is_actionable && (
            <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-600">
              no accionable
            </span>
          )}
          {item.published_at && (
            <time className="text-slate-500">{item.published_at}</time>
          )}
          {item.source && <span className="text-slate-500">· {item.source}</span>}
        </div>

        <h1 className="text-2xl font-semibold leading-snug">{item.title}</h1>

        <div className="mt-2 text-sm text-slate-500">
          {location && <span>{location}</span>}
          {departamento && (
            <>
              {location && <span> · </span>}
              <span>{departamento}</span>
            </>
          )}
        </div>

        {(urlHtml || urlPdf) && (
          <div className="mt-3 flex gap-3 text-sm">
            {urlHtml && (
              <a
                href={urlHtml}
                target="_blank"
                rel="noreferrer"
                className="text-slate-900 underline"
              >
                Ver en BOE
              </a>
            )}
            {urlPdf && (
              <a
                href={urlPdf}
                target="_blank"
                rel="noreferrer"
                className="text-slate-600 underline"
              >
                PDF oficial
              </a>
            )}
          </div>
        )}
      </header>

      {item.summary && (
        <p className="mb-6 rounded border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-700">
          {item.summary}
        </p>
      )}

      {item.body && (
        <section className="rounded border border-slate-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Texto completo
          </h2>
          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-slate-800">
            {item.body}
          </pre>
        </section>
      )}
    </article>
  );
}
