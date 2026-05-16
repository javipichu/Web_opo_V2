'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export function Header() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  // Las acciones de "ancla" (#categorias, #fuentes) solo tienen sentido en la
  // landing. En el resto de páginas se omiten para no romper expectativas.
  const isLanding = pathname === '/';

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900"
        >
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-600 text-xs font-bold text-white">
            R
          </span>
          RadarPúblico
        </Link>

        <nav className="flex items-center gap-1 text-sm sm:gap-2">
          {loading ? (
            <span className="text-slate-400">…</span>
          ) : user ? (
            <PrivateNav onLogout={handleLogout} user={user} />
          ) : (
            <PublicNav isLanding={isLanding} />
          )}
        </nav>
      </div>
    </header>
  );
}

function PublicNav({ isLanding }: { isLanding: boolean }) {
  return (
    <>
      <Link
        href="/"
        className="hidden rounded-md px-3 py-1.5 text-slate-600 hover:text-slate-900 sm:inline"
      >
        Inicio
      </Link>
      <Link
        href="/opportunities"
        className="hidden rounded-md px-3 py-1.5 text-slate-600 hover:text-slate-900 sm:inline"
      >
        Oportunidades
      </Link>
      {isLanding && (
        <>
          <a
            href="#categorias"
            className="hidden rounded-md px-3 py-1.5 text-slate-600 hover:text-slate-900 md:inline"
          >
            Categorías
          </a>
          <a
            href="#fuentes"
            className="hidden rounded-md px-3 py-1.5 text-slate-600 hover:text-slate-900 md:inline"
          >
            Fuentes
          </a>
        </>
      )}
      <Link
        href="/login"
        className="rounded-md px-3 py-1.5 text-slate-700 hover:text-slate-900"
      >
        Iniciar sesión
      </Link>
      <Link
        href="/register"
        className="rounded-md bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-800"
      >
        Crear cuenta
      </Link>
    </>
  );
}

function PrivateNav({
  user,
  onLogout,
}: {
  user: { email: string; role: 'user' | 'admin'; plan: 'free' | 'premium'; quotaUsed: number };
  onLogout: () => void;
}) {
  return (
    <>
      <Link
        href="/opportunities"
        className="hidden rounded-md px-3 py-1.5 text-slate-600 hover:text-slate-900 sm:inline"
      >
        Oportunidades
      </Link>
      <Link
        href="/alerts"
        className="hidden rounded-md px-3 py-1.5 text-slate-600 hover:text-slate-900 sm:inline"
      >
        Alertas
      </Link>
      <Link
        href="/tracking"
        className="hidden items-center gap-1.5 rounded-md px-3 py-1.5 text-slate-600 hover:text-slate-900 sm:inline-flex"
      >
        Vigilancia
        <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-700">
          pro
        </span>
      </Link>
      {user.role === 'admin' && (
        <Link
          href="/admin"
          className="hidden items-center gap-1.5 rounded-md px-3 py-1.5 text-slate-600 hover:text-slate-900 sm:inline-flex"
        >
          Admin
          <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-violet-700">
            admin
          </span>
        </Link>
      )}
      <span
        className="hidden rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 md:inline"
        title={`Plan ${user.plan}`}
      >
        {user.plan === 'premium'
          ? 'Premium · ilimitado'
          : `${user.quotaUsed}/50 búsquedas`}
      </span>
      <span className="hidden text-xs text-slate-500 lg:inline">{user.email}</span>
      <button
        onClick={onLogout}
        className="rounded-md px-3 py-1.5 text-slate-600 hover:text-slate-900"
      >
        Salir
      </button>
    </>
  );
}
