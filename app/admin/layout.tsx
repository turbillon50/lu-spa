import './admin.css'
import type { Metadata } from 'next'
import AdminShell from './_components/AdminShell'

export const metadata: Metadata = {
  title: { default: 'Panel', template: '%s · Panel Lucienne' },
  robots: { index: false, follow: false, nocache: true },
  manifest: '/admin-manifest.json',
  appleWebApp: { capable: true, title: 'Panel Lucienne', statusBarStyle: 'black-translucent' },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>
}
