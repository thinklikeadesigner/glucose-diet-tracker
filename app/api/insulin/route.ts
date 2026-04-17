import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { timestamp, units, insulinType, notes } = body

    if (!timestamp || units == null || !insulinType) {
      return NextResponse.json({ error: 'timestamp, units, and insulinType are required' }, { status: 400 })
    }

    const parsedUnits = parseFloat(units)
    if (isNaN(parsedUnits) || parsedUnits <= 0) {
      return NextResponse.json({ error: 'units must be a positive number' }, { status: 400 })
    }

    const parsedDate = new Date(timestamp)
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'invalid timestamp' }, { status: 400 })
    }

    const validTypes = ['rapid', 'long-acting', 'mixed']
    if (!validTypes.includes(insulinType)) {
      return NextResponse.json({ error: 'insulinType must be rapid, long-acting, or mixed' }, { status: 400 })
    }

    const dose = await db.insulinDose.create({
      data: {
        timestamp: parsedDate,
        units: parsedUnits,
        insulinType,
        notes: notes || null,
      },
    })

    return NextResponse.json(dose, { status: 201 })
  } catch (error) {
    console.error('POST /api/insulin error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET() {
  try {
    const doses = await db.insulinDose.findMany({
      orderBy: { timestamp: 'desc' },
      take: 100,
    })
    return NextResponse.json(doses)
  } catch (error) {
    console.error('GET /api/insulin error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
