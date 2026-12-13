import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Tarjetas de regalo',
  description: 'Regala una experiencia Lucienne.',
  alternates: { canonical: '/gift-cards' },
  openGraph: { title: 'Tarjetas de regalo · Lucienne Beauty Spa', description: 'Regala una experiencia Lucienne.', url: '/gift-cards' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
