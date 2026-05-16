const PILLARS = [
  {
    title: 'Fuentes oficiales',
    body: 'Solo publicaciones reales del BOE y boletines autonómicos. Sin rumores ni intermediarios.',
    icon: ShieldIcon,
  },
  {
    title: 'Filtros inteligentes',
    body: 'Tipo, comunidad, provincia, plazo. Llega a lo tuyo en segundos, no en horas de lectura.',
    icon: SlidersIcon,
  },
  {
    title: 'Resúmenes claros',
    body: 'Cada publicación con un titular accionable. Sin jerga legal innecesaria.',
    icon: SparklesIcon,
  },
];

export function Pillars() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PILLARS.map(({ title, body, icon: Icon }) => (
          <article
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300"
          >
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Icon />
            </div>
            <h3 className="mb-1.5 text-base font-semibold text-slate-900">{title}</h3>
            <p className="text-sm leading-relaxed text-slate-600">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l8 3v6c0 4.418-3.582 8-8 9-4.418-1-8-4.582-8-9V6l8-3z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
    </svg>
  );
}

function SlidersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h10M4 12h6M4 18h13" />
      <circle cx="17" cy="6" r="2" />
      <circle cx="13" cy="12" r="2" />
      <circle cx="20" cy="18" r="2" />
    </svg>
  );
}

function SparklesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
    </svg>
  );
}
