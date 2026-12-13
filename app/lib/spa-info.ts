import { cache } from 'react'
import { sql } from './db'

// Datos públicos del spa. Se editan desde el panel (Configuración) y viven
// en spa_config. Mientras el spa no los capture, los campos van vacíos y la
// app NO muestra teléfonos ni correos inventados: solo lo que ya es real.

export type SpaContact = {
  telefono: string   // solo dígitos con lada, ej. 5215512345678
  whatsapp: string   // solo dígitos con lada
  email: string
  instagram: string  // sin @
  direccion: string
  mapa: string       // liga a Google Maps (opcional)
}

export type DayKey = 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado' | 'domingo'
export type SpaSchedule = Record<DayKey, { open: string; close: string } | null>

export type SpaInfo = { contact: SpaContact; schedule: SpaSchedule; scheduleFromPanel: boolean }

export const DAY_KEYS: DayKey[] = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
export const DAY_LABELS: Record<DayKey, string> = {
  lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves',
  viernes: 'Viernes', sabado: 'Sábado', domingo: 'Domingo',
}

export const DEFAULT_CONTACT: SpaContact = {
  telefono: '',
  whatsapp: '',
  email: '',
  instagram: '',
  direccion: 'Av. Periférico Sur 3720, Paseos del Pedregal, Ciudad de México, CDMX 04500',
  mapa: '',
}

// Horario que la app ya publicaba. El panel lo reemplaza en cuanto se guarda.
export const DEFAULT_SCHEDULE: SpaSchedule = {
  lunes: { open: '09:00', close: '20:00' },
  martes: { open: '09:00', close: '20:00' },
  miercoles: { open: '09:00', close: '20:00' },
  jueves: { open: '09:00', close: '20:00' },
  viernes: { open: '09:00', close: '20:00' },
  sabado: { open: '09:00', close: '18:00' },
  domingo: { open: '10:00', close: '16:00' },
}

const digits = (value: unknown) => String(value ?? '').replace(/\D/g, '').slice(0, 15)
const text = (value: unknown, max = 200) => String(value ?? '').trim().slice(0, max)

export function cleanContact(raw: Record<string, unknown>): SpaContact {
  return {
    telefono: digits(raw.telefono),
    whatsapp: digits(raw.whatsapp),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(raw.email)) ? text(raw.email) : '',
    instagram: text(raw.instagram, 60).replace(/^@/, '').replace(/[^a-zA-Z0-9._]/g, ''),
    direccion: text(raw.direccion, 240) || DEFAULT_CONTACT.direccion,
    mapa: /^https:\/\//.test(text(raw.mapa, 500)) ? text(raw.mapa, 500) : '',
  }
}

export function mapsUrl(contact: SpaContact) {
  return contact.mapa || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.direccion)}`
}

export function formatPhone(value: string) {
  const d = value.replace(/\D/g, '')
  const local = d.slice(-10)
  if (local.length !== 10) return value
  return `${d.length > 10 ? '+' + d.slice(0, d.length - 10) + ' ' : ''}${local.slice(0, 2)} ${local.slice(2, 6)} ${local.slice(6)}`
}

export function timeSlots(day: { open: string; close: string } | null, durationMin = 60): string[] {
  if (!day) return []
  const [oh, om] = day.open.split(':').map(Number)
  const [ch, cm] = day.close.split(':').map(Number)
  const start = oh * 60 + om
  const end = ch * 60 + cm
  const slots: string[] = []
  for (let t = start; t + Math.max(30, durationMin) <= end; t += 60) {
    slots.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`)
  }
  return slots
}

export const getSpaInfo = cache(async (): Promise<SpaInfo> => {
  let rows: Record<string, unknown>[] = []
  try {
    rows = await sql`SELECT clave, valor FROM spa_config WHERE clave IN ('contacto','horario')`
  } catch { rows = [] }
  const contactRow = rows.find((r) => r.clave === 'contacto')?.valor as Record<string, unknown> | undefined
  const scheduleRow = rows.find((r) => r.clave === 'horario')?.valor as { open?: string; close?: string; days?: string[] } | undefined
  let schedule = DEFAULT_SCHEDULE
  if (scheduleRow?.open && scheduleRow?.close && Array.isArray(scheduleRow.days)) {
    schedule = Object.fromEntries(DAY_KEYS.map((k) => [k, scheduleRow.days!.includes(k) ? { open: scheduleRow.open!, close: scheduleRow.close! } : null])) as SpaSchedule
  }
  return {
    contact: contactRow ? cleanContact(contactRow) : DEFAULT_CONTACT,
    schedule,
    scheduleFromPanel: Boolean(scheduleRow),
  }
})
