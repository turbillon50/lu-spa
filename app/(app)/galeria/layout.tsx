import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Galería',
  description: 'Conoce los espacios de Lucienne Beauty Spa.',
  alternates: { canonical: '/galeria' },
  openGraph: { title: 'Galería · Lucienne Beauty Spa', description: 'Conoce los espacios de Lucienne Beauty Spa.', url: '/galeria' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
