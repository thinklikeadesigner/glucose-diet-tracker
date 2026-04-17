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
    try {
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
        const body = await res.json().catch(() => ({}))
        setError(body.error || 'Failed to save reading.')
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
        <CardTitle>Log Glucose Reading</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="timestamp">Date & Time</Label>
            <Input id="timestamp" name="timestamp" type="datetime-local" defaultValue={defaultTime} required />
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
