import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { TimelinePoint } from '@/lib/types'
import { ChartCard } from './chart-card'

interface ChartTooltipProps {
  active?: boolean
  payload?: Array<{ value?: number | string }>
  label?: string | number
}

interface CoverageChartProps {
  data: TimelinePoint[]
  isLoading: boolean
  error: string | null
  onRetry?: () => void
}

const dateFormatter = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })

function formatDate(value: string): string {
  try {
    return dateFormatter.format(new Date(value))
  } catch {
    return value
  }
}

function CoverageTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-popover text-popover-fg border border-border-strong shadow-sm rounded-md px-3 py-2">
      <p
        className="text-[11px] text-fg-muted mb-0.5 font-mono"
      >
        {formatDate(label as string)}
      </p>
      <p
        className="text-[13px] font-medium tabular-nums font-mono"
      >
        {(payload[0]?.value as number)?.toLocaleString()} articles
      </p>
    </div>
  )
}

const axisTickStyle = {
  fill: 'var(--fg-subtle)',
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
}

export function CoverageChart({ data, isLoading, error, onRetry }: CoverageChartProps) {
  const isEmpty = !isLoading && !error && data.length === 0

  return (
    <ChartCard
      title="Coverage over time"
      description="Article volume by date"
      isLoading={isLoading}
      isEmpty={isEmpty}
      error={error}
      onRetry={onRetry}
    >
      <ResponsiveContainer width="100%" height={220}>
        {/* margin.right keeps the last X-axis tick (e.g. "Apr 28") from
            clipping at the card edge. left:0 (instead of -16) lets the YAxis
            sit naturally — the tick text was being cropped at high digit
            counts (e.g. "135"). */}
        <AreaChart data={data} margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="coverage-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="2 3"
            stroke="var(--border)"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={axisTickStyle}
            axisLine={{ stroke: 'var(--border)' }}
            tickLine={false}
            tickCount={6}
          />
          <YAxis
            tick={axisTickStyle}
            axisLine={{ stroke: 'var(--border)' }}
            tickLine={false}
            tickCount={4}
            tickFormatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)}
            width={40}
          />
          <Tooltip content={<CoverageTooltip />} cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--chart-1)"
            strokeWidth={1.75}
            fill="url(#coverage-gradient)"
            fillOpacity={1}
            dot={false}
            activeDot={{ r: 3, fill: 'var(--chart-1)', strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
