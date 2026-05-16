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

export function ItemCard({ item }: { item: ItemSummary }) {
  const location = [item.province, item.region].filter(Boolean).join(' · ');
  return (
    <Link
      href={`/items/${item.id}`}
      className="block rounded border border-slate-200 bg-white p-4 transition hover:border-slate-400"
    >
      <div className="mb-2 flex items-center gap-2 text-xs">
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

      <h3 className="mb-1 text-base font-medium leading-snug text-slate-900">
        {item.title}
      </h3>

      {item.summary && (
        <p className="mb-2 line-clamp-2 text-sm text-slate-600">{item.summary}</p>
      )}

      <div className="flex items-center gap-3 text-xs text-slate-500">
        {location && <span>{location}</span>}
        {item.source && <span>· {item.source}</span>}
      </div>
    </Link>
  );
}
