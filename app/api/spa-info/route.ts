import { NextResponse } from 'next/server'
import { getSpaInfo } from '../../lib/spa-info'

export const dynamic = 'force-dynamic'

export async function GET() {
  const info = await getSpaInfo()
  return NextResponse.json(info, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' } })
}
