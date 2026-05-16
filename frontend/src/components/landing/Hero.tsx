import Link from 'next/link';

const BADGES = [
  'Fuentes oficiales',
  'BOE y boletines autonómicos',
  'Filtros inteligentes',
  'Resúmenes claros',
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Fondo suave con un toque azul */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-blue-50/60 via-white to-white" />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.10),_transparent_60%)]" />

      <div className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:pt-24">
        <div className="flex flex-col items-center text-center">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            Menos BOE, más oportunidades
          </span>

          <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
            Deja de revisar boletines oficiales cada día
          </h1>

          <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-slate-600">
            RadarPúblico detecta, clasifica y resume oportunidades publicadas en
            BOE y boletines autonómicos para que encuentres lo importante antes.
          </p>

          <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
            <Link
              href="/opportunities"
              className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
            >
              Explorar oportunidades
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
            >
              Crear cuenta gratis
            </Link>
          </div>

          <ul className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {BADGES.map((badge) => (
              <li
                key={badge}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm"
              >
                {badge}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
