import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Servicios',
  description: 'Todos los servicios de Lucienne Beauty Spa por categoría.',
  alternates: { canonical: '/services' },
  openGraph: { title: 'Servicios · Lucienne Beauty Spa', description: 'Todos los servicios de Lucienne Beauty Spa por categoría.', url: '/services' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
