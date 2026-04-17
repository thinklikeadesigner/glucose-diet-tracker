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

function MealRow({ meal }: { meal: Meal }) {
  const [generating, setGenerating] = useState(false)
  const [done, setDone] = useState(false)

  async function generate() {
    setGenerating(true)
    try {
      await fetch('/api/insights/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mealId: meal.id }),
      })
      setDone(true)
    } catch {
      // silently fail — user can retry
    } finally {
      setGenerating(false)
    }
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
    try {
      const res = await fetch(`/api/history?from=${from}T00:00:00&to=${to}T23:59:59`)
      if (!res.ok) throw new Error(`Failed to fetch history: ${res.status}`)
      const data = await res.json()
      setReadings(data.readings)
      setMeals(data.meals)
      setInsulinDoses(data.insulinDoses)
    } catch {
      // silently fail on network error
    } finally {
      setLoading(false)
    }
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
                  <MealRow key={m.id} meal={m} />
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
