import type { MetadataRoute } from 'next'
import { packages } from './data/packages'
import { journalArticles as articles } from './data/journal'

const BASE = 'https://luciennespa.beauty'
const PAGES = ['/home', '/experiencias', '/relajate', '/renueva', '/transforma', '/para-dos', '/services', '/reservar', '/membresia', '/gift-cards', '/conocenos', '/galeria', '/journal', '/faq', '/contacto', '/quiz']

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return [
    ...PAGES.map((path) => ({ url: `${BASE}${path}`, lastModified: now, changeFrequency: 'weekly' as const, priority: path === '/home' ? 1 : 0.7 })),
    ...packages.map((p) => ({ url: `${BASE}/experiencias/${p.id}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...articles.map((a) => ({ url: `${BASE}/journal/${a.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.5 })),
  ]
}
