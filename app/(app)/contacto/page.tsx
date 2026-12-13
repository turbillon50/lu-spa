import Link from 'next/link'
import { getSpaInfo, mapsUrl, formatPhone, DAY_LABELS, type DayKey, type SpaSchedule } from '../../lib/spa-info'

export const dynamic = 'force-dynamic'

const ORDER: DayKey[] = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']

// Agrupa días seguidos con el mismo horario: "Lunes – Viernes 9:00 – 20:00"
function groupSchedule(schedule: SpaSchedule) {
  const groups: { from: DayKey; to: DayKey; label: string }[] = []
  for (const day of ORDER) {
    const h = schedule[day]
    const label = h ? `${h.open.replace(/^0/, '')} – ${h.close.replace(/^0/, '')}` : 'Cerrado'
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.to = day
    else groups.push({ from: day, to: day, label })
  }
  return groups.map((g) => ({ dia: g.from === g.to ? DAY_LABELS[g.from] : `${DAY_LABELS[g.from]} – ${DAY_LABELS[g.to]}`, hrs: g.label }))
}

const card: React.CSSProperties = { background: 'rgba(237,230,217,0.45)', border: '1px solid rgba(201,160,140,0.2)', borderRadius: 16, padding: '20px' }
const label: React.CSSProperties = { fontFamily: 'var(--font-montserrat)', fontSize: 12, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--gold-deep)', fontWeight: 600, marginBottom: 12 }
const row: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', minHeight: 44, marginBottom: 6 }
const iconBox: React.CSSProperties = { width: 38, height: 38, borderRadius: '50%', background: 'rgba(201,160,140,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }
const rowText: React.CSSProperties = { fontFamily: 'var(--font-montserrat)', fontSize: 15, color: 'var(--espresso)' }

export default async function ContactoPage() {
  const { contact, schedule } = await getSpaInfo()
  const hours = groupSchedule(schedule)
  const hasDirect = Boolean(contact.telefono || contact.email || contact.instagram)
  const addressLines = contact.direccion.split(',').map((s) => s.trim()).filter(Boolean)

  return (
    <div style={{ background: 'var(--ivory)' }}>
      <div className="contacto-wrap" style={{ maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ padding: '40px 22px 28px' }}>
          <p style={label}>Encuéntranos</p>
          <h1 style={{ fontFamily: 'var(--font-cormorant)', fontSize: 38, color: 'var(--espresso)', fontWeight: 300, lineHeight: 1.1, marginBottom: 6 }}>Contacto</h1>
          <p style={{ fontFamily: 'var(--font-pinyon)', fontSize: 24, color: 'var(--cocoa)' }}>Estamos cerca.</p>
        </div>

        <div className="contacto-grid" style={{ display: 'grid', gap: 12, padding: '0 22px 28px' }}>
          <div style={card}>
            <p style={label}>Dirección</p>
            <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: 21, color: 'var(--espresso)', lineHeight: 1.35, marginBottom: 16 }}>
              {addressLines.map((line, i) => <span key={i} style={{ display: 'block' }}>{line}</span>)}
            </p>
            <a href={mapsUrl(contact)} target="_blank" rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, background: 'var(--espresso)', color: '#FEFCF8', padding: '10px 18px', borderRadius: 22, textDecoration: 'none', fontFamily: 'var(--font-montserrat)', fontSize: 13, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>
              Cómo llegar
            </a>
          </div>

          <div style={card}>
            <p style={label}>Horarios</p>
            {hours.map((h) => (
              <div key={h.dia} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
                <span style={{ fontFamily: 'var(--font-montserrat)', fontSize: 15, color: 'var(--cocoa)' }}>{h.dia}</span>
                <span style={{ fontFamily: 'var(--font-montserrat)', fontSize: 15, color: 'var(--espresso)', fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>{h.hrs}</span>
              </div>
            ))}
          </div>

          <div style={card}>
            <p style={label}>Contacto directo</p>
            {contact.telefono && (
              <a href={`tel:+${contact.telefono}`} style={row}>
                <span style={iconBox}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold-deep)" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 11.5a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .82h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.09 8.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/></svg></span>
                <span style={rowText}>{formatPhone(contact.telefono)}</span>
              </a>
            )}
            {contact.email && (
              <a href={`mailto:${contact.email}`} style={row}>
                <span style={iconBox}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold-deep)" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 6 10-6"/></svg></span>
                <span style={rowText}>{contact.email}</span>
              </a>
            )}
            {contact.instagram && (
              <a href={`https://instagram.com/${contact.instagram}`} target="_blank" rel="noopener noreferrer" style={row}>
                <span style={iconBox}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold-deep)" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg></span>
                <span style={rowText}>@{contact.instagram}</span>
              </a>
            )}
            <Link href="/mensajes" style={row}>
              <span style={iconBox}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold-deep)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg></span>
              <span style={rowText}>Escríbenos desde la app</span>
            </Link>
            {!hasDirect && (
              <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: 'var(--cocoa)', lineHeight: 1.6, marginTop: 8 }}>
                También puedes <Link href="/reservar" style={{ color: 'var(--espresso)', textDecoration: 'underline' }}>pedir tu cita en línea</Link> y el spa te contacta.
              </p>
            )}
          </div>
        </div>

        <div style={{ padding: '0 22px 60px', maxWidth: 520 }}>
          {contact.whatsapp && (
            <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: '#1E7E45', color: '#fff', padding: '15px', minHeight: 50, borderRadius: 24, textDecoration: 'none', fontFamily: 'var(--font-montserrat)', fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 700, marginBottom: 10 }}>
              Escríbenos por WhatsApp
            </a>
          )}
          {contact.telefono && (
            <a href={`tel:+${contact.telefono}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--espresso)', padding: '14px', minHeight: 50, borderRadius: 24, textDecoration: 'none', fontFamily: 'var(--font-montserrat)', fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', border: '1px solid rgba(44,31,23,0.3)', marginBottom: 10 }}>
              Llamar al spa
            </a>
          )}
          <Link href="/reservar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#E07560', color: '#FEFCF8', padding: '15px', minHeight: 50, borderRadius: 24, textDecoration: 'none', fontFamily: 'var(--font-montserrat)', fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>
            Reservar en línea
          </Link>
        </div>
      </div>
    </div>
  )
}
