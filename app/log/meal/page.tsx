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
    try {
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
        const body = await res.json().catch(() => ({}))
        setError(body.error || 'Failed to save meal.')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const [defaultTime] = useState(() => new Date().toISOString().slice(0, 16))

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Log Meal</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="timestamp">Date & Time</Label>
            <Input id="timestamp" name="timestamp" type="datetime-local" defaultValue={defaultTime} required />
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
