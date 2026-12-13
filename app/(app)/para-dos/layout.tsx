import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Experiencias para dos',
  description: 'Rituales en pareja en Lucienne Beauty Spa.',
  alternates: { canonical: '/para-dos' },
  openGraph: { title: 'Experiencias para dos · Lucienne Beauty Spa', description: 'Rituales en pareja en Lucienne Beauty Spa.', url: '/para-dos' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
