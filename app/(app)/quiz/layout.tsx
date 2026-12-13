import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '¿Qué experiencia es para ti?',
  description: 'Cuatro preguntas para encontrar tu experiencia ideal.',
  alternates: { canonical: '/quiz' },
  openGraph: { title: '¿Qué experiencia es para ti? · Lucienne Beauty Spa', description: 'Cuatro preguntas para encontrar tu experiencia ideal.', url: '/quiz' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
