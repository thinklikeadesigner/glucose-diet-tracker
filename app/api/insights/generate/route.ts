import { NextRequest, NextResponse } from 'next/server'
import { anthropic } from '@/lib/claude'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { mealId } = body

    if (!mealId) {
      return NextResponse.json({ error: 'mealId is required' }, { status: 400 })
    }

    const meal = await db.meal.findUnique({ where: { id: mealId } })
    if (!meal) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 })
    }

    // Get glucose readings within 3 hours before and after the meal
    const windowStart = new Date(meal.timestamp.getTime() - 3 * 60 * 60 * 1000)
    const windowEnd = new Date(meal.timestamp.getTime() + 3 * 60 * 60 * 1000)

    const readings = await db.glucoseReading.findMany({
      where: { timestamp: { gte: windowStart, lte: windowEnd } },
      orderBy: { timestamp: 'asc' },
    })

    const insulinDoses = await db.insulinDose.findMany({
      where: { timestamp: { gte: windowStart, lte: windowEnd } },
      orderBy: { timestamp: 'asc' },
    })

    const prompt = `You are a dietary coach analyzing glucose response data. Provide a concise, helpful insight.

Meal: ${meal.name}
Time: ${meal.timestamp.toISOString()}
Description: ${meal.description || 'N/A'}
Carbs: ${meal.carbsG ?? 'unknown'} g
Glycemic Index: ${meal.glycemicIndex ?? 'unknown'}
Notes: ${meal.notes || 'N/A'}

Glucose readings around this meal (±3 hours):
${readings.map((r) => `  ${r.timestamp.toISOString()}: ${r.value} mg/dL`).join('\n') || '  No readings'}

Insulin doses around this meal:
${insulinDoses.map((d) => `  ${d.timestamp.toISOString()}: ${d.units}U ${d.insulinType}`).join('\n') || '  None'}

Provide:
1. A brief analysis of the glucose response to this meal (2-3 sentences)
2. One specific dietary recommendation to improve glucose stability

Keep your response under 150 words and practical.`

    const message = await anthropic.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    })

    const content = message.content[0].type === 'text' ? message.content[0].text : ''

    const insight = await db.insight.create({
      data: {
        content,
        relatedMealIds: JSON.stringify([mealId]),
        relatedReadingIds: JSON.stringify(readings.map((r) => r.id)),
      },
    })

    return NextResponse.json(insight, { status: 201 })
  } catch (error) {
    console.error('POST /api/insights/generate error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
