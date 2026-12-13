import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Transformación',
  description: 'Tecnología estética en Lucienne Beauty Spa.',
  alternates: { canonical: '/transforma' },
  openGraph: { title: 'Transformación · Lucienne Beauty Spa', description: 'Tecnología estética en Lucienne Beauty Spa.', url: '/transforma' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
