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
    try {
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
        const body = await res.json().catch(() => ({}))
        setError(body.error || 'Failed to save dose.')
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
        <CardTitle>Log Insulin Dose</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="timestamp">Date & Time</Label>
            <Input id="timestamp" name="timestamp" type="datetime-local" defaultValue={defaultTime} required />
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
