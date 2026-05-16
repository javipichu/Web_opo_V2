import Link from 'next/link';

const CAPABILITIES = [
  {
    title: 'Convocatorias y extractos',
    body: 'Detecta una convocatoria y agrupa con ella todo lo que se publique después en boletines oficiales.',
  },
  {
    title: 'Resoluciones provisionales y definitivas',
    body: 'Listas de admitidos, exclusiones, baremaciones y resoluciones definitivas con su histórico.',
  },
  {
    title: 'Correcciones y fe de erratas',
    body: 'Identificamos correcciones y las enlazamos a la publicación original.',
  },
  {
    title: 'Ampliaciones de plazo',
    body: 'Cambios de plazo de presentación visibles desde el primer momento.',
  },
  {
    title: 'Concesiones y subsanaciones',
    body: 'Adjudicaciones, concesiones y requerimientos de subsanación en una sola línea de tiempo.',
  },
  {
    title: 'Comparativas año a año',
    body: 'Compara campo a campo cómo cambian las convocatorias entre ejercicios.',
  },
];

export default function TrackingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
      <div className="mb-10 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
        <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
        Profesional · Próximamente
      </div>

      <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
        Vigilancia de convocatorias
      </h1>

      <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-slate-600">
        Seguimiento estructurado de convocatorias, extractos, resoluciones,
        correcciones y ampliaciones de plazo publicadas en boletines oficiales.
        Pensado para consultoras, gestorías y entidades que trabajan con
        convocatorias públicas a diario.
      </p>

      <section className="mt-12">
        <h2 className="mb-6 text-sm font-semibold uppercase tracking-widest text-slate-500">
          Qué cubrirá
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {CAPABILITIES.map((c) => (
            <li
              key={c.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="mb-1.5 text-base font-semibold text-slate-900">
                {c.title}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">{c.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14 rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50/80 via-white to-white p-8 sm:p-10">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          ¿Te interesa esta funcionalidad?
        </h2>
        <p className="mt-3 max-w-xl text-base text-slate-600">
          Estamos preparando esta capa profesional. Crea una cuenta gratuita
          ahora y te avisaremos en cuanto esté disponible.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/register?next=%2Ftracking"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            Crear cuenta gratis
          </Link>
          <Link
            href="/opportunities"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
          >
            Explorar oportunidades mientras tanto
          </Link>
        </div>
      </section>
    </div>
  );
}
