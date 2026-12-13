import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Conócenos',
  description: 'La historia y la filosofía de Lucienne Beauty Spa.',
  alternates: { canonical: '/conocenos' },
  openGraph: { title: 'Conócenos · Lucienne Beauty Spa', description: 'La historia y la filosofía de Lucienne Beauty Spa.', url: '/conocenos' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
