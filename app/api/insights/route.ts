import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const insights = await db.insight.findMany({
      orderBy: { timestamp: 'desc' },
    })
    return NextResponse.json(insights)
  } catch (error) {
    console.error('GET /api/insights error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
