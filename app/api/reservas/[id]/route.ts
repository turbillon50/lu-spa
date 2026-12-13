import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { sql } from '../../../lib/db'
import { validCancelToken } from '../../../lib/visit-token'

export const dynamic = 'force-dynamic'

// Visitante sin cuenta: con su ficha puede retirar su solicitud pendiente
// durante los primeros 30 minutos. Se borra la fila (y la ficha de visita
// si ya no tiene otras citas) para no dejar datos sueltos.
async function cancelVisit(id: number, token: string) {
  if (!validCancelToken(id, token)) return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  const rows = await sql`
    DELETE FROM reservas
    WHERE id = ${id} AND estado = 'pendiente' AND origen = 'web-visitante'
      AND updated_at > now() - interval '30 minutes'
    RETURNING cliente_id
  `
  if (rows.length === 0) return NextResponse.json({ error: 'Ya no se puede cancelar en línea' }, { status: 404 })
  await sql`
    DELETE FROM clientes c
    WHERE c.id = ${rows[0].cliente_id} AND c.clerk_user_id LIKE 'visita:%'
      AND NOT EXISTS (SELECT 1 FROM reservas r WHERE r.cliente_id = c.id)
  `.catch(() => null)
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const token = req.nextUrl.searchParams.get('token') || ''
  if (token) {
    try { return await cancelVisit(Number(id), token) } catch (err) {
      console.error(err)
      return NextResponse.json({ error: 'Error al cancelar' }, { status: 500 })
    }
  }
  let userId: string | null = null
  try { userId = (await auth()).userId } catch { userId = null }
  if (!userId) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

  try {
    // Solo se puede cancelar una reserva que pertenece al cliente autenticado
    // -- el join valida que el clerk_user_id coincida antes de tocar la fila.
    const result = await sql`
      UPDATE reservas SET estado = 'cancelada'
      WHERE id = ${id}
        AND cliente_id = (SELECT id FROM clientes WHERE clerk_user_id = ${userId})
      RETURNING id
    `
    if (result.length === 0) {
      return NextResponse.json({ error: 'Reserva no encontrada' }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Error al cancelar' }, { status: 500 })
  }
}
