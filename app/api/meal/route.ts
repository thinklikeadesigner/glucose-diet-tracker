import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { timestamp, name, description, carbsG, glycemicIndex, notes } = body

  if (!timestamp || !name) {
    return NextResponse.json({ error: 'timestamp and name are required' }, { status: 400 })
  }

  const meal = await db.meal.create({
    data: {
      timestamp: new Date(timestamp),
      name,
      description: description || null,
      carbsG: carbsG ? parseFloat(carbsG) : null,
      glycemicIndex: glycemicIndex ? parseFloat(glycemicIndex) : null,
      notes: notes || null,
    },
  })

  return NextResponse.json(meal, { status: 201 })
}

export async function GET() {
  const meals = await db.meal.findMany({
    orderBy: { timestamp: 'desc' },
    take: 100,
  })
  return NextResponse.json(meals)
}
