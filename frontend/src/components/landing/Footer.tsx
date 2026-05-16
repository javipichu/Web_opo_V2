import Link from 'next/link';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-10 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-sm">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-600 text-xs font-bold text-white">
              R
            </span>
            <span className="text-base font-semibold text-slate-900">RadarPúblico</span>
          </div>
          <p className="mt-3 text-sm text-slate-600">
            Oportunidades públicas en España: oposiciones, subvenciones, licitaciones
            y vigilancia de convocatorias.
          </p>
        </div>

        <nav className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm sm:grid-cols-3">
          <Link href="/opportunities" className="text-slate-600 hover:text-slate-900">
            Oportunidades
          </Link>
          <Link href="/#categorias" className="text-slate-600 hover:text-slate-900">
            Categorías
          </Link>
          <Link href="/#fuentes" className="text-slate-600 hover:text-slate-900">
            Fuentes
          </Link>
          <Link href="/tracking" className="text-slate-600 hover:text-slate-900">
            Vigilancia
          </Link>
          <Link href="/login" className="text-slate-600 hover:text-slate-900">
            Iniciar sesión
          </Link>
          <Link href="/register" className="text-slate-600 hover:text-slate-900">
            Crear cuenta
          </Link>
        </nav>
      </div>
      <div className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 text-xs text-slate-500">
          <span>© {year} RadarPúblico</span>
          <span>Datos públicos del BOE y boletines autonómicos</span>
        </div>
      </div>
    </footer>
  );
}
