import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Preguntas frecuentes',
  description: 'Resolvemos tus dudas sobre citas, tratamientos y membresías.',
  alternates: { canonical: '/faq' },
  openGraph: { title: 'Preguntas frecuentes · Lucienne Beauty Spa', description: 'Resolvemos tus dudas sobre citas, tratamientos y membresías.', url: '/faq' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
