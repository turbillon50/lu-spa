import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Reservar cita',
  description: 'Elige tu experiencia, fecha y horario en Lucienne Beauty Spa.',
  alternates: { canonical: '/reservar' },
  openGraph: { title: 'Reservar cita · Lucienne Beauty Spa', description: 'Elige tu experiencia, fecha y horario en Lucienne Beauty Spa.', url: '/reservar' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
