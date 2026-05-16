import type { Metadata } from 'next';
import { Header } from '@/components/Header';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'RadarPúblico — Oportunidades públicas en España',
  description:
    'RadarPúblico detecta, clasifica y resume oportunidades publicadas en BOE y boletines autonómicos: oposiciones, subvenciones, licitaciones y vigilancia de convocatorias.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full bg-white text-slate-900">
        <Providers>
          <Header />
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
