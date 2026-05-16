type Source = { code: string; name: string; status: 'active' | 'preparada' };

const SOURCES: Source[] = [
  { code: 'BOE', name: 'Boletín Oficial del Estado', status: 'active' },
  { code: 'DOG', name: 'Diario Oficial de Galicia', status: 'active' },
  { code: 'BOCM', name: 'Madrid', status: 'preparada' },
  { code: 'DOGC', name: 'Cataluña', status: 'preparada' },
  { code: 'DOGV', name: 'Comunitat Valenciana', status: 'preparada' },
  { code: 'BOCYL', name: 'Castilla y León', status: 'preparada' },
  { code: 'BOJA', name: 'Andalucía', status: 'preparada' },
  { code: 'BOC', name: 'Cantabria', status: 'preparada' },
];

export function Sources() {
  return (
    <section id="fuentes" className="mx-auto max-w-6xl px-4 py-16">
      <header className="mb-10 max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Fuentes oficiales
        </h2>
        <p className="mt-3 text-base text-slate-600">
          Empezamos con BOE y Galicia. Vamos sumando boletines autonómicos por
          comunidad para cubrir todo el territorio.
        </p>
      </header>

      <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {SOURCES.map((s) => (
          <li
            key={s.code}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                {s.code}
              </span>
              <span className="truncate text-sm text-slate-800">{s.name}</span>
            </div>
            <span
              className={
                s.status === 'active'
                  ? 'rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700'
                  : 'rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500'
              }
            >
              {s.status === 'active' ? 'Activa' : 'Preparada'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
