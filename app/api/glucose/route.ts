import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { timestamp, value, notes } = body

    if (!timestamp || value === undefined) {
      return NextResponse.json({ error: 'timestamp and value are required' }, { status: 400 })
    }

    const parsedValue = parseFloat(value)
    if (isNaN(parsedValue) || parsedValue < 20 || parsedValue > 600) {
      return NextResponse.json({ error: 'value must be a number between 20 and 600' }, { status: 400 })
    }

    const parsedDate = new Date(timestamp)
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'invalid timestamp' }, { status: 400 })
    }

    const reading = await db.glucoseReading.create({
      data: {
        timestamp: parsedDate,
        value: parsedValue,
        notes: notes || null,
        source: 'manual',
      },
    })

    return NextResponse.json(reading, { status: 201 })
  } catch (error) {
    console.error('POST /api/glucose error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET() {
  try {
    const readings = await db.glucoseReading.findMany({
      orderBy: { timestamp: 'desc' },
      take: 100,
    })
    return NextResponse.json(readings)
  } catch (error) {
    console.error('GET /api/glucose error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
