# Glucose Diet Tracker Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a single-user Next.js web app for tracking glucose readings, meals, insulin doses, and receiving Claude AI dietary insights, with image-based glucose import.

**Architecture:** Next.js 14 App Router with API routes as the backend, Prisma ORM with SQLite for local storage, and the Claude API for both vision-based image parsing and text-based dietary insights.

**Tech Stack:** Next.js 14, TypeScript, Prisma, SQLite, Tailwind CSS, shadcn/ui, Recharts, Claude API (`@anthropic-ai/sdk`)

---

## Setup

### Task 1: Scaffold Next.js project

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `.env.local.example`

**Step 1: Initialize Next.js app**

Run from `/Users/R-Burch/claudeprojects/`:
```bash
npx create-next-app@latest glucose-diet-tracker \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --no-src-dir \
  --import-alias "@/*"
cd glucose-diet-tracker
```

**Step 2: Install dependencies**

```bash
npm install @anthropic-ai/sdk prisma @prisma/client recharts
npm install -D @types/node
npx shadcn@latest init
```

When prompted by shadcn init: choose **Default** style, **Slate** base color, **yes** to CSS variables.

**Step 3: Install shadcn components we'll need**

```bash
npx shadcn@latest add button card input label select textarea badge tabs
```

**Step 4: Create `.env.local.example`**

```
ANTHROPIC_API_KEY=your_api_key_here
```

