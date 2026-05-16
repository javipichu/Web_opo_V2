'use client';

import { useRouter } from 'next/navigation';
import type { Alert } from '@/lib/types';
import { api } from '@/lib/api';

const TYPE_LABEL: Record<string, string> = {
  oposicion: 'Oposiciones',
  subvencion: 'Subvenciones',
  licitacion: 'Licitaciones',
  otro: 'Otros',
};

function describeFilters(f: Alert['filters']): string {
  const parts: string[] = [];
  if (f.type) parts.push(TYPE_LABEL[f.type] ?? f.type);
  if (f.region) parts.push(f.region);
  if (f.province) parts.push(f.province);
  if (f.search) parts.push(`"${f.search}"`);
  if (f.from || f.to) parts.push(`${f.from ?? '…'} → ${f.to ?? '…'}`);
  if (typeof f.is_actionable === 'boolean')
    parts.push(f.is_actionable ? 'accionables' : 'no accionables');
  return parts.join(' · ') || 'sin filtros';
}

function buildHrefFromFilters(f: Alert['filters']): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) {
    if (v === undefined || v === null || v === '') continue;
    params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `/?${qs}` : '/';
}

export function AlertCard({
  alert,
  onDeleted,
  onSeen,
}: {
  alert: Alert;
  onDeleted: (id: number) => void;
  onSeen: (id: number) => void;
}) {
  const router = useRouter();

  const handleOpen = async () => {
    // Marca como vista (resetea contador) y navega al listado filtrado
    try {
      await api.markAlertSeen(alert.id);
      onSeen(alert.id);
    } catch {
      /* no bloqueante */
    }
    router.push(buildHrefFromFilters(alert.filters));
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`¿Eliminar alerta "${alert.name}"?`)) return;
    try {
      await api.deleteAlert(alert.id);
      onDeleted(alert.id);
    } catch {
      /* error mostrado en la página padre si hace falta */
    }
  };

  return (
    <div
      onClick={handleOpen}
      className="cursor-pointer rounded border border-slate-200 bg-white p-4 transition hover:border-slate-400"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="text-base font-medium text-slate-900">{alert.name}</h3>
        <button
          onClick={handleDelete}
          className="text-xs text-slate-400 hover:text-red-700"
          aria-label="Eliminar alerta"
        >
          Eliminar
        </button>
      </div>

      <p className="mb-3 text-sm text-slate-600">{describeFilters(alert.filters)}</p>

      <div className="flex items-center gap-3 text-xs">
        {alert.new_count > 0 ? (
          <span className="rounded bg-emerald-100 px-2 py-1 font-medium text-emerald-800">
            +{alert.new_count} nuev{alert.new_count === 1 ? 'a' : 'as'}
          </span>
        ) : (
          <span className="rounded bg-slate-100 px-2 py-1 text-slate-600">
            sin novedades
          </span>
        )}
        <span className="text-slate-500">{alert.total_count} en total</span>
      </div>
    </div>
  );
}
