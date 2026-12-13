import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Experiencias',
  description: 'Catálogo completo de tratamientos, rituales y paquetes.',
  alternates: { canonical: '/experiencias' },
  openGraph: { title: 'Experiencias · Lucienne Beauty Spa', description: 'Catálogo completo de tratamientos, rituales y paquetes.', url: '/experiencias' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
