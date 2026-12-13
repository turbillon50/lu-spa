import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Relajación',
  description: 'Masajes y rituales para descansar de verdad.',
  alternates: { canonical: '/relajate' },
  openGraph: { title: 'Relajación · Lucienne Beauty Spa', description: 'Masajes y rituales para descansar de verdad.', url: '/relajate' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
