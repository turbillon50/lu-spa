import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/mi-lucienne', '/sso-callback', '/checkout'] }],
    sitemap: 'https://luciennespa.beauty/sitemap.xml',
    host: 'https://luciennespa.beauty',
  }
}
