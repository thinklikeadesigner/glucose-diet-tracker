import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { timestamp, value, notes } = body

  if (!timestamp || value === undefined) {
    return NextResponse.json({ error: 'timestamp and value are required' }, { status: 400 })
  }

  const reading = await db.glucoseReading.create({
    data: {
      timestamp: new Date(timestamp),
      value: parseFloat(value),
      notes: notes || null,
      source: 'manual',
    },
  })

  return NextResponse.json(reading, { status: 201 })
}

export async function GET() {
  const readings = await db.glucoseReading.findMany({
    orderBy: { timestamp: 'desc' },
    take: 100,
  })
  return NextResponse.json(readings)
}
