'use client'
import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useStore } from '../../lib/providers'
import { useUser } from '@clerk/nextjs'
import { useSiteContent } from '../../components/SiteContentProvider'
import { packages } from '../../data/packages'

const CLERK_KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

type DayKey = 'domingo' | 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado'
type Schedule = Record<DayKey, { open: string; close: string } | null>
const DAY_KEYS: DayKey[] = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const FALLBACK_SCHEDULE: Schedule = {
  domingo: { open: '10:00', close: '16:00' }, lunes: { open: '09:00', close: '20:00' },
  martes: { open: '09:00', close: '20:00' }, miercoles: { open: '09:00', close: '20:00' },
  jueves: { open: '09:00', close: '20:00' }, viernes: { open: '09:00', close: '20:00' },
  sabado: { open: '09:00', close: '18:00' },
}
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function pad(n: number) { return String(n).padStart(2, '0') }
function slots(day: { open: string; close: string } | null, duration = 60) {
  if (!day) return []
  const [oh, om] = day.open.split(':').map(Number)
  const [ch, cm] = day.close.split(':').map(Number)
  const out: string[] = []
  for (let t = oh * 60 + om; t + Math.max(30, duration) <= ch * 60 + cm; t += 60) out.push(`${pad(Math.floor(t / 60))}:${pad(t % 60)}`)
  return out
}
function prettyDate(iso: string) {
  if (!iso) return ''
  const d = new Date(`${iso}T12:00:00`)
  const s = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

type Service = { id: string; name: string; price: number; duration: number; image: string; group: string }

const eyebrow: React.CSSProperties = { fontFamily: 'var(--font-montserrat)', fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold-deep)', fontWeight: 600, marginBottom: 8 }
const h2: React.CSSProperties = { fontFamily: 'var(--font-cormorant)', fontSize: 30, color: 'var(--espresso)', marginBottom: 20, fontWeight: 400, lineHeight: 1.1 }
const primaryBtn = (enabled: boolean): React.CSSProperties => ({ width: '100%', minHeight: 50, background: enabled ? 'var(--espresso)' : 'rgba(140,122,107,0.2)', color: enabled ? '#FEFCF8' : '#6B5B4E', padding: '15px', borderRadius: 24, border: 'none', fontFamily: 'var(--font-montserrat)', fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600, cursor: enabled ? 'pointer' : 'not-allowed' })
const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: 'var(--cocoa)', fontFamily: 'var(--font-montserrat)', fontSize: 13, cursor: 'pointer', padding: '10px 0', marginBottom: 6, minHeight: 44 }

