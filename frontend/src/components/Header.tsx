'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export function Header() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-semibold tracking-tight text-slate-900">
          Radar Público
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          {loading ? (
            <span className="text-slate-400">…</span>
          ) : user ? (
            <>
              <Link
                href="/alerts"
                className="text-slate-600 hover:text-slate-900"
              >
                Mis alertas
              </Link>
              <span className="hidden text-slate-500 sm:inline">
                {user.email}
              </span>
              <span
                className="rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700"
                title={`Plan ${user.plan}`}
              >
                {user.plan === 'premium'
                  ? 'Premium · ilimitado'
                  : `${user.quotaUsed}/50 búsquedas`}
              </span>
              <button
                onClick={handleLogout}
                className="text-slate-600 hover:text-slate-900"
              >
                Salir
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-slate-600 hover:text-slate-900">
                Entrar
              </Link>
              <Link
                href="/register"
                className="rounded bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-800"
              >
                Crear cuenta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
