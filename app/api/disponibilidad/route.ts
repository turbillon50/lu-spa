import { NextRequest, NextResponse } from 'next/server'
import { sql } from '../../lib/db'

export const dynamic = 'force-dynamic'

// Devuelve solo los horarios llenos de un día (nunca quién reservó).
// Capacidad = cabinas activas (mínimo 1).
export async function GET(req: NextRequest) {
  const fecha = req.nextUrl.searchParams.get('fecha') || ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return NextResponse.json({ error: 'Fecha inválida' }, { status: 400 })
  }
  try {
    const [rows, rooms] = await Promise.all([
      sql`SELECT left(hora::text, 5) AS hora, count(*)::int AS n
          FROM reservas WHERE fecha = ${fecha} AND estado NOT IN ('cancelada','no-show')
          GROUP BY 1`,
      sql`SELECT COALESCE(sum(capacidad),0)::int AS cap FROM cabinas WHERE activa IS TRUE`.catch(() => [{ cap: 0 }]),
    ])
    const capacidad = Math.max(1, Number(rooms[0]?.cap || 0))
    const llenos = rows.filter((r) => Number(r.n) >= capacidad).map((r) => String(r.hora))
    return NextResponse.json({ fecha, llenos, capacidad }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ fecha, llenos: [], capacidad: 1, aviso: 'sin-datos' })
  }
}
