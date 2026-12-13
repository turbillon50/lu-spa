import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { packages, getPackage } from '../../../data/packages'

export const dynamicParams = false

export function generateStaticParams() {
  return packages.map((p) => ({ id: p.id }))
}

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const pkg = getPackage(params.id)
  if (!pkg) return { title: 'Experiencia no encontrada' }
  return {
    title: { absolute: `${pkg.name} · Lucienne Beauty Spa` },
    description: pkg.description,
    alternates: { canonical: `/experiencias/${pkg.id}` },
    openGraph: { title: `${pkg.name} · Lucienne Beauty Spa`, description: pkg.tagline, images: [pkg.image] },
  }
}

export default function PackagePage({ params }: { params: { id: string } }) {
  const pkg = getPackage(params.id)
  if (!pkg) notFound()
  const others = packages.filter((p) => p.id !== pkg.id).slice(0, 3)

  return (
    <div className="page-enter" style={{ background: 'var(--ivory)' }}>
      <div className="pkg-wrap" style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div className="pkg-hero" style={{ position: 'relative', height: 'min(56vh, 460px)', overflow: 'hidden', background: '#EFE1D9' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pkg.image} alt={pkg.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(26,18,9,0.78) 0%, rgba(26,18,9,0.05) 60%)' }} />
          <div style={{ position: 'absolute', left: 24, right: 24, bottom: 28 }}>
            {pkg.badge && <span style={{ display: 'inline-block', fontFamily: 'var(--font-montserrat)', fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#FEFCF8', background: 'rgba(201,160,140,0.35)', padding: '4px 10px', borderRadius: 12, marginBottom: 10, fontWeight: 600 }}>{pkg.badge}</span>}
            <h1 style={{ fontFamily: 'var(--font-cormorant)', fontSize: 'clamp(34px, 7vw, 54px)', color: '#FEFCF8', fontWeight: 400, lineHeight: 1.05 }}>{pkg.name}</h1>
            <p style={{ fontFamily: 'var(--font-pinyon)', fontSize: 24, color: 'rgba(250,245,240,0.9)', marginTop: 6 }}>{pkg.tagline}</p>
          </div>
        </div>

        <div className="pkg-body" style={{ padding: '28px 24px 48px', display: 'grid', gap: 28 }}>
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
              {[`${pkg.duration} min`, pkg.persons === 2 ? 'Para dos personas' : '1 persona'].map((chip) => (
                <span key={chip} style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--espresso)', background: 'rgba(237,230,217,0.7)', border: '1px solid rgba(201,160,140,0.25)', padding: '6px 12px', borderRadius: 16 }}>{chip}</span>
              ))}
            </div>
            <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 15, color: 'var(--cocoa)', lineHeight: 1.75, marginBottom: 22 }}>{pkg.description}</p>
            <h2 style={{ fontFamily: 'var(--font-cormorant)', fontSize: 24, color: 'var(--espresso)', marginBottom: 12, fontWeight: 500 }}>Incluye</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', display: 'grid', gap: 10 }}>
              {pkg.includes.map((item) => (
                <li key={item} style={{ display: 'flex', gap: 10, alignItems: 'center', fontFamily: 'var(--font-montserrat)', fontSize: 15, color: 'var(--espresso)' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--gold-deep)" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>
                  {item}
                </li>
              ))}
            </ul>
            <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: 'var(--cocoa)', lineHeight: 1.7 }}>{pkg.forWhom}</p>
          </div>

          <aside style={{ alignSelf: 'start', background: 'rgba(237,230,217,0.5)', border: '1px solid rgba(201,160,140,0.25)', borderRadius: 20, padding: '22px 20px' }}>
            <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)', marginBottom: 4 }}>Precio</p>
            <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: 36, color: 'var(--espresso)', fontWeight: 500, fontVariantNumeric: 'lining-nums tabular-nums', marginBottom: 18 }}>${pkg.price.toLocaleString('es-MX')}</p>
            <Link href={`/reservar?t=${pkg.id}`} style={{ display: 'block', textAlign: 'center', background: '#E07560', color: '#FEFCF8', padding: '15px', borderRadius: 24, textDecoration: 'none', fontFamily: 'var(--font-montserrat)', fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600, marginBottom: 10 }}>Reservar esta experiencia</Link>
            <Link href={`/gift-cards?pkg=${pkg.id}`} style={{ display: 'block', textAlign: 'center', color: 'var(--espresso)', padding: '13px', borderRadius: 24, textDecoration: 'none', fontFamily: 'var(--font-montserrat)', fontSize: 13, border: '1px solid rgba(44,31,23,0.25)' }}>Regalar esta experiencia</Link>
          </aside>
        </div>

        <section style={{ padding: '0 24px 60px' }}>
          <h2 style={{ fontFamily: 'var(--font-cormorant)', fontSize: 26, color: 'var(--espresso)', marginBottom: 14 }}>Otras experiencias</h2>
          <div className="pkg-others" style={{ display: 'grid', gap: 12 }}>
            {others.map((p) => (
              <Link key={p.id} href={`/experiencias/${p.id}`} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 12, borderRadius: 14, background: 'rgba(237,230,217,0.4)', border: '1px solid rgba(201,160,140,0.18)', textDecoration: 'none' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt="" loading="lazy" style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} />
                <span>
                  <span style={{ display: 'block', fontFamily: 'var(--font-cormorant)', fontSize: 19, color: 'var(--espresso)' }}>{p.name}</span>
                  <span style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)' }}>{p.duration} min · ${p.price.toLocaleString('es-MX')}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
