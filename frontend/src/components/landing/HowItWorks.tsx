const STEPS = [
  {
    n: '01',
    title: 'Analizamos boletines oficiales',
    body: 'Cada día leemos el BOE y los diarios autonómicos directamente desde sus fuentes oficiales.',
  },
  {
    n: '02',
    title: 'Detectamos oportunidades relevantes',
    body: 'Filtramos el ruido administrativo y dejamos solo lo que es accionable: convocatorias, bolsas, ayudas y licitaciones.',
  },
  {
    n: '03',
    title: 'Resumimos lo importante',
    body: 'Cada oportunidad incluye un resumen claro con su tipo, ámbito, plazos y enlaces a la fuente oficial.',
  },
  {
    n: '04',
    title: 'Guarda búsquedas como alertas',
    body: 'Crea alertas con tus filtros y vuelve cuando quieras al panel con todo lo nuevo. La vigilancia avanzada de convocatorias llegará después.',
  },
];

export function HowItWorks() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <header className="mb-10 max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Cómo funciona
        </h2>
        <p className="mt-3 text-base text-slate-600">
          Sin scripts manuales, sin lectura diaria de boletines. RadarPúblico hace el
          trabajo pesado por ti.
        </p>
      </header>

      <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step) => (
          <li
            key={step.n}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <span className="text-xs font-semibold tracking-widest text-blue-600">
              {step.n}
            </span>
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              {step.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
