'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { AdminUser, AdminUserPatch } from '@/lib/types';

export default function AdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<number | null>(null);
  const [tempCredential, setTempCredential] = useState<{
    email: string;
    temp_password: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Sin sesión: a /login. Logueado pero no admin: bloqueado en pantalla.
  useEffect(() => {
    if (!authLoading && !user) router.replace('/login?next=%2Fadmin');
  }, [user, authLoading, router]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { users } = await api.adminListUsers();
      setUsers(users);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Error de red';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') fetchUsers();
  }, [user, fetchUsers]);

  const patch = async (id: number, payload: AdminUserPatch) => {
    setActingId(id);
    setError(null);
    try {
      const { user: updated } = await api.adminPatchUser(id, payload);
      setUsers((prev) => prev?.map((u) => (u.id === id ? { ...u, ...updated } : u)) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error de red');
    } finally {
      setActingId(null);
    }
  };

  const resetPassword = async (target: AdminUser) => {
    if (
      !confirm(
        `¿Restablecer la contraseña de ${target.email}?\n\n` +
          `Se generará una contraseña temporal. El usuario tendrá que cambiarla en su próximo login.`,
      )
    )
      return;
    setActingId(target.id);
    setError(null);
    setCopied(false);
    try {
      const r = await api.adminResetPassword(target.id);
      setTempCredential(r);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error de red');
    } finally {
      setActingId(null);
    }
  };

  const copyTempPassword = async () => {
    if (!tempCredential) return;
    try {
      await navigator.clipboard.writeText(tempCredential.temp_password);
      setCopied(true);
    } catch {
      setError('No se pudo copiar al portapapeles. Cópiala a mano.');
    }
  };

  const remove = async (target: AdminUser) => {
    if (!confirm(`¿Eliminar al usuario ${target.email}? Esta acción no se puede deshacer.`))
      return;
    setActingId(target.id);
    setError(null);
    try {
      await api.adminDeleteUser(target.id);
      setUsers((prev) => prev?.filter((u) => u.id !== target.id) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error de red');
    } finally {
      setActingId(null);
    }
  };

  if (authLoading || !user) {
    return <p className="mx-auto max-w-6xl px-4 py-8 text-slate-500">Cargando…</p>;
  }

  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">Acceso restringido</h1>
        <p className="mt-3 text-sm text-slate-600">
          Esta sección es solo para administradores del sistema.
        </p>
        <Link
          href="/opportunities"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Volver a oportunidades
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Admin · Usuarios</h1>
          <p className="mt-1 text-sm text-slate-600">
            {users
              ? `${users.length} usuario${users.length === 1 ? '' : 's'} registrado${users.length === 1 ? '' : 's'}.`
              : 'Cargando…'}
          </p>
        </div>
        <button
          onClick={fetchUsers}
          disabled={loading}
          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-slate-400 disabled:opacity-50"
        >
          Recargar
        </button>
      </header>

      {error && (
        <p className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading && !users && <p className="text-sm text-slate-500">Cargando…</p>}

      {users && users.length === 0 && (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-500">
          Sin usuarios todavía.
        </p>
      )}

      {users && users.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Cuota</th>
                <th className="px-4 py-3">Alertas</th>
                <th className="px-4 py-3">Alta</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isMe = u.id === user.id;
                const busy = actingId === u.id;
                return (
                  <tr
                    key={u.id}
                    className={`border-b border-slate-100 last:border-b-0 ${busy ? 'opacity-50' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{u.email}</div>
                      {isMe && (
                        <div className="text-xs text-slate-400">tu cuenta</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          u.role === 'admin'
                            ? 'rounded bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700'
                            : 'rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700'
                        }
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          u.plan === 'premium'
                            ? 'rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700'
                            : 'rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700'
                        }
                      >
                        {u.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {u.plan === 'premium' ? '∞' : `${u.quota_used}/50`}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{u.alerts_count}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {u.created_at.split(' ')[0]}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          onClick={() =>
                            patch(u.id, { plan: u.plan === 'free' ? 'premium' : 'free' })
                          }
                          disabled={busy}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:border-slate-400"
                        >
                          {u.plan === 'free' ? '→ Premium' : '→ Free'}
                        </button>
                        <button
                          onClick={() => patch(u.id, { quota_used: 0 })}
                          disabled={busy || u.quota_used === 0}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:border-slate-400 disabled:opacity-40"
                          title="Resetear cuota usada a 0"
                        >
                          Reset cuota
                        </button>
                        <button
                          onClick={() =>
                            patch(u.id, { role: u.role === 'user' ? 'admin' : 'user' })
                          }
                          disabled={busy || isMe}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:border-slate-400 disabled:opacity-40"
                          title={
                            isMe
                              ? 'Usa el CLI para auto-degradarte (evita errores)'
                              : u.role === 'user'
                                ? 'Promover a admin'
                                : 'Degradar a user'
                          }
                        >
                          {u.role === 'user' ? '→ Admin' : '→ User'}
                        </button>
                        <button
                          onClick={() => resetPassword(u)}
                          disabled={busy || isMe}
                          className="rounded-lg border border-amber-200 bg-white px-2 py-1 text-xs text-amber-700 hover:border-amber-400 disabled:opacity-40"
                          title={
                            isMe
                              ? 'Cambia tu propia contraseña desde el menú normal'
                              : 'Generar contraseña temporal'
                          }
                        >
                          Reset pwd
                        </button>
                        <button
                          onClick={() => remove(u)}
                          disabled={busy || isMe}
                          className="rounded-lg border border-red-200 bg-white px-2 py-1 text-xs text-red-700 hover:border-red-400 disabled:opacity-40"
                          title={isMe ? 'No puedes eliminarte a ti mismo' : 'Eliminar usuario'}
                        >
                          Borrar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tempCredential && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Solo se muestra una vez
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Contraseña temporal generada</h2>
            <p className="mt-1 text-sm text-slate-600">
              Comunícasela a <strong>{tempCredential.email}</strong> por un canal privado. La
              usará una sola vez y se le obligará a crear una nueva.
            </p>

            <div className="mt-4 flex items-center gap-2">
              <code className="flex-1 rounded-xl bg-slate-100 px-3 py-2 text-base tracking-wider text-slate-900">
                {tempCredential.temp_password}
              </code>
              <button
                onClick={copyTempPassword}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-slate-400"
              >
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => {
                  setTempCredential(null);
                  setCopied(false);
                }}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
