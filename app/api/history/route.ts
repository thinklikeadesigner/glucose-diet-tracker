import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    const where = {
      timestamp: {
        ...(from ? { gte: new Date(from) } : {}),
        ...(to ? { lte: new Date(to) } : {}),
      },
    }

    const [readings, meals, insulinDoses] = await Promise.all([
      db.glucoseReading.findMany({ where, orderBy: { timestamp: 'desc' } }),
      db.meal.findMany({ where, orderBy: { timestamp: 'desc' } }),
      db.insulinDose.findMany({ where, orderBy: { timestamp: 'desc' } }),
    ])

    return NextResponse.json({ readings, meals, insulinDoses })
  } catch (error) {
    console.error('GET /api/history error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