function ReservarContent() {
  const router = useRouter()
  const params = useSearchParams()
  const { setBookingItem, confirmBooking } = useStore()
  const { isSignedIn } = CLERK_KEY ? useUser() : { isSignedIn: false }
  const { treatments } = useSiteContent()

  const services: Service[] = useMemo(() => [
    ...treatments.map((t) => ({ id: t.id, name: t.name, price: t.price, duration: t.duration, image: t.image, group: 'Tratamientos' })),
    ...packages.map((p) => ({ id: p.id, name: p.name, price: p.price, duration: p.duration, image: p.image, group: 'Rituales y paquetes' })),
  ], [treatments])

  const paramId = params.get('t') || ''
  const fromParams: Service | null = paramId ? (services.find((s) => s.id === paramId) || {
    id: paramId,
    name: params.get('name') || paramId.replace(/-/g, ' '),
    price: Number(params.get('price') || 0),
    duration: Number(params.get('duration') || 60),
    image: '/img/relajate-2.jpg',
    group: '',
  }) : null

  const [service, setService] = useState<Service | null>(fromParams)
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(fromParams ? 1 : 0)
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [form, setForm] = useState({ nombre: '', email: '', telefono: '', notas: '', empresa: '' })
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [schedule, setSchedule] = useState<Schedule>(FALLBACK_SCHEDULE)
  const [full, setFull] = useState<string[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<null | { id: number; estado: string; token?: string }>(null)
  const [cancelState, setCancelState] = useState<'' | 'working' | 'done' | 'error'>('')

  useEffect(() => {
    fetch('/api/spa-info').then((r) => r.ok ? r.json() : null).then((info) => { if (info?.schedule) setSchedule(info.schedule) }).catch(() => {})
  }, [])

  useEffect(() => {
    if (service) setBookingItem({ treatmentId: service.id, treatmentName: service.name, price: service.price, duration: service.duration })
  }, [service, setBookingItem])

  useEffect(() => {
    if (!selectedDate) return
    setLoadingSlots(true)
    fetch(`/api/disponibilidad?fecha=${selectedDate}`).then((r) => r.ok ? r.json() : { llenos: [] })
      .then((d) => setFull(Array.isArray(d.llenos) ? d.llenos : [])).catch(() => setFull([]))
      .finally(() => setLoadingSlots(false))
  }, [selectedDate])

  const errors = {
    nombre: form.nombre.trim().length < 2 ? 'Escribe tu nombre' : '',
    email: !EMAIL_RE.test(form.email.trim()) ? 'Escribe un correo válido, ej. nombre@correo.com' : '',
    telefono: form.telefono.replace(/\D/g, '').length < 10 ? 'Escribe tu teléfono a 10 dígitos' : '',
  }
  const needContact = !isSignedIn
  const formOk = !needContact || (!errors.nombre && !errors.email && !errors.telefono)

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const firstDay = new Date(viewYear, viewMonth, 1).getDay()
  const canGoPrev = viewYear > today.getFullYear() || viewMonth > today.getMonth()
  const daySlots = selectedDate ? slots(schedule[DAY_KEYS[new Date(`${selectedDate}T12:00:00`).getDay()]], service?.duration) : []
  const now = new Date()
  const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  const visibleSlots = daySlots.filter((t) => selectedDate !== todayIso || Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) > now.getHours() * 60 + now.getMinutes() + 60)

  const handleConfirm = async () => {
    setTouched({ nombre: true, email: true, telefono: true })
    if (!service || !formOk || sending) return
    setSending(true); setError('')
    try {
      const res = await fetch('/api/reservas', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tratamientoSlug: service.id, fecha: selectedDate, hora: selectedTime, ...form }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'No pudimos registrar tu cita. Intenta de nuevo.')
        if (data.campo === 'hora') { setSelectedTime(''); setStep(3); setFull((f) => [...f, selectedTime]) }
        return
      }
      confirmBooking(selectedDate, selectedTime)
      setResult({ id: Number(data.reserva?.id), estado: String(data.reserva?.estado || ''), token: data.cancelToken })
    } catch {
      setError('Sin conexión. Revisa tu internet e intenta de nuevo.')
    } finally {
      setSending(false)
    }
  }

  const cancelRequest = async () => {
    if (!result?.token) return
    setCancelState('working')
    const res = await fetch(`/api/reservas/${result.id}?token=${encodeURIComponent(result.token)}`, { method: 'DELETE' }).catch(() => null)
    setCancelState(res?.ok ? 'done' : 'error')
  }

  if (result) {
    const pending = result.estado === 'pendiente'
    return (
      <div style={{ background: 'var(--ivory)', minHeight: '80dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', textAlign: 'center' }}>
        <svg width="80" height="80" viewBox="0 0 80 80" style={{ marginBottom: 24 }} aria-hidden="true">
          <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(201,160,140,0.15)" strokeWidth="1.5" />
          <circle cx="40" cy="40" r="34" fill="none" stroke="#C9A08C" strokeWidth="1.5" pathLength="1" strokeDasharray="1" strokeDashoffset="1" style={{ animation: 'drawCircle 0.9s cubic-bezier(.22,1,.36,1) 0.1s forwards', transformOrigin: 'center', transform: 'rotate(-90deg)' }} />
          <path d="M25 41 L35 51 L55 31" fill="none" stroke="#C9A08C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset="1" style={{ animation: 'drawPath 0.45s cubic-bezier(.22,1,.36,1) 0.85s forwards' }} />
        </svg>
        {cancelState === 'done' ? (
          <>
            <h1 style={{ ...h2, fontSize: 28 }}>Solicitud cancelada</h1>
            <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: 'var(--cocoa)', marginBottom: 24 }}>Borramos tu solicitud y tus datos de contacto.</p>
            <Link href="/home" style={{ ...primaryBtn(true), maxWidth: 320, textDecoration: 'none', display: 'block' }}>Volver al inicio</Link>
          </>
        ) : (
          <>
            <p style={{ fontFamily: 'var(--font-pinyon)', fontSize: 32, color: 'var(--cocoa)', marginBottom: 8 }}>{pending ? 'Recibimos tu solicitud.' : 'Tu momento está reservado.'}</p>
            <h1 style={{ fontFamily: 'var(--font-cormorant)', fontSize: 26, color: 'var(--espresso)', marginBottom: 12, fontWeight: 400, lineHeight: 1.15 }}>
              {pending ? 'El spa te contactará para confirmar tu cita.' : 'Tu experiencia Lucienne está confirmada.'}
            </h1>
            <div style={{ background: 'rgba(237,230,217,0.5)', border: '1px solid rgba(201,160,140,0.25)', borderRadius: 18, padding: '20px 24px', margin: '12px 0 24px', width: '100%', maxWidth: 360, textAlign: 'left' }}>
              <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: 22, color: 'var(--espresso)', marginBottom: 6, fontWeight: 500 }}>{service?.name}</p>
              <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: 'var(--espresso)', marginBottom: 4 }}>{prettyDate(selectedDate)} · {selectedTime} h</p>
              <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)' }}>Lucienne Beauty Spa · Paseos del Pedregal, CDMX</p>
              {pending && <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)', marginTop: 10 }}>Te buscaremos al {form.telefono} o en {form.email}.</p>}
            </div>
            {isSignedIn ? (
              <button onClick={() => router.push('/mi-lucienne')} style={{ ...primaryBtn(true), maxWidth: 320 }}>Ver mis reservas</button>
            ) : (
              <>
                <Link href="/home" style={{ ...primaryBtn(true), maxWidth: 320, textDecoration: 'none', display: 'block', marginBottom: 12 }}>Volver al inicio</Link>
                {result.token && (
                  <button onClick={cancelRequest} disabled={cancelState === 'working'} style={{ ...backBtn, textDecoration: 'underline' }}>
                    {cancelState === 'working' ? 'Cancelando…' : cancelState === 'error' ? 'No se pudo cancelar. Intenta de nuevo' : 'Me equivoqué, cancelar esta solicitud'}
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>
    )
  }

  const totalSteps = 4
  return (
    <div style={{ background: 'var(--ivory)' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div className="reservar-2col" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 40 }}>
          <div>
            <div style={{ padding: '24px 24px 0' }}>
              <div style={{ display: 'flex', gap: 4, marginBottom: 8 }} aria-hidden="true">
                {[1, 2, 3, 4].map((s) => (
                  <div key={s} style={{ flex: 1, height: 3, borderRadius: 2, background: s <= Math.max(step, 1) ? 'var(--espresso)' : 'rgba(140,122,107,0.2)', transition: 'background 0.3s' }} />
                ))}
              </div>
              <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 12, color: 'var(--cocoa)', marginBottom: 20 }}>Paso {Math.max(step, 1)} de {totalSteps}</p>
            </div>

            {step === 0 && (
              <div style={{ padding: '0 24px 40px' }}>
                <p style={eyebrow}>Paso 1 · Tratamiento</p>
                <h1 style={h2}>¿Qué experiencia quieres reservar?</h1>
                {['Tratamientos', 'Rituales y paquetes'].map((group) => (
                  <div key={group} style={{ marginBottom: 24 }}>
                    <h2 style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cocoa)', fontWeight: 600, marginBottom: 10 }}>{group}</h2>
                    <div className="reservar-picker" style={{ display: 'grid', gap: 8 }}>
                      {services.filter((s) => s.group === group).map((s) => (
                        <button key={s.id} onClick={() => { setService(s); setStep(1) }}
                          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, textAlign: 'left', padding: '14px 16px', minHeight: 56, borderRadius: 14, border: '1px solid rgba(201,160,140,0.25)', background: 'rgba(237,230,217,0.35)', cursor: 'pointer' }}>
                          <span>
                            <span style={{ display: 'block', fontFamily: 'var(--font-cormorant)', fontSize: 20, color: 'var(--espresso)', lineHeight: 1.15 }}>{s.name}</span>
                            <span style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)' }}>{s.duration} min</span>
                          </span>
                          {s.price > 0 && <span style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, fontWeight: 600, color: 'var(--espresso)', fontVariantNumeric: 'lining-nums tabular-nums', whiteSpace: 'nowrap' }}>${s.price.toLocaleString('es-MX')}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {step === 1 && service && (
              <div style={{ padding: '0 24px 40px' }}>
                <p style={eyebrow}>Paso 1 · Tratamiento</p>
                <h1 style={h2}>Confirma tu experiencia</h1>
                <div style={{ background: 'rgba(237,230,217,0.5)', border: '1px solid rgba(201,160,140,0.2)', borderRadius: 16, padding: '20px' }}>
                  <h2 style={{ fontFamily: 'var(--font-cormorant)', fontSize: 24, color: 'var(--espresso)', marginBottom: 6 }}>{service.name}</h2>
                  <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: 'var(--cocoa)', marginBottom: 12 }}>{service.duration} min · Lucienne Beauty Spa</p>
                  {service.price > 0 && <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: 26, color: 'var(--espresso)', fontVariantNumeric: 'lining-nums tabular-nums' }}>${service.price.toLocaleString('es-MX')}</p>}
                </div>
                <button onClick={() => setStep(2)} style={{ ...primaryBtn(true), background: '#E07560', marginTop: 24 }}>Siguiente: elegir fecha</button>
                <button onClick={() => { setStep(0); setService(null) }} style={backBtn}>Cambiar de tratamiento</button>
              </div>
            )}

            {step === 2 && (
              <div style={{ padding: '0 24px 40px' }}>
                <button onClick={() => setStep(1)} style={backBtn}>← Atrás</button>
                <p style={eyebrow}>Paso 2 · Fecha</p>
                <h1 style={h2}>¿Qué día es tu momento?</h1>
                <div style={{ marginBottom: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <button aria-label="Mes anterior" disabled={!canGoPrev} onClick={() => { if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1) } else setViewMonth((m) => m - 1) }} style={{ background: 'none', border: 'none', cursor: canGoPrev ? 'pointer' : 'not-allowed', color: canGoPrev ? 'var(--espresso)' : 'rgba(140,122,107,0.35)', fontSize: 22, width: 44, height: 44 }}>‹</button>
                    <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: 22, color: 'var(--espresso)' }}>{MONTHS[viewMonth]} {viewYear}</p>
                    <button aria-label="Mes siguiente" onClick={() => { if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1) } else setViewMonth((m) => m + 1) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--espresso)', fontSize: 22, width: 44, height: 44 }}>›</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 6 }}>
                    {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, i) => (
                      <p key={i} style={{ textAlign: 'center', fontFamily: 'var(--font-montserrat)', fontSize: 12, color: 'var(--cocoa)', padding: '4px 0' }}>{d}</p>
                    ))}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
                    {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
                    {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                      const date = new Date(viewYear, viewMonth, day)
                      const dateStr = `${viewYear}-${pad(viewMonth + 1)}-${pad(day)}`
                      const closed = !schedule[DAY_KEYS[date.getDay()]]
                      const disabled = date < today || closed
                      const isSelected = selectedDate === dateStr
                      return (
                        <button key={day} disabled={disabled} aria-label={`${prettyDate(dateStr)}${closed ? ', cerrado' : ''}`} aria-pressed={isSelected}
                          onClick={() => { setSelectedDate(dateStr); setSelectedTime('') }}
                          style={{ aspectRatio: '1/1', minHeight: 40, borderRadius: 10, border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', background: isSelected ? 'var(--espresso)' : disabled ? 'transparent' : 'rgba(237,230,217,0.5)', color: isSelected ? '#FEFCF8' : disabled ? 'rgba(140,122,107,0.4)' : 'var(--espresso)', fontFamily: 'var(--font-montserrat)', fontSize: 14, fontWeight: isSelected ? 600 : 400, textDecoration: closed && date >= today ? 'line-through' : 'none' }}>
                          {day}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <button disabled={!selectedDate} onClick={() => setStep(3)} style={primaryBtn(Boolean(selectedDate))}>
                  {selectedDate ? 'Siguiente: elegir horario' : 'Selecciona una fecha'}
                </button>
              </div>
            )}

            {step === 3 && (
              <div style={{ padding: '0 24px 40px' }}>
                <button onClick={() => setStep(2)} style={backBtn}>← Atrás</button>
                <p style={eyebrow}>Paso 3 · Horario</p>
                <h1 style={{ ...h2, marginBottom: 6 }}>¿A qué hora?</h1>
                <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: 'var(--cocoa)', marginBottom: 20 }}>{prettyDate(selectedDate)}</p>
                {error && <p role="alert" style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: '#A3392B', marginBottom: 12 }}>{error}</p>}
                {loadingSlots ? (
                  <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: 'var(--cocoa)', marginBottom: 24 }}>Revisando horarios disponibles…</p>
                ) : visibleSlots.length === 0 ? (
                  <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: 'var(--cocoa)', marginBottom: 24 }}>Ya no hay horarios ese día. Elige otra fecha.</p>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 24 }}>
                    {visibleSlots.map((t) => {
                      const occupied = full.includes(t)
                      const selected = selectedTime === t
                      return (
                        <button key={t} disabled={occupied} aria-pressed={selected} aria-label={occupied ? `${t}, ocupado` : t} onClick={() => { setSelectedTime(t); setError('') }}
                          style={{ padding: '14px 8px', minHeight: 48, borderRadius: 12, border: `1px solid ${selected ? 'rgba(44,31,23,0.6)' : 'rgba(201,160,140,0.3)'}`, background: selected ? 'var(--espresso)' : occupied ? 'rgba(237,230,217,0.2)' : 'rgba(237,230,217,0.45)', cursor: occupied ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-montserrat)', fontSize: 14, color: selected ? '#FEFCF8' : occupied ? 'rgba(140,122,107,0.45)' : 'var(--espresso)', fontVariantNumeric: 'tabular-nums', textDecoration: occupied ? 'line-through' : 'none' }}>
                          {t}
                        </button>
                      )
                    })}
                  </div>
                )}
                <button disabled={!selectedTime} onClick={() => setStep(4)} style={primaryBtn(Boolean(selectedTime))}>
                  {selectedTime ? 'Siguiente: tus datos' : 'Selecciona un horario'}
                </button>
              </div>
            )}

            {step === 4 && (
              <div style={{ padding: '0 24px 40px' }}>
                <button onClick={() => setStep(3)} style={backBtn}>← Atrás</button>
                <p style={eyebrow}>Paso 4 · Tus datos</p>
                <h1 style={h2}>{needContact ? '¿Cómo te contactamos?' : 'Último paso'}</h1>
                <form onSubmit={(e) => { e.preventDefault(); handleConfirm() }} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
                  {needContact && ([
                    { k: 'nombre' as const, label: 'Nombre completo', type: 'text', placeholder: 'Ej. Ana López', auto: 'name' },
                    { k: 'email' as const, label: 'Correo electrónico', type: 'email', placeholder: 'nombre@correo.com', auto: 'email' },
                    { k: 'telefono' as const, label: 'Teléfono o WhatsApp', type: 'tel', placeholder: '10 dígitos', auto: 'tel' },
                  ]).map((f) => {
                    const msg = touched[f.k] ? errors[f.k] : ''
                    return (
                      <label key={f.k} style={{ display: 'block' }}>
                        <span style={{ display: 'block', fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--espresso)', fontWeight: 500, marginBottom: 6 }}>{f.label}</span>
                        <input type={f.type} autoComplete={f.auto} inputMode={f.k === 'telefono' ? 'tel' : undefined} value={form[f.k]} placeholder={f.placeholder}
                          aria-invalid={Boolean(msg)} onBlur={() => setTouched((t) => ({ ...t, [f.k]: true }))}
                          onChange={(e) => setForm((prev) => ({ ...prev, [f.k]: e.target.value }))}
                          className="input-lucienne"
                          style={{ width: '100%', padding: '13px 14px', minHeight: 48, borderRadius: 12, border: `1px solid ${msg ? '#A3392B' : 'rgba(140,122,107,0.35)'}`, background: '#FFFDF9', fontFamily: 'var(--font-montserrat)', fontSize: 16, color: 'var(--espresso)', boxSizing: 'border-box' }} />
                        {msg && <span role="alert" style={{ display: 'block', fontFamily: 'var(--font-montserrat)', fontSize: 13, color: '#A3392B', marginTop: 6 }}>{msg}</span>}
                      </label>
                    )
                  })}
                  <label style={{ display: 'block' }}>
                    <span style={{ display: 'block', fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--espresso)', fontWeight: 500, marginBottom: 6 }}>Notas para el spa (opcional)</span>
                    <textarea value={form.notas} rows={3} maxLength={500} placeholder="Alergias, preferencias, etc." onChange={(e) => setForm((prev) => ({ ...prev, notas: e.target.value }))}
                      style={{ width: '100%', padding: '13px 14px', borderRadius: 12, border: '1px solid rgba(140,122,107,0.35)', background: '#FFFDF9', fontFamily: 'var(--font-montserrat)', fontSize: 16, color: 'var(--espresso)', boxSizing: 'border-box', resize: 'vertical' }} />
                  </label>
                  <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.empresa} onChange={(e) => setForm((p) => ({ ...p, empresa: e.target.value }))} style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
                  {error && <p role="alert" style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: '#A3392B' }}>{error}</p>}
                  <button type="submit" disabled={sending} style={primaryBtn(!sending)}>
                    {sending ? 'Enviando…' : needContact ? 'Solicitar cita' : 'Confirmar reserva'}
                  </button>
                  {needContact && (
                    <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)', lineHeight: 1.6 }}>
                      Sin cuenta, el spa te contacta para confirmar. ¿Ya eres clienta? <Link href="/login?redirect_url=/reservar" style={{ color: 'var(--espresso)', textDecoration: 'underline' }}>Entra a tu cuenta</Link>.
                    </p>
                  )}
                </form>
              </div>
            )}
          </div>

          <aside className="reservar-summary" style={{ display: 'none', padding: '24px' }} aria-label="Resumen de tu reserva">
            <div style={{ borderRadius: 20, overflow: 'hidden', border: '1px solid rgba(201,160,140,0.25)', background: 'rgba(237,230,217,0.35)' }}>
              <div style={{ height: 200, background: '#EFE1D9', position: 'relative', overflow: 'hidden' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={service?.image || '/img/relajate-2.jpg'} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} className="photo-warm" />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(26,18,9,0.65) 0%, transparent 60%)' }} />
                <p style={{ position: 'absolute', bottom: 16, left: 18, right: 18, fontFamily: 'var(--font-cormorant)', fontSize: 22, color: '#FEFCF8', fontWeight: 500 }}>{service?.name || 'Elige tu experiencia'}</p>
              </div>
              <div style={{ padding: '22px 20px' }}>
                {[
                  service ? ['Duración', `${service.duration} min`] : null,
                  selectedDate ? ['Fecha', prettyDate(selectedDate)] : null,
                  selectedTime ? ['Horario', `${selectedTime} h`] : null,
                ].filter(Boolean).map((row) => (
                  <div key={row![0]} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
                    <span style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)' }}>{row![0]}</span>
                    <span style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--espresso)', fontWeight: 600, textAlign: 'right' }}>{row![1]}</span>
                  </div>
                ))}
                <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)', borderTop: '1px solid rgba(201,160,140,0.2)', paddingTop: 14, marginTop: 4 }}>Lucienne Beauty Spa · Paseos del Pedregal, CDMX</p>
                {service && service.price > 0 && (
                  <div style={{ borderTop: '1px solid rgba(201,160,140,0.2)', paddingTop: 16, marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Total</span>
                    <span style={{ fontFamily: 'var(--font-cormorant)', fontSize: 28, color: 'var(--espresso)', fontWeight: 600, fontVariantNumeric: 'lining-nums tabular-nums' }}>${service.price.toLocaleString('es-MX')}</span>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

export default function ReservarPage() {
  return (
    <Suspense fallback={<div style={{ background: 'var(--ivory)', minHeight: '100dvh' }} />}>
      <ReservarContent />
    </Suspense>
  )
}
