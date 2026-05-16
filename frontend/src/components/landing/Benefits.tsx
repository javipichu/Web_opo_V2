const BENEFITS = [
  {
    title: 'Menos BOE, más oportunidades',
    body: 'Nos quedamos solo con lo accionable. Sin nombramientos, sin trámites internos: lo que de verdad puedes solicitar.',
  },
  {
    title: 'Filtrado inteligente',
    body: 'Por tipo, comunidad, provincia, fechas y palabras clave. Crea tu vista en segundos.',
  },
  {
    title: 'Fuentes oficiales',
    body: 'Datos directos del BOE y boletines autonómicos. Cada publicación enlaza a su fuente original.',
  },
  {
    title: 'Alertas con tus filtros',
    body: 'Guarda tus búsquedas como alertas y entra al panel con todo lo nuevo desde tu última visita.',
  },
  {
    title: 'Vigilancia de convocatorias',
    body: 'Próximamente: sigue una convocatoria y recibe sus extractos, resoluciones, correcciones y ampliaciones de plazo.',
  },
  {
    title: 'Pensado para profesionales',
    body: 'Opositores, autónomos, consultoras y entidades que trabajan con convocatorias públicas a diario.',
  },
];

export function Benefits() {
  return (
    <section className="bg-slate-50/60 py-16">
      <div className="mx-auto max-w-6xl px-4">
        <header className="mb-10 max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Por qué RadarPúblico
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Ventajas concretas para quien hace seguimiento de boletines oficiales.
          </p>
        </header>

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b) => (
            <li
              key={b.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="mb-2 text-base font-semibold text-slate-900">{b.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{b.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