Copy to `.env.local` and fill in your real Anthropic API key (get one at https://console.anthropic.com).

**Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js project with dependencies"
```

---

### Task 2: Set up Prisma schema and database

**Files:**
- Create: `prisma/schema.prisma`
- Create: `lib/db.ts`

**Step 1: Initialize Prisma**

```bash
npx prisma init --datasource-provider sqlite
```

This creates `prisma/schema.prisma` and adds `DATABASE_URL` to `.env`.

**Step 2: Replace `prisma/schema.prisma` with full schema**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model GlucoseReading {
  id        String   @id @default(cuid())
  timestamp DateTime
  value     Float
  notes     String?
  source    String   @default("manual") // manual | image_import
  importId  String?
  import    GlucoseImport? @relation(fields: [importId], references: [id])
  mealLinks MealGlucoseLink[]
  createdAt DateTime @default(now())
}

model GlucoseImport {
  id               String           @id @default(cuid())
  imagePath        String
  rawExtractedData String?          // JSON string
  status           String           @default("pending") // pending | processed | failed
  readings         GlucoseReading[]
  createdAt        DateTime         @default(now())
}

model Meal {
  id            String            @id @default(cuid())
  timestamp     DateTime
  name          String
  description   String?
  carbsG        Float?
  glycemicIndex Float?
  notes         String?
  glucoseLinks  MealGlucoseLink[]
  createdAt     DateTime          @default(now())
}

model InsulinDose {
  id          String   @id @default(cuid())
  timestamp   DateTime
  units       Float
  insulinType String   // rapid | long-acting | mixed
  notes       String?
  createdAt   DateTime @default(now())
}

model MealGlucoseLink {
  id               String         @id @default(cuid())
  meal             Meal           @relation(fields: [mealId], references: [id])
  mealId           String
  glucoseReading   GlucoseReading @relation(fields: [glucoseReadingId], references: [id])
  glucoseReadingId String
}

model Insight {
  id               String   @id @default(cuid())
  timestamp        DateTime @default(now())
  content          String
  generatedBy      String   @default("claude")
  relatedMealIds   String?  // JSON array string
  relatedReadingIds String? // JSON array string
  createdAt        DateTime @default(now())
}
```

**Step 3: Run migration**

```bash
npx prisma migrate dev --name init
```

Expected output: "Your database is now in sync with your schema."

**Step 4: Create `lib/db.ts`**

```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
```

**Step 5: Verify Prisma client generates**

```bash
npx prisma generate
```

Expected: "Generated Prisma Client"

**Step 6: Commit**

```bash
git add prisma/ lib/db.ts .env
git commit -m "feat: add Prisma schema and SQLite database"
```

---

### Task 3: Set up Claude API client

**Files:**
- Create: `lib/claude.ts`

**Step 1: Create `lib/claude.ts`**

```typescript
import Anthropic from '@anthropic-ai/sdk'

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})
```

**Step 2: Commit**

```bash
git add lib/claude.ts
git commit -m "feat: add Claude API client"
```

---

## Core Layout & Navigation

### Task 4: Build app shell with navigation

**Files:**
- Modify: `app/layout.tsx`
- Create: `components/nav.tsx`

**Step 1: Create `components/nav.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/', label: 'Dashboard' },
  { href: '/log/glucose', label: 'Log Glucose' },
  { href: '/log/meal', label: 'Log Meal' },
  { href: '/log/insulin', label: 'Log Insulin' },
  { href: '/import', label: 'Import' },
  { href: '/insights', label: 'Insights' },
  { href: '/history', label: 'History' },
]

export function Nav() {
  const pathname = usePathname()
  return (
    <nav className="border-b border-border bg-background">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex h-14 items-center gap-6">
          <span className="font-semibold text-foreground">GlucoseTracker</span>
          <div className="flex gap-4 overflow-x-auto">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap text-sm transition-colors hover:text-foreground ${
                  pathname === link.href
                    ? 'text-foreground font-medium'
                    : 'text-muted-foreground'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  )
}
```

**Step 2: Update `app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Nav } from '@/components/nav'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Glucose Diet Tracker',
  description: 'Track glucose, meals, insulin, and get AI dietary insights',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <Nav />
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  )
}
```

**Step 3: Run dev server and verify nav renders**

```bash
npm run dev
```

Open http://localhost:3000. You should see the dark nav bar with all links.

**Step 4: Commit**

```bash
git add app/layout.tsx components/nav.tsx
git commit -m "feat: add app shell and navigation"
```

---

## Logging Forms

### Task 5: Log Glucose page

**Files:**
- Create: `app/log/glucose/page.tsx`
- Create: `app/api/glucose/route.ts`

**Step 1: Create API route `app/api/glucose/route.ts`**

```typescript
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
```

**Step 2: Create `app/log/glucose/page.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function LogGlucosePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const form = e.currentTarget
    const data = {
      timestamp: (form.elements.namedItem('timestamp') as HTMLInputElement).value,
      value: (form.elements.namedItem('value') as HTMLInputElement).value,
      notes: (form.elements.namedItem('notes') as HTMLTextAreaElement).value,
    }
    const res = await fetch('/api/glucose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      router.push('/')
    } else {
      setError('Failed to save reading.')
    }
    setLoading(false)
  }

  const now = new Date().toISOString().slice(0, 16)

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Log Glucose Reading</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="timestamp">Date & Time</Label>
            <Input id="timestamp" name="timestamp" type="datetime-local" defaultValue={now} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="value">Glucose (mg/dL)</Label>
            <Input id="value" name="value" type="number" step="0.1" min="20" max="600" placeholder="e.g. 105" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" name="notes" placeholder="e.g. fasting, post-meal..." />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save Reading'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
```

**Step 3: Test manually**

Navigate to http://localhost:3000/log/glucose, enter a reading, submit. Should redirect to dashboard.

**Step 4: Commit**

```bash
git add app/log/glucose/ app/api/glucose/
git commit -m "feat: add glucose logging form and API route"
```

---

### Task 6: Log Meal page

**Files:**
- Create: `app/log/meal/page.tsx`
- Create: `app/api/meal/route.ts`

**Step 1: Create `app/api/meal/route.ts`**

```typescript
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
```

**Step 2: Create `app/log/meal/page.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function LogMealPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const form = e.currentTarget
    const data = {
      timestamp: (form.elements.namedItem('timestamp') as HTMLInputElement).value,
      name: (form.elements.namedItem('name') as HTMLInputElement).value,
      description: (form.elements.namedItem('description') as HTMLInputElement).value,
      carbsG: (form.elements.namedItem('carbsG') as HTMLInputElement).value,
      glycemicIndex: (form.elements.namedItem('glycemicIndex') as HTMLInputElement).value,
      notes: (form.elements.namedItem('notes') as HTMLTextAreaElement).value,
    }
    const res = await fetch('/api/meal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      router.push('/')
    } else {
      setError('Failed to save meal.')
    }
    setLoading(false)
  }

  const now = new Date().toISOString().slice(0, 16)

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Log Meal</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="timestamp">Date & Time</Label>
            <Input id="timestamp" name="timestamp" type="datetime-local" defaultValue={now} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="name">Meal Name</Label>
            <Input id="name" name="name" placeholder="e.g. Oatmeal with berries" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="description">Description (optional)</Label>
            <Input id="description" name="description" placeholder="e.g. 1 cup oats, 1/2 cup blueberries" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="carbsG">Carbs (g)</Label>
              <Input id="carbsG" name="carbsG" type="number" step="0.1" min="0" placeholder="e.g. 45" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="glycemicIndex">Glycemic Index</Label>
              <Input id="glycemicIndex" name="glycemicIndex" type="number" step="1" min="0" max="100" placeholder="e.g. 55" />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" name="notes" placeholder="Any additional notes..." />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save Meal'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
```

**Step 3: Commit**

```bash
git add app/log/meal/ app/api/meal/
git commit -m "feat: add meal logging form and API route"
```

---

### Task 7: Log Insulin page

**Files:**
- Create: `app/log/insulin/page.tsx`
- Create: `app/api/insulin/route.ts`

**Step 1: Create `app/api/insulin/route.ts`**

```typescript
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
```

**Step 2: Create `app/log/insulin/page.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function LogInsulinPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [insulinType, setInsulinType] = useState('rapid')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const form = e.currentTarget
    const data = {
      timestamp: (form.elements.namedItem('timestamp') as HTMLInputElement).value,
      units: (form.elements.namedItem('units') as HTMLInputElement).value,
      insulinType,
      notes: (form.elements.namedItem('notes') as HTMLTextAreaElement).value,
    }
    const res = await fetch('/api/insulin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      router.push('/')
    } else {
      setError('Failed to save dose.')
    }
    setLoading(false)
  }

  const now = new Date().toISOString().slice(0, 16)

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Log Insulin Dose</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="timestamp">Date & Time</Label>
            <Input id="timestamp" name="timestamp" type="datetime-local" defaultValue={now} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="units">Units (U)</Label>
            <Input id="units" name="units" type="number" step="0.5" min="0.5" max="100" placeholder="e.g. 10" required />
          </div>
          <div className="space-y-1">
            <Label>Insulin Type</Label>
            <Select value={insulinType} onValueChange={setInsulinType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="rapid">Rapid-acting</SelectItem>
                <SelectItem value="long-acting">Long-acting</SelectItem>
                <SelectItem value="mixed">Mixed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" name="notes" placeholder="e.g. before dinner, correction dose..." />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save Dose'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
```

**Step 3: Commit**

```bash
git add app/log/insulin/ app/api/insulin/
git commit -m "feat: add insulin logging form and API route"
```

---

## Image Import

### Task 8: Image import — API route with Claude vision

**Files:**
- Create: `app/api/import/route.ts`

**Step 1: Create `app/api/import/route.ts`**

This route accepts a multipart form upload, saves the image, sends it to Claude vision, and returns extracted readings for confirmation.

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { anthropic } from '@/lib/claude'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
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
}
```

**Step 2: Create confirm endpoint `app/api/import/confirm/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { importId, readings } = body

  if (!importId || !Array.isArray(readings)) {
    return NextResponse.json({ error: 'importId and readings are required' }, { status: 400 })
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
}
```

**Step 3: Commit**

```bash
git add app/api/import/
git commit -m "feat: add image import API with Claude vision extraction"
```

---

### Task 9: Image import — UI page

**Files:**
- Create: `app/import/page.tsx`

**Step 1: Create `app/import/page.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

