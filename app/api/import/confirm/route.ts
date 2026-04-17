import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { importId, readings } = body

    if (!importId || !Array.isArray(readings)) {
      return NextResponse.json({ error: 'importId and readings are required' }, { status: 400 })
    }

    for (const r of readings) {
      if (!r || typeof r.timestamp !== 'string' || !r.timestamp) {
        return NextResponse.json({ error: 'Each reading must have a valid timestamp string' }, { status: 400 })
      }
      if (typeof r.value !== 'number' || !isFinite(r.value)) {
        return NextResponse.json({ error: 'Each reading must have a finite numeric value' }, { status: 400 })
      }
      if (isNaN(new Date(r.timestamp).getTime())) {
        return NextResponse.json({ error: `Invalid timestamp: ${r.timestamp}` }, { status: 400 })
      }
    }

    const created = await Promise.all(
      readings.map((r: { timestamp: string; value: number }) =>
        db.glucoseReading.create({
          data: {
            timestamp: new Date(r.timestamp),
            value: r.value,
            source: 'image_import',
            importId,
          },
        })
      )
    )

    await db.glucoseImport.update({
      where: { id: importId },
      data: { status: 'processed' },
    })

    return NextResponse.json({ saved: created.length })
  } catch (error) {
    console.error('POST /api/import/confirm error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
