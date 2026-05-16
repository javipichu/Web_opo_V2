'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import type { ItemType } from '@/lib/types';

const TYPES: { value: ItemType; label: string }[] = [
  { value: 'oposicion', label: 'Oposiciones' },
  { value: 'subvencion', label: 'Subvenciones' },
  { value: 'licitacion', label: 'Licitaciones' },
  { value: 'otro', label: 'Otros' },
];

const REGIONS = [
  'Estatal',
  'Andalucía',
  'Aragón',
  'Asturias',
  'Illes Balears',
  'Canarias',
  'Cantabria',
  'Castilla-La Mancha',
  'Castilla y León',
  'Catalunya',
  'Comunitat Valenciana',
  'Extremadura',
  'Galicia',
  'Madrid',
  'Murcia',
  'Navarra',
  'País Vasco',
  'La Rioja',
  'Ceuta',
  'Melilla',
];

export function Filters() {
  const router = useRouter();
  const params = useSearchParams();

  // Estado controlado del buscador (debounced); el resto sincroniza al instante.
  const [searchInput, setSearchInput] = useState(params.get('search') ?? '');

  useEffect(() => {
    setSearchInput(params.get('search') ?? '');
  }, [params]);

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (value && value !== '') next.set(key, value);
      else next.delete(key);
      next.delete('offset'); // cualquier cambio de filtros vuelve a página 1
      const qs = next.toString();
      router.replace(qs ? `/opportunities?${qs}` : '/opportunities');
    },
    [params, router],
  );

  // Debounce sencillo para el campo de búsqueda
  useEffect(() => {
    const current = params.get('search') ?? '';
    if (searchInput === current) return;
    const t = setTimeout(() => updateParam('search', searchInput.trim() || null), 350);
    return () => clearTimeout(t);
  }, [searchInput, params, updateParam]);

  const clearAll = () => router.replace('/opportunities');

  const hasAny =
    !!params.get('search') ||
    !!params.get('type') ||
    !!params.get('region') ||
    params.get('is_actionable') === 'false';

  return (
    <div className="mb-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <input
        type="text"
        placeholder="Buscar: palabras clave (ej: enfermero madrid)"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
      />

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <select
          value={params.get('type') ?? ''}
          onChange={(e) => updateParam('type', e.target.value || null)}
          className="rounded-xl border border-slate-300 bg-white px-2 py-1.5"
        >
          <option value="">Todos los tipos</option>
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>

        <select
          value={params.get('region') ?? ''}
          onChange={(e) => updateParam('region', e.target.value || null)}
          className="rounded-xl border border-slate-300 bg-white px-2 py-1.5"
        >
          <option value="">Todas las regiones</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={params.get('is_actionable') !== 'false'}
            onChange={(e) =>
              updateParam('is_actionable', e.target.checked ? null : 'false')
            }
          />
          <span>Solo accionables</span>
        </label>

        {hasAny && (
          <button
            onClick={clearAll}
            className="ml-auto text-slate-500 underline hover:text-slate-900"
          >
            Limpiar filtros
          </button>
        )}
      </div>
    </div>
  );
}
