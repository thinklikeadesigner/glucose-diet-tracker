import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { timestamp, name, description, carbsG, glycemicIndex, notes } = body

    if (!timestamp || !name) {
      return NextResponse.json({ error: 'timestamp and name are required' }, { status: 400 })
    }

    const parsedDate = new Date(timestamp)
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'invalid timestamp' }, { status: 400 })
    }

    const parsedCarbsG = carbsG ? parseFloat(carbsG) : null
    if (parsedCarbsG !== null && (isNaN(parsedCarbsG) || parsedCarbsG < 0)) {
      return NextResponse.json({ error: 'carbsG must be a non-negative number' }, { status: 400 })
    }

    const parsedGI = glycemicIndex ? parseFloat(glycemicIndex) : null
    if (parsedGI !== null && (isNaN(parsedGI) || parsedGI < 0 || parsedGI > 100)) {
      return NextResponse.json({ error: 'glycemicIndex must be between 0 and 100' }, { status: 400 })
    }

    const meal = await db.meal.create({
      data: {
        timestamp: parsedDate,
        name,
        description: description || null,
        carbsG: parsedCarbsG,
        glycemicIndex: parsedGI,
        notes: notes || null,
      },
    })

    return NextResponse.json(meal, { status: 201 })
  } catch (error) {
    console.error('POST /api/meal error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET() {
  try {
    const meals = await db.meal.findMany({
      orderBy: { timestamp: 'desc' },
      take: 100,
    })
    return NextResponse.json(meals)
  } catch (error) {
    console.error('GET /api/meal error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
