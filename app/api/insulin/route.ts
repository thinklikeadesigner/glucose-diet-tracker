import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { timestamp, units, insulinType, notes } = body

  if (!timestamp || units === undefined || !insulinType) {
    return NextResponse.json({ error: 'timestamp, units, and insulinType are required' }, { status: 400 })
  }

  const dose = await db.insulinDose.create({
    data: {
      timestamp: new Date(timestamp),
      units: parseFloat(units),
      insulinType,
      notes: notes || null,
    },
  })

  return NextResponse.json(dose, { status: 201 })
}

export async function GET() {
  const doses = await db.insulinDose.findMany({
    orderBy: { timestamp: 'desc' },
    take: 100,
  })
  return NextResponse.json(doses)
}
