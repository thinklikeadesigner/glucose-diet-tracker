import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { anthropic } from '@/lib/claude'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('image') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 })
    }

    // Save image to public/uploads/
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const uploadDir = join(process.cwd(), 'public', 'uploads')
    await mkdir(uploadDir, { recursive: true })
    const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
    const filepath = join(uploadDir, filename)
    await writeFile(filepath, buffer)
    const imagePath = `/uploads/${filename}`

    // Create import record
    const importRecord = await db.glucoseImport.create({
      data: { imagePath, status: 'pending' },
    })

    // Send to Claude vision
    const base64 = buffer.toString('base64')
    const mediaType = (file.type || 'image/jpeg') as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'

    const message = await anthropic.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64 },
            },
            {
              type: 'text',
              text: `Extract all glucose readings from this glucose monitor screenshot.
Return ONLY a JSON array with objects having "timestamp" (ISO 8601 string, infer date as today if not shown) and "value" (number in mg/dL) fields.
If the monitor shows mmol/L, convert to mg/dL by multiplying by 18.
Example: [{"timestamp": "2026-04-17T08:30:00", "value": 105}]
Return only the JSON array, no other text.`,
            },
          ],
        },
      ],
    })

    const rawText = message.content[0].type === 'text' ? message.content[0].text : '[]'
    let extractedReadings: { timestamp: string; value: number }[] = []

    try {
      extractedReadings = JSON.parse(rawText)
    } catch {
      await db.glucoseImport.update({
        where: { id: importRecord.id },
        data: { status: 'failed', rawExtractedData: rawText },
      })
      return NextResponse.json({ error: 'Failed to parse readings from image', raw: rawText }, { status: 422 })
    }

    await db.glucoseImport.update({
      where: { id: importRecord.id },
      data: { rawExtractedData: JSON.stringify(extractedReadings) },
    })

    return NextResponse.json({
      importId: importRecord.id,
      imagePath,
      readings: extractedReadings,
    })
  } catch (error) {
    console.error('POST /api/import error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
