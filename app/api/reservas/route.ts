import { NextRequest, NextResponse } from 'next/server'
import { auth, currentUser } from '@clerk/nextjs/server'
import { sql } from '../../lib/db'
import { getSpaInfo, timeSlots, DAY_KEYS } from '../../lib/spa-info'
import { cancelToken } from '../../lib/visit-token'
import { treatments } from '../../data/treatments'
import { packages } from '../../data/packages'

export const dynamic = 'force-dynamic'

const CLERK_ENABLED = Boolean(process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Límite sencillo por IP para visitantes (por instancia).
const hits = new Map<string, number[]>()
function rateLimited(ip: string, max = 6, windowMs = 10 * 60 * 1000) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs)
  list.push(now)
  hits.set(ip, list)
  return list.length > max
}

async function sessionUserId(): Promise<string | null> {
  if (!CLERK_ENABLED) return null
  try { return (await auth()).userId } catch { return null }
}

// Clienta con sesión real de Clerk (la identidad nunca sale del navegador).
async function clienteFromSession(userId: string): Promise<number> {
  const existing = await sql`SELECT id FROM clientes WHERE clerk_user_id = ${userId}`
  if (existing.length > 0) return existing[0].id as number
  const user = await currentUser()
  const email = user?.primaryEmailAddress?.emailAddress || null
  const inserted = await sql`
    INSERT INTO clientes (clerk_user_id, nombre, apellido, email)
    VALUES (${userId}, ${user?.firstName || null}, ${user?.lastName || null}, ${email})
    ON CONFLICT (clerk_user_id) DO UPDATE SET email = EXCLUDED.email
    RETURNING id
  `
  return inserted[0].id as number
}

// Visitante sin cuenta: queda como clienta "visita:<correo>" para que el spa la vea y la confirme.
async function clienteFromVisitor(nombre: string, email: string, telefono: string): Promise<number> {
  const key = `visita:${email.toLowerCase()}`
  const [first, ...rest] = nombre.split(' ')
  const inserted = await sql`
    INSERT INTO clientes (clerk_user_id, nombre, apellido, email, telefono)
    VALUES (${key}, ${first}, ${rest.join(' ') || null}, ${email.toLowerCase()}, ${telefono})
    ON CONFLICT (clerk_user_id) DO UPDATE SET nombre = EXCLUDED.nombre, apellido = EXCLUDED.apellido, telefono = EXCLUDED.telefono
    RETURNING id
  `
  return inserted[0].id as number
}

function serviceName(slug: string) {
  return treatments.find((t) => t.id === slug)?.name
    || packages.find((p) => p.id === slug)?.name
    || slug.replace(/-/g, ' ')
}

export async function GET() {
  const userId = await sessionUserId()
  if (!userId) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  try {
    const clienteId = await clienteFromSession(userId)
    const rows = await sql`
      SELECT r.id, r.fecha, r.hora, r.estado, r.notas,
             COALESCE(t.nombre, 'Experiencia Lucienne') AS tratamiento, t.precio, t.duracion_min
      FROM reservas r
      LEFT JOIN tratamientos t ON t.id = r.tratamiento_id
      WHERE r.cliente_id = ${clienteId}
      ORDER BY r.fecha DESC, r.hora DESC
    `
    return NextResponse.json({ reservas: rows })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Error al leer reservas' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 }) }

  const tratamientoSlug = String(body.tratamientoSlug || '').trim().slice(0, 80)
  const fecha = String(body.fecha || '')
  const hora = String(body.hora || '')
  const notasUsuario = String(body.notas || '').trim().slice(0, 500)
  const nombre = String(body.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 80)
  const email = String(body.email || '').trim().slice(0, 120)
  const telefono = String(body.telefono || '').replace(/[^\d+]/g, '').slice(0, 16)

  if (body.empresa) return NextResponse.json({ error: 'No se pudo registrar' }, { status: 400 }) // campo trampa anti-bots
  if (!tratamientoSlug || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora)) {
    return NextResponse.json({ error: 'Faltan datos de la cita' }, { status: 400 })
  }

  const day = new Date(`${fecha}T12:00:00`)
  const todayMx = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Mexico_City' }))
  todayMx.setHours(0, 0, 0, 0)
  if (Number.isNaN(day.getTime()) || day < todayMx) {
    return NextResponse.json({ error: 'Elige una fecha a partir de hoy', campo: 'fecha' }, { status: 400 })
  }
  const { schedule } = await getSpaInfo()
  if (!timeSlots(schedule[DAY_KEYS[day.getDay()]]).includes(hora)) {
    return NextResponse.json({ error: 'Ese horario está fuera del horario del spa', campo: 'hora' }, { status: 400 })
  }

  const userId = await sessionUserId()
  if (!userId) {
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'anon'
    if (rateLimited(ip)) return NextResponse.json({ error: 'Demasiados intentos. Intenta en unos minutos.' }, { status: 429 })
    if (nombre.length < 2) return NextResponse.json({ error: 'Escribe tu nombre', campo: 'nombre' }, { status: 400 })
    if (!EMAIL_RE.test(email)) return NextResponse.json({ error: 'Revisa tu correo', campo: 'email' }, { status: 400 })
    if (telefono.replace(/\D/g, '').length < 10) return NextResponse.json({ error: 'Escribe tu teléfono a 10 dígitos', campo: 'telefono' }, { status: 400 })
  }

  try {
    const [taken, rooms] = await Promise.all([
      sql`SELECT count(*)::int AS n FROM reservas WHERE fecha = ${fecha} AND left(hora::text, 5) = ${hora} AND estado NOT IN ('cancelada','no-show')`,
      sql`SELECT COALESCE(sum(capacidad),0)::int AS cap FROM cabinas WHERE activa IS TRUE`.catch(() => [{ cap: 0 }]),
    ])
    if (Number(taken[0]?.n || 0) >= Math.max(1, Number(rooms[0]?.cap || 0))) {
      return NextResponse.json({ error: 'Ese horario se acaba de ocupar. Elige otro.', campo: 'hora' }, { status: 409 })
    }

    const clienteId = userId ? await clienteFromSession(userId) : await clienteFromVisitor(nombre, email, telefono)
    const tratamiento = await sql`SELECT id FROM tratamientos WHERE slug = ${tratamientoSlug}`
    const tratamientoId = tratamiento[0]?.id ?? null
    const notas = [
      tratamientoId ? '' : `Experiencia: ${serviceName(tratamientoSlug)}`,
      notasUsuario,
      userId ? '' : `Contacto: ${nombre} · ${email} · ${telefono}`,
    ].filter(Boolean).join(' · ')
    const estado = userId ? 'confirmada' : 'pendiente'
    const origen = userId ? 'app' : 'web-visitante'

    const inserted = await sql`
      INSERT INTO reservas (cliente_id, tratamiento_id, fecha, hora, notas, estado, origen)
      VALUES (${clienteId}, ${tratamientoId}, ${fecha}, ${hora}, ${notas || null}, ${estado}, ${origen})
      RETURNING id, fecha, hora, estado
    `
    const reserva = inserted[0]
    return NextResponse.json({
      reserva,
      cancelToken: userId ? undefined : cancelToken(Number(reserva.id)),
    }, { status: 201 })
  } catch (err) {
    console.error('reserva', err)
    return NextResponse.json({ error: 'No pudimos registrar tu cita. Intenta de nuevo en un momento.' }, { status: 500 })
  }
}
