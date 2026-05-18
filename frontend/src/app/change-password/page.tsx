'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, loading: authLoading, refresh } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login?next=%2Fchange-password');
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return <p className="mx-auto max-w-md px-4 py-12 text-slate-500">Cargando…</p>;
  }

  const isForced = user.mustChangePassword;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirm) {
      setError('La nueva contraseña y su confirmación no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      await api.changePassword(newPassword, isForced ? undefined : currentPassword);
      setSuccess(true);
      // Refresca el user en contexto para que mustChangePassword pase a false
      await refresh();
      // Pequeña pausa para que el usuario vea el mensaje y luego le sacamos del flujo
      setTimeout(() => router.replace('/opportunities'), 1200);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Error de red';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto mt-12 max-w-md px-4">
      {isForced && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <strong className="block font-semibold">Estás usando una contraseña temporal.</strong>
          Crea una contraseña nueva para seguir usando RadarPúblico.
        </div>
      )}

      <h1 className="mb-1 text-2xl font-semibold tracking-tight text-slate-900">
        {isForced ? 'Crear contraseña nueva' : 'Cambiar contraseña'}
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        {isForced
          ? 'Tu administrador ha restablecido tu acceso. Define tu propia contraseña.'
          : 'Introduce tu contraseña actual y la nueva contraseña que quieres usar.'}
      </p>

      <form onSubmit={onSubmit} className="space-y-4">
        {!isForced && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Contraseña actual
            </span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </label>
        )}

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Nueva contraseña <span className="text-slate-400">(mín. 8 caracteres)</span>
          </span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Confirmar nueva contraseña
          </span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </label>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Contraseña actualizada. Redirigiendo…
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || success}
          className="w-full rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? 'Guardando…' : 'Guardar nueva contraseña'}
        </button>

        {!isForced && (
          <Link
            href="/opportunities"
            className="block text-center text-sm text-slate-500 hover:text-slate-900"
          >
            Cancelar
          </Link>
        )}
      </form>
    </div>
  );
}
