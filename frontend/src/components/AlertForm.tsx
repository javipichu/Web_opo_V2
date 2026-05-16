'use client';

import { useState } from 'react';
import { ApiError, api } from '@/lib/api';
import type { AlertFilters, CreateAlertPayload, ItemType } from '@/lib/types';

const TYPES: { value: ItemType; label: string }[] = [
  { value: 'oposicion', label: 'Oposiciones' },
  { value: 'subvencion', label: 'Subvenciones' },
  { value: 'licitacion', label: 'Licitaciones' },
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
];

export function AlertForm({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState('');
  const [type, setType] = useState<string>('');
  const [region, setRegion] = useState<string>('');
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setType('');
    setRegion('');
    setSearch('');
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const filters: AlertFilters = {};
    if (type) filters.type = type as ItemType;
    if (region) filters.region = region;
    if (search.trim()) filters.search = search.trim();

    if (Object.keys(filters).length === 0) {
      setError('Añade al menos un filtro (tipo, región o búsqueda).');
      return;
    }

    setSubmitting(true);
    try {
      const payload: CreateAlertPayload = { name: name.trim(), filters };
      await api.createAlert(payload);
      reset();
      onCreated();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.status === 409
            ? 'Has alcanzado el límite de alertas de tu plan (3 en Free).'
            : err.message
          : 'Error de red';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-3 rounded border border-slate-200 bg-white p-4"
    >
      <h2 className="text-sm font-semibold text-slate-700">Crear nueva alerta</h2>

      <input
        type="text"
        required
        placeholder="Nombre (ej: Auxiliar admin Galicia)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        minLength={2}
        maxLength={60}
        className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
      />

      <div className="flex flex-wrap gap-2 text-sm">
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded border border-slate-300 bg-white px-2 py-1.5"
        >
          <option value="">Tipo (cualquiera)</option>
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>

        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="rounded border border-slate-300 bg-white px-2 py-1.5"
        >
          <option value="">Región (cualquiera)</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Palabras clave (opcional)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[180px] rounded border border-slate-300 px-3 py-1.5"
        />
      </div>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {submitting ? 'Creando…' : 'Crear alerta'}
      </button>
    </form>
  );
}
