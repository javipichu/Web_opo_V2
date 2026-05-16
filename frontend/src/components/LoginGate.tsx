import Link from 'next/link';

type Props = {
  title?: string;
  description?: string;
  nextHref?: string;
};

// Banner de "para ver más, inicia sesión". Pensado para detalles parciales
// y acciones restringidas (guardar, alertar, ver texto completo).
export function LoginGate({
  title = 'Inicia sesión para ver más',
  description = 'Crea una cuenta gratuita y accede al texto completo, filtros avanzados y alertas.',
  nextHref,
}: Props) {
  const loginHref = nextHref ? `/login?next=${encodeURIComponent(nextHref)}` : '/login';
  const registerHref = nextHref
    ? `/register?next=${encodeURIComponent(nextHref)}`
    : '/register';

  return (
    <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 via-white to-white p-6 sm:p-8">
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Link
          href={registerHref}
          className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          Crear cuenta gratis
        </Link>
        <Link
          href={loginHref}
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
        >
          Ya tengo cuenta
        </Link>
      </div>
    </div>
  );
}
