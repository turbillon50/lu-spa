import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Journal',
  description: 'Artículos de bienestar y cuidado de la piel.',
  alternates: { canonical: '/journal' },
  openGraph: { title: 'Journal · Lucienne Beauty Spa', description: 'Artículos de bienestar y cuidado de la piel.', url: '/journal' },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
