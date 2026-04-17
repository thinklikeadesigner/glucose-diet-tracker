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
        <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Low', fill: '#ef4444', fontSize: 10 }} />
        <ReferenceLine y={180} stroke="#f97316" strokeDasharray="4 4" label={{ value: 'High', fill: '#f97316', fontSize: 10 }} />
        {mealTimes.map((t, i) => (
          <ReferenceLine key={`meal-${i}`} x={t} stroke="#22c55e" strokeDasharray="2 2" />
        ))}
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
