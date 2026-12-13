import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Renovación facial',
  description: 'Faciales y diagnóstico de piel en Lucienne Beauty Spa, Paseos del Pedregal.',
  alternates: { canonical: '/renueva' },
  openGraph: { title: 'Renovación facial · Lucienne Beauty Spa', description: 'Faciales y diagnóstico de piel en Lucienne Beauty Spa, Paseos del Pedregal.', url: '/renueva' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
