'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';

// Rutas donde es legítimo estar aunque mustChangePassword sea true.
const ALLOWED_WHILE_FORCED = new Set(['/change-password', '/login', '/register']);

// Si el usuario está logueado con must_change_password=true, lo redirigimos a
// /change-password antes de dejarle navegar a ninguna otra ruta. El backend no
// fuerza este flujo (la temp es válida), pero la UX queda blindada en el cliente.
export function PasswordChangeGuard() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!user) return;
    if (!user.mustChangePassword) return;
    if (ALLOWED_WHILE_FORCED.has(pathname)) return;
    router.replace('/change-password');
  }, [user, pathname, router]);

  return null;
}