type ExtractedReading = { timestamp: string; value: number }

export default function ImportPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [importId, setImportId] = useState('')
  const [imagePath, setImagePath] = useState('')
  const [readings, setReadings] = useState<ExtractedReading[]>([])

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const form = e.currentTarget
    const fileInput = form.elements.namedItem('image') as HTMLInputElement
    if (!fileInput.files?.[0]) return

    const formData = new FormData()
    formData.append('image', fileInput.files[0])

    const res = await fetch('/api/import', { method: 'POST', body: formData })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error || 'Upload failed')
    } else {
      setImportId(data.importId)
      setImagePath(data.imagePath)
      setReadings(data.readings)
    }
    setLoading(false)
  }

  async function handleConfirm() {
    setConfirming(true)
    const res = await fetch('/api/import/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ importId, readings }),
    })
    if (res.ok) {
      router.push('/')
    } else {
      setError('Failed to save readings.')
    }
    setConfirming(false)
  }

  function updateReading(index: number, field: keyof ExtractedReading, value: string) {
    setReadings((prev) =>
      prev.map((r, i) =>
        i === index ? { ...r, [field]: field === 'value' ? parseFloat(value) : value } : r
      )
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Import Glucose Screenshot</h1>

      {readings.length === 0 ? (
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Upload Screenshot</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="image">Glucose Monitor Screenshot</Label>
                <Input id="image" name="image" type="file" accept="image/*" required />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={loading}>
                {loading ? 'Extracting readings...' : 'Upload & Extract'}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Screenshot</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-md border border-border">
                <Image src={imagePath} alt="Glucose monitor screenshot" fill className="object-contain" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Extracted Readings
                <Badge variant="secondary">{readings.length} found</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">Review and edit before saving.</p>
              <div className="max-h-96 space-y-2 overflow-y-auto">
                {readings.map((r, i) => (
                  <div key={i} className="grid grid-cols-2 gap-2 rounded border border-border p-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Timestamp</Label>
                      <Input
                        type="datetime-local"
                        value={r.timestamp.slice(0, 16)}
                        onChange={(e) => updateReading(i, 'timestamp', e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">mg/dL</Label>
                      <Input
                        type="number"
                        value={r.value}
                        onChange={(e) => updateReading(i, 'value', e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button onClick={handleConfirm} disabled={confirming} className="w-full">
                {confirming ? 'Saving...' : `Save ${readings.length} Readings`}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
```

**Step 2: Allow Next.js to serve uploaded images — add to `next.config.ts`**

```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
}

export default nextConfig
```

**Step 3: Commit**

```bash
git add app/import/ next.config.ts
git commit -m "feat: add image import UI with extraction preview and confirmation"
```

---

## AI Insights

### Task 10: Insights API route

**Files:**
- Create: `app/api/insights/route.ts`
- Create: `app/api/insights/generate/route.ts`

**Step 1: Create `app/api/insights/route.ts`**

```typescript
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const insights = await db.insight.findMany({
    orderBy: { timestamp: 'desc' },
  })
  return NextResponse.json(insights)
}
```

**Step 2: Create `app/api/insights/generate/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { anthropic } from '@/lib/claude'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { mealId } = body

  if (!mealId) {
    return NextResponse.json({ error: 'mealId is required' }, { status: 400 })
  }

  const meal = await db.meal.findUnique({ where: { id: mealId } })
  if (!meal) {
    return NextResponse.json({ error: 'Meal not found' }, { status: 404 })
  }

  // Get glucose readings within 3 hours before and 3 hours after the meal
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
}
```

**Step 3: Commit**

```bash
git add app/api/insights/
git commit -m "feat: add insights API with Claude dietary analysis"
```

---

### Task 11: Insights page

**Files:**
- Create: `app/insights/page.tsx`

**Step 1: Create `app/insights/page.tsx`**

```typescript
import { db } from '@/lib/db'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export default async function InsightsPage() {
  const insights = await db.insight.findMany({
    orderBy: { timestamp: 'desc' },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">AI Insights</h1>
      {insights.length === 0 ? (
        <p className="text-muted-foreground">
          No insights yet. Log a meal and glucose readings, then generate an insight from the History page.
        </p>
      ) : (
        <div className="space-y-4">
          {insights.map((insight) => (
            <Card key={insight.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Badge variant="secondary">AI Insight</Badge>
                  <span className="text-sm font-normal text-muted-foreground">
                    {new Date(insight.timestamp).toLocaleString()}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{insight.content}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add app/insights/
git commit -m "feat: add insights listing page"
```

---

## Dashboard & Charts

### Task 12: Dashboard with glucose chart

**Files:**
- Create: `app/page.tsx`
- Create: `components/glucose-chart.tsx`

**Step 1: Create `components/glucose-chart.tsx`**

This is a client component because Recharts requires the browser.

```typescript
'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Legend,
} from 'recharts'

type Reading = { timestamp: string; value: number }
type Meal = { timestamp: string; name: string }
type InsulinDose = { timestamp: string; units: number; insulinType: string }

interface Props {
  readings: Reading[]
  meals: Meal[]
  insulinDoses: InsulinDose[]
}

export function GlucoseChart({ readings, meals, insulinDoses }: Props) {
  if (readings.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-muted-foreground text-sm">
        No glucose readings in the last 24 hours.
      </div>
    )
  }

  const data = readings.map((r) => ({
    time: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    glucose: r.value,
    timestamp: r.timestamp,
  }))

  const mealTimes = meals.map((m) => new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
  const insulinTimes = insulinDoses.map((d) => new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
        <XAxis dataKey="time" tick={{ fill: '#888', fontSize: 11 }} />
        <YAxis domain={[60, 250]} tick={{ fill: '#888', fontSize: 11 }} unit=" mg/dL" width={80} />
        <Tooltip
          contentStyle={{ backgroundColor: '#1c1c1e', border: '1px solid #333', borderRadius: 6 }}
          labelStyle={{ color: '#aaa' }}
        />
        <Legend />
        {/* Normal range band */}
        <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Low', fill: '#ef4444', fontSize: 10 }} />
        <ReferenceLine y={180} stroke="#f97316" strokeDasharray="4 4" label={{ value: 'High', fill: '#f97316', fontSize: 10 }} />
        {/* Meal markers */}
        {mealTimes.map((t, i) => (
          <ReferenceLine key={`meal-${i}`} x={t} stroke="#22c55e" strokeDasharray="2 2" />
        ))}
        {/* Insulin markers */}
        {insulinTimes.map((t, i) => (
          <ReferenceLine key={`insulin-${i}`} x={t} stroke="#3b82f6" strokeDasharray="2 2" />
        ))}
        <Line
          type="monotone"
          dataKey="glucose"
          stroke="#a78bfa"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
          name="Glucose (mg/dL)"
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
```

**Step 2: Create `app/page.tsx`**

```typescript
import Link from 'next/link'
import { db } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { GlucoseChart } from '@/components/glucose-chart'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)

  const [readings, meals, insulinDoses, latestInsight] = await Promise.all([
    db.glucoseReading.findMany({
      where: { timestamp: { gte: since } },
      orderBy: { timestamp: 'asc' },
    }),
    db.meal.findMany({
      where: { timestamp: { gte: since } },
      orderBy: { timestamp: 'desc' },
    }),
    db.insulinDose.findMany({
      where: { timestamp: { gte: since } },
      orderBy: { timestamp: 'desc' },
    }),
    db.insight.findFirst({ orderBy: { timestamp: 'desc' } }),
  ])

  const latestReading = readings.at(-1)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/log/glucose">+ Glucose</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/log/meal">+ Meal</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/log/insulin">+ Insulin</Link>
          </Button>
        </div>
      </div>

      {/* Current glucose */}
      {latestReading && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold tabular-nums">{latestReading.value}</span>
              <span className="text-muted-foreground">mg/dL</span>
              <span className="ml-auto text-sm text-muted-foreground">
                {new Date(latestReading.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Last 24 Hours</CardTitle>
        </CardHeader>
        <CardContent>
          <GlucoseChart
            readings={readings.map((r) => ({ timestamp: r.timestamp.toISOString(), value: r.value }))}
            meals={meals.map((m) => ({ timestamp: m.timestamp.toISOString(), name: m.name }))}
            insulinDoses={insulinDoses.map((d) => ({ timestamp: d.timestamp.toISOString(), units: d.units, insulinType: d.insulinType }))}
          />
          <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-4 bg-[#22c55e]" /> Meal</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-4 bg-[#3b82f6]" /> Insulin</span>
          </div>
        </CardContent>
      </Card>

      {/* Recent meals */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Meals</CardTitle>
          </CardHeader>
          <CardContent>
            {meals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No meals logged today.</p>
            ) : (
              <ul className="space-y-2">
                {meals.slice(0, 5).map((m) => (
                  <li key={m.id} className="flex justify-between text-sm">
                    <span>{m.name}</span>
                    <span className="text-muted-foreground">
                      {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Latest insight */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Latest Insight</CardTitle>
          </CardHeader>
          <CardContent>
            {latestInsight ? (
              <p className="text-sm leading-relaxed text-muted-foreground line-clamp-4">{latestInsight.content}</p>
            ) : (
              <p className="text-sm text-muted-foreground">No insights yet. Log meals and glucose, then generate an insight.</p>
            )}
            <Link href="/insights" className="mt-2 block text-xs text-primary hover:underline">
              View all insights
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
```

**Step 3: Commit**

```bash
git add app/page.tsx components/glucose-chart.tsx
git commit -m "feat: add dashboard with glucose chart and quick-log buttons"
```

---

## History Page

### Task 13: History page with date filtering

**Files:**
- Create: `app/history/page.tsx`
- Create: `app/api/history/route.ts`

**Step 1: Create `app/api/history/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const where = {
    timestamp: {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    },
  }

  const [readings, meals, insulinDoses] = await Promise.all([
    db.glucoseReading.findMany({ where, orderBy: { timestamp: 'desc' } }),
    db.meal.findMany({ where, orderBy: { timestamp: 'desc' } }),
    db.insulinDose.findMany({ where, orderBy: { timestamp: 'desc' } }),
  ])

  return NextResponse.json({ readings, meals, insulinDoses })
}
```

**Step 2: Create `app/history/page.tsx`**

```typescript
'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { GlucoseChart } from '@/components/glucose-chart'

type Reading = { id: string; timestamp: string; value: number; notes: string | null; source: string }
type Meal = { id: string; timestamp: string; name: string; carbsG: number | null; notes: string | null }
type InsulinDose = { id: string; timestamp: string; units: number; insulinType: string; notes: string | null }

export default function HistoryPage() {
  const [from, setFrom] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - 7)
    return d.toISOString().slice(0, 10)
  })
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10))
  const [readings, setReadings] = useState<Reading[]>([])
  const [meals, setMeals] = useState<Meal[]>([])
  const [insulinDoses, setInsulinDoses] = useState<InsulinDose[]>([])
  const [loading, setLoading] = useState(false)

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/history?from=${from}T00:00:00&to=${to}T23:59:59`)
    const data = await res.json()
    setReadings(data.readings)
    setMeals(data.meals)
    setInsulinDoses(data.insulinDoses)
    setLoading(false)
  }, [from, to])

  useEffect(() => { fetchHistory() }, [fetchHistory])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">History</h1>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1">
              <Label>From</Label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            </div>
            <div className="space-y-1">
              <Label>To</Label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            </div>
            <Button onClick={fetchHistory} disabled={loading}>
              {loading ? 'Loading...' : 'Apply'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Glucose Trend</CardTitle></CardHeader>
        <CardContent>
          <GlucoseChart
            readings={readings.map((r) => ({ timestamp: r.timestamp, value: r.value }))}
            meals={meals.map((m) => ({ timestamp: m.timestamp, name: m.name }))}
            insulinDoses={insulinDoses.map((d) => ({ timestamp: d.timestamp, units: d.units, insulinType: d.insulinType }))}
          />
        </CardContent>
      </Card>

      <Tabs defaultValue="readings">
        <TabsList>
          <TabsTrigger value="readings">Glucose ({readings.length})</TabsTrigger>
          <TabsTrigger value="meals">Meals ({meals.length})</TabsTrigger>
          <TabsTrigger value="insulin">Insulin ({insulinDoses.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="readings">
          <Card>
            <CardContent className="pt-4">
              <div className="space-y-1">
                {readings.map((r) => (
                  <div key={r.id} className="flex justify-between border-b border-border py-2 text-sm last:border-0">
                    <span className="text-muted-foreground">{new Date(r.timestamp).toLocaleString()}</span>
                    <span className="font-medium">{r.value} mg/dL</span>
                    <span className="text-muted-foreground">{r.source}</span>
                  </div>
                ))}
                {readings.length === 0 && <p className="text-sm text-muted-foreground">No readings in this range.</p>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="meals">
          <Card>
            <CardContent className="pt-4">
              <div className="space-y-1">
                {meals.map((m) => (
                  <div key={m.id} className="flex justify-between border-b border-border py-2 text-sm last:border-0">
                    <span className="text-muted-foreground">{new Date(m.timestamp).toLocaleString()}</span>
                    <span className="font-medium">{m.name}</span>
                    <span className="text-muted-foreground">{m.carbsG != null ? `${m.carbsG}g carbs` : ''}</span>
                  </div>
                ))}
                {meals.length === 0 && <p className="text-sm text-muted-foreground">No meals in this range.</p>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insulin">
          <Card>
            <CardContent className="pt-4">
              <div className="space-y-1">
                {insulinDoses.map((d) => (
                  <div key={d.id} className="flex justify-between border-b border-border py-2 text-sm last:border-0">
                    <span className="text-muted-foreground">{new Date(d.timestamp).toLocaleString()}</span>
                    <span className="font-medium">{d.units}U {d.insulinType}</span>
                    <span className="text-muted-foreground">{d.notes || ''}</span>
                  </div>
                ))}
                {insulinDoses.length === 0 && <p className="text-sm text-muted-foreground">No doses in this range.</p>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
```

**Step 3: Commit**

```bash
git add app/history/ app/api/history/
git commit -m "feat: add history page with date filtering and tabbed data views"
```

---

## Final Polish

### Task 14: Generate insight button on History page

The history page should let users generate an insight for any meal. Add a button next to each meal entry.

**Files:**
- Modify: `app/history/page.tsx`

**Step 1: Add generate insight button to the meals tab**

In the meals tab list, add a button after each meal entry:

```typescript
// Add this import at top:
import { useState } from 'react' // already imported

// In the meals tab map:
{meals.map((m) => {
  const [generating, setGenerating] = useState(false) // Note: use a separate component for this
  // ...
})}
```

Because React hooks can't be called inside `.map()`, extract a small `MealRow` component within the same file:

```typescript
function MealRow({ meal }: { meal: Meal }) {
  const [generating, setGenerating] = useState(false)
  const [done, setDone] = useState(false)

  async function generate() {
    setGenerating(true)
    await fetch('/api/insights/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mealId: meal.id }),
    })
    setGenerating(false)
    setDone(true)
  }

  return (
    <div className="flex items-center justify-between border-b border-border py-2 text-sm last:border-0">
      <span className="text-muted-foreground">{new Date(meal.timestamp).toLocaleString()}</span>
      <span className="font-medium">{meal.name}</span>
      <span className="text-muted-foreground">{meal.carbsG != null ? `${meal.carbsG}g carbs` : ''}</span>
      <Button size="sm" variant="ghost" onClick={generate} disabled={generating || done}>
        {done ? 'Generated' : generating ? '...' : 'Get Insight'}
      </Button>
    </div>
  )
}
```

Then replace the `meals.map` in the TabsContent to use `<MealRow key={m.id} meal={m} />`.

**Step 2: Commit**

```bash
git add app/history/page.tsx
git commit -m "feat: add generate insight button to meal history rows"
```

---

### Task 15: README

**Files:**
- Create: `README.md`

**Step 1: Create `README.md`**

```markdown
# Glucose Diet Tracker

A personal web app for tracking glucose readings, meals, insulin intake, and receiving AI dietary insights powered by Claude.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.local.example` to `.env.local` and add your Anthropic API key:
   ```
   ANTHROPIC_API_KEY=your_key_here
   ```

3. Run database migrations:
   ```bash
   npx prisma migrate dev
   ```

4. Start the dev server:
   ```bash
   npm run dev
   ```

Open http://localhost:3000.

## Features

- **Dashboard** — 24hr glucose chart with meal and insulin markers, quick-log buttons
- **Log Glucose** — Manual glucose reading entry
- **Log Meal** — Meal logging with carbs and glycemic index
- **Log Insulin** — Insulin dose tracking (rapid, long-acting, mixed)
- **Import** — Upload glucose monitor screenshots; Claude extracts readings automatically
- **Insights** — AI-generated dietary analysis per meal using Claude
- **History** — Date-filtered view of all data with trend chart
```

**Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README with setup instructions"
```

---

## Done

Run `npm run dev` and verify all pages load:
- http://localhost:3000 — Dashboard
- http://localhost:3000/log/glucose
- http://localhost:3000/log/meal
- http://localhost:3000/log/insulin
- http://localhost:3000/import
- http://localhost:3000/insights
- http://localhost:3000/history
