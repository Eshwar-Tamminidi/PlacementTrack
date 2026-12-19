import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { tone, format, Empty } from './ui'
import { activity, metrics, percent, day } from '../../../shared/logic'
export default function Plot({ rows, end = day() }) {
  const [range, set] = useState(30)
  const reduced = useReducedMotion()
  const data = activity(rows, range, end)
  const dist = metrics(rows).distribution.filter((s) => s.value)
  const tooltip = {
    background: 'var(--card)',
    color: 'var(--ink)',
    border: '1px solid var(--line)',
    borderRadius: 10,
  }
  return (
    <div className="charts">
      <section className="panel">
        <div className="between mb-5">
          <h2>Application activity</h2>
          <div className="tabs">
            {[7, 30, 90].map((n) => (
              <button className={range === n ? 'selected' : ''} key={n} onClick={() => set(n)}>
                {n}D
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={216} minWidth={0}>
          <AreaChart data={data} margin={{ left: -29, right: 14, top: 8 }}>
            <defs>
              <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--activity)" stopOpacity=".32" />
                <stop offset="100%" stopColor="var(--activity)" stopOpacity=".015" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
            <XAxis
              dataKey="date"
              tick={{ fill: 'var(--muted)' }}
              tickFormatter={(d) => format(d)}
              tickMargin={10}
              minTickGap={23}
            />
            <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)' }} />
            <Tooltip
              contentStyle={tooltip}
              itemStyle={{ color: 'var(--ink)' }}
              labelFormatter={(d) => format(d)}
            />
            <Area
              type="monotone"
              name="Applications"
              dataKey="count"
              stroke="var(--activity)"
              strokeWidth={2.7}
              fill="url(#fill)"
              isAnimationActive={!reduced}
              animationDuration={450}
            />
          </AreaChart>
        </ResponsiveContainer>
      </section>
      <section className="panel">
        <h2>Status breakdown</h2>
        {rows.length ? (
          <div className="distribution">
            <div className="relative">
              <ResponsiveContainer width="100%" height={200} minWidth={0}>
                <PieChart>
                  <Pie
                    data={dist}
                    dataKey="value"
                    innerRadius="70%"
                    outerRadius="95%"
                    stroke="none"
                    paddingAngle={2}
                    cornerRadius={3}
                    isAnimationActive={!reduced}
                    animationDuration={450}
                  >
                    {dist.map((o) => (
                      <Cell key={o.name} fill={tone(o.name)} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltip} itemStyle={{ color: 'var(--ink)' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="center">
                <b>{rows.length}</b>
                <small>Total</small>
              </div>
            </div>
            <div>
              {dist.map(({ name, value }) => (
                <div key={name} className="legend">
                  <i style={{ background: tone(name) }} />
                  {name}
                  <strong>{value}</strong>
                  <small>{percent(value, rows.length)}%</small>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <Empty>Add an application to see its status here.</Empty>
        )}
      </section>
    </div>
  )
}
