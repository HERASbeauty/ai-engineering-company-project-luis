import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import { AppHeader } from '@/components/layout/AppHeader';
import './globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });
const spaceGrotesk = Space_Grotesk({ variable: '--font-space-grotesk', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'TrackFlow Talent · Pipeline de selección',
  description: 'Herramienta interna del equipo de People & Talent de TrackFlow para seguir las candidaturas.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <AppHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
        <footer className="border-t border-steel/30 py-5 text-center text-xs text-deep-ocean/60">
          TrackFlow Tech · Herramienta interna de People &amp; Talent · Datos servidos por la API del tracker
        </footer>
      </body>
    </html>
  );
}
