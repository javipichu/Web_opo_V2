import Link from 'next/link';

type Category = {
  slug: string;
  title: string;
  description: string;
  badge?: 'Profesional' | 'Próximamente';
  accent: 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'slate';
  href: string;
};

const CATEGORIES: Category[] = [
  {
    slug: 'oposiciones',
    title: 'Oposiciones',
    description: 'Convocatorias de empleo público, plazas, requisitos y plazos de presentación.',
    accent: 'blue',
    href: '/opportunities?type=oposicion',
  },
  {
    slug: 'subvenciones',
    title: 'Subvenciones',
    description: 'Ayudas, becas y líneas de financiación pública por sector y territorio.',
    accent: 'emerald',
    href: '/opportunities?type=subvencion',
  },
  {
    slug: 'licitaciones',
    title: 'Licitaciones',
    description: 'Contratos públicos, pliegos y adjudicaciones para empresas y autónomos.',
    accent: 'amber',
    href: '/opportunities?type=licitacion',
  },
  {
    slug: 'bolsas',
    title: 'Bolsas',
    description: 'Bolsas de empleo temporales, listas de interinos y procesos abiertos.',
    accent: 'violet',
    href: '/opportunities?stage=bolsa',
  },
  {
    slug: 'procesos-selectivos',
    title: 'Procesos selectivos',
    description: 'Procesos en marcha, listas de admitidos y siguientes pruebas.',
    accent: 'rose',
    href: '/opportunities?stage=proceso_selectivo',
  },
  {
    slug: 'vigilancia',
    title: 'Vigilancia de convocatorias',
    description:
      'Seguimiento de convocatorias, extractos, resoluciones, correcciones, ampliaciones de plazo y cambios publicados en boletines oficiales.',
    badge: 'Profesional',
    accent: 'slate',
    href: '/tracking',
  },
];

const ACCENT_RING: Record<Category['accent'], string> = {
  blue: 'group-hover:border-blue-300',
  emerald: 'group-hover:border-emerald-300',
  amber: 'group-hover:border-amber-300',
  violet: 'group-hover:border-violet-300',
  rose: 'group-hover:border-rose-300',
  slate: 'group-hover:border-slate-400',
};

const ACCENT_BG: Record<Category['accent'], string> = {
  blue: 'bg-blue-50 text-blue-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  violet: 'bg-violet-50 text-violet-700',
  rose: 'bg-rose-50 text-rose-700',
  slate: 'bg-slate-100 text-slate-700',
};

export function CategoriesGrid() {
  return (
    <section id="categorias" className="mx-auto max-w-6xl px-4 py-16">
      <header className="mb-10 max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Categorías
        </h2>
        <p className="mt-3 text-base text-slate-600">
          Cada publicación oficial se clasifica para que encuentres lo que te interesa
          sin leer el boletín entero.
        </p>
      </header>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((cat) => (
          <li key={cat.slug} className="group">
            <Link
              href={cat.href}
              className={`flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 ${ACCENT_RING[cat.accent]}`}
            >
              <div className="mb-4 flex items-center justify-between">
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold ${ACCENT_BG[cat.accent]}`}
                  aria-hidden
                >
                  {cat.title.charAt(0)}
                </span>
                {cat.badge && (
                  <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                    {cat.badge}
                  </span>
                )}
              </div>

              <h3 className="mb-1 text-lg font-semibold text-slate-900">{cat.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{cat.description}</p>

              <span className="mt-5 inline-flex items-center text-sm font-medium text-blue-600 group-hover:text-blue-700">
                Ver categoría →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
