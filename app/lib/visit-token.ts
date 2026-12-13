import { createHmac, timingSafeEqual } from 'node:crypto'

// Ficha para que una visitante pueda cancelar su propia solicitud sin cuenta.
function secret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.CLERK_SECRET_KEY || ''
}

export function cancelToken(id: number) {
  const s = secret()
  if (!s) return ''
  return createHmac('sha256', s).update(`reserva-visita:${id}`).digest('base64url')
}

export function validCancelToken(id: number, token: string) {
  const expected = cancelToken(id)
  if (!expected || !token) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(token)
  return a.length === b.length && timingSafeEqual(a, b)
}
