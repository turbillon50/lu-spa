import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Inicio',
  description: 'Spa boutique en Paseos del Pedregal, CDMX. Masajes, faciales y rituales.',
  alternates: { canonical: '/home' },
  openGraph: { title: 'Inicio · Lucienne Beauty Spa', description: 'Spa boutique en Paseos del Pedregal, CDMX. Masajes, faciales y rituales.', url: '/home' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
