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
