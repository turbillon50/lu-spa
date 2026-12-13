import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Contacto',
  description: 'Dirección, horario y formas de contactar a Lucienne Beauty Spa.',
  alternates: { canonical: '/contacto' },
  openGraph: { title: 'Contacto · Lucienne Beauty Spa', description: 'Dirección, horario y formas de contactar a Lucienne Beauty Spa.', url: '/contacto' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
