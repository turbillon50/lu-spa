import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Buscar',
  description: 'Busca tratamientos y experiencias en Lucienne Beauty Spa.',
  alternates: { canonical: '/buscar' },
  openGraph: { title: 'Buscar · Lucienne Beauty Spa', description: 'Busca tratamientos y experiencias en Lucienne Beauty Spa.', url: '/buscar' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
