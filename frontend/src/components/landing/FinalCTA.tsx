import Link from 'next/link';

export function FinalCTA() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20">
      <div className="overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-white p-10 text-center shadow-sm sm:p-14">
        <h2 className="mx-auto max-w-2xl text-balance text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Empieza a explorar oportunidades públicas sin perderte entre boletines
          oficiales
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-pretty text-base text-slate-600">
          Crea una cuenta gratuita y guarda tus búsquedas como alertas. Cuando algo
          cambie, lo verás antes que nadie.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/opportunities"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            Ver oportunidades
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
          >
            Crear cuenta gratis
          </Link>
        </div>
      </div>
    </section>
  );
}
