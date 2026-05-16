import Link from 'next/link';
import type { ItemSummary } from '@/lib/types';

const TYPE_LABEL: Record<ItemSummary['type'], string> = {
  oposicion: 'Oposición',
  subvencion: 'Subvención',
  licitacion: 'Licitación',
  otro: 'Otro',
};

const TYPE_TONE: Record<ItemSummary['type'], string> = {
  oposicion: 'bg-blue-50 text-blue-800',
  subvencion: 'bg-emerald-50 text-emerald-800',
  licitacion: 'bg-amber-50 text-amber-800',
  otro: 'bg-slate-100 text-slate-700',
};

// Resúmenes muy cortos (1-2 caracteres) son ruido del transformer.
// No los mostramos en lugar de ocupar espacio con "I" o similar.
function cleanSummary(s: string | null): string | null {
  if (!s) return null;
  const trimmed = s.trim();
  if (trimmed.length < 10) return null;
  return trimmed;
}

export function ItemCard({ item }: { item: ItemSummary }) {
  const location = [item.province, item.region].filter(Boolean).join(' · ');
  const summary = cleanSummary(item.summary);
  const hasFooter = !!location || !!item.source;

  return (
    <Link
      href={`/opportunities/${item.id}`}
      className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-medium ${TYPE_TONE[item.type]}`}>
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
          <time className="ml-auto text-slate-500">{item.published_at}</time>
        )}
      </div>

      <h3 className="mb-1 line-clamp-3 text-base font-medium leading-snug text-slate-900">
        {item.title}
      </h3>

      {summary && (
        <p className="mb-2 line-clamp-2 text-sm text-slate-600">{summary}</p>
      )}

      {hasFooter && (
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
          {location && <span>{location}</span>}
          {location && item.source && <span>·</span>}
          {item.source && <span>{item.source}</span>}
        </div>
      )}
    </Link>
  );
}
