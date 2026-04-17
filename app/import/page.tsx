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
    try {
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
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleConfirm() {
    setConfirming(true)
    try {
      const res = await fetch('/api/import/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ importId, readings }),
      })
      if (res.ok) {
        router.push('/')
      } else {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'Failed to save readings.')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setConfirming(false)
    }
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
