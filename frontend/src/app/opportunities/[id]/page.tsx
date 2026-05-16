'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LoginGate } from '@/components/LoginGate';
import { ApiError, api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { ItemDetail, ItemType, PublicItemPreview } from '@/lib/types';

const TYPE_LABEL: Record<ItemType, string> = {
  oposicion: 'Oposición',
  subvencion: 'Subvención',
  licitacion: 'Licitación',
  otro: 'Otro',
};

const TYPE_TONE: Record<ItemType, string> = {
  oposicion: 'bg-blue-50 text-blue-700',
  subvencion: 'bg-emerald-50 text-emerald-700',
  licitacion: 'bg-amber-50 text-amber-700',
  otro: 'bg-slate-100 text-slate-700',
};

export default function ItemDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();

  const [full, setFull] = useState<ItemDetail | null>(null);
  const [preview, setPreview] = useState<PublicItemPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    const id = Number(params.id);
    if (!Number.isFinite(id) || id <= 0) {
      setError('Identificador inválido');
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    const promise = user ? api.getItem(id) : api.getItemPreview(id);
    promise
      .then((data) => {
        if (cancelled) return;
        if ('item' in data) {
          if (user) setFull(data.item as ItemDetail);
          else setPreview(data.item as PublicItemPreview);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof ApiError
            ? err.status === 404
              ? 'No encontramos esta oportunidad.'
              : err.message
            : 'Error de red';
        setError(msg);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, params.id, user]);

  if (authLoading || loading) {
    return (
      <p className="mx-auto max-w-3xl px-4 py-12 text-slate-500">Cargando…</p>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Link href="/opportunities" className="text-sm text-slate-500 underline">
          ← Volver al listado
        </Link>
        <p className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      </div>
    );
  }

  const item = full ?? preview;
  if (!item) return null;

  const location = [item.province, item.region].filter(Boolean).join(' · ');
  const md = (item as ItemDetail).metadata ?? (item as PublicItemPreview).metadata ?? {};
  const urlHtml = typeof md?.url_html === 'string' ? md.url_html : null;
  const urlPdf =
    'url_pdf' in (md ?? {}) && typeof (md as Record<string, unknown>).url_pdf === 'string'
      ? ((md as Record<string, unknown>).url_pdf as string)
      : null;
  const departamento =
    typeof md?.departamento === 'string' ? md.departamento : null;

  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/opportunities" className="text-sm text-slate-500 underline">
        ← Volver al listado
      </Link>

      <header className="mt-6 mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded px-2 py-0.5 font-medium ${TYPE_TONE[item.type]}`}>
            {TYPE_LABEL[item.type]}
          </span>
          {item.stage && (
            <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
              {item.stage.replace(/_/g, ' ')}
            </span>
          )}
          {item.published_at && (
            <time className="text-slate-500">{item.published_at}</time>
          )}
          {item.source && <span className="text-slate-500">· {item.source}</span>}
        </div>

        <h1 className="text-3xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-4xl">
          {item.title}
        </h1>

        {(location || departamento) && (
          <div className="mt-3 text-sm text-slate-500">
            {location && <span>{location}</span>}
            {departamento && (
              <>
                {location && <span> · </span>}
                <span>{departamento}</span>
              </>
            )}
          </div>
        )}

        {(urlHtml || urlPdf) && (
          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            {urlHtml && (
              <a
                href={urlHtml}
                target="_blank"
                rel="noreferrer"
                className="text-blue-700 underline hover:text-blue-800"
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
        <p className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 text-base leading-relaxed text-slate-700 shadow-sm">
          {item.summary}
        </p>
      )}

      {full && full.body && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Texto completo
          </h2>
          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-slate-800">
            {full.body}
          </pre>
        </section>
      )}

      {!full && preview && (
        <LoginGate
          title="Para leer el texto completo, inicia sesión"
          description="Con una cuenta gratuita accedes al cuerpo de la publicación, enlaces a fuentes oficiales y puedes guardarla como alerta."
          nextHref={`/opportunities/${preview.id}`}
        />
      )}
    </article>
  );
}
