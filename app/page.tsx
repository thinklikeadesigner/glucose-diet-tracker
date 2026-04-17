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
