import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Membresía',
  description: 'Planes de membresía de Lucienne Beauty Spa.',
  alternates: { canonical: '/membresia' },
  openGraph: { title: 'Membresía · Lucienne Beauty Spa', description: 'Planes de membresía de Lucienne Beauty Spa.', url: '/membresia' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
