import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts'
import type { TonePoint } from '@/lib/types'
import { ChartCard } from './chart-card'

interface ChartTooltipPayloadEntry {
  value?: number | string
  dataKey?: string | number
  name?: string | number
  payload?: { tone?: number; date?: string }
}

interface ChartTooltipProps {
  active?: boolean
  payload?: Array<ChartTooltipPayloadEntry>
  label?: string | number
}

interface ToneChartProps {
  data: TonePoint[]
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

/**
 * Format a numeric tone value, preserving the sign.
 * Examples: 0.42 -> "+0.42", -0.15 -> "-0.15", 0 -> "0.00".
 * NEVER strips the minus sign — recharts hands us the raw value and we render it as-is.
 */
function formatTone(v: number): string {
  if (!Number.isFinite(v)) return '—'
  if (v > 0) return `+${v.toFixed(2)}`
  // toFixed on a negative number already preserves the leading '-'.
  return v.toFixed(2)
}

function ToneTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null

  // IMPORTANT: do NOT pull payload[0] — the first series in render order is the
  // clamped `pos` Area, which is 0 for negative datapoints. That was the source of
  // the "0.00 avg tone" bug on negative values. Read the raw `tone` from the row.
  const tonePayload =
    payload.find((p) => p.dataKey === 'tone') ?? payload[payload.length - 1]
  const raw =
    tonePayload?.payload?.tone ??
    (typeof tonePayload?.value === 'number' ? tonePayload.value : undefined)

  if (typeof raw !== 'number') return null

  const color =
    raw > 0.5
      ? 'var(--tone-pos)'
      : raw < -0.5
        ? 'var(--tone-neg)'
        : 'var(--tone-neu)'

  return (
    <div className="bg-popover text-popover-fg border border-border-strong rounded-md shadow-sm px-3 py-2">
      <p className="text-[11px] text-fg-muted mb-0.5 font-mono">
        {formatDate(label as string)}
      </p>
      <p
        className="text-[13px] font-medium tabular-nums font-mono"
        style={{ color }}
      >
        {formatTone(raw)} avg tone
      </p>
    </div>
  )
}

/** Derive clamped series for positive and negative fills */
function splitToneData(data: TonePoint[]) {
  return data.map((pt) => ({
    date: pt.date,
    tone: pt.tone,
    pos: pt.tone >= 0 ? pt.tone : 0,
    neg: pt.tone < 0 ? pt.tone : 0,
  }))
}

const axisTickStyle = {
  fill: 'var(--fg-subtle)',
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
}

export function ToneChart({ data, isLoading, error, onRetry }: ToneChartProps) {
  const isEmpty = !isLoading && !error && data.length === 0
  const chartData = splitToneData(data)

  return (
    <ChartCard
      title="Tone over time"
      description="Aggregate sentiment score"
      isLoading={isLoading}
      isEmpty={isEmpty}
      error={error}
      onRetry={onRetry}
    >
      <ResponsiveContainer width="100%" height={220}>
        {/* See coverage-chart.tsx for rationale on these margins. */}
        <ComposedChart data={chartData} margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
          <defs>
            {/* Positive gradient: tone-pos 35% → 0 */}
            <linearGradient id="tone-pos-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--tone-pos)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--tone-pos)" stopOpacity={0} />
            </linearGradient>
            {/* Negative gradient: tone-neg 35% → 0 (inverted: fills downward) */}
            <linearGradient id="tone-neg-gradient" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="var(--tone-neg)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--tone-neg)" stopOpacity={0} />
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
            tickCount={5}
            // Preserve the sign on every tick. recharts passes the raw signed
            // numeric value here — never apply Math.abs(); negative ticks must
            // render with their minus sign.
            tickFormatter={(v: number) => {
              if (!Number.isFinite(v)) return ''
              if (v > 0) return `+${v}`
              // String(-0.15) === "-0.15" — leading minus preserved.
              return String(v)
            }}
            width={40}
          />
          <Tooltip
            content={<ToneTooltip />}
            cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }}
          />

          {/* Subtle zero reference line */}
          <ReferenceLine
            y={0}
            stroke="var(--border-strong)"
            strokeDasharray="2 3"
            strokeWidth={1}
          />

          {/* Positive fill area */}
          <Area
            type="monotone"
            dataKey="pos"
            stroke="none"
            fill="url(#tone-pos-gradient)"
            fillOpacity={1}
            dot={false}
            activeDot={false}
            legendType="none"
            isAnimationActive={false}
          />

          {/* Negative fill area */}
          <Area
            type="monotone"
            dataKey="neg"
            stroke="none"
            fill="url(#tone-neg-gradient)"
            fillOpacity={1}
            dot={false}
            activeDot={false}
            legendType="none"
            isAnimationActive={false}
          />

          {/* Tone line rendered on top */}
          <Line
            type="monotone"
            dataKey="tone"
            stroke="var(--fg-muted)"
            strokeWidth={1.5}
            dot={false}
            activeDot={{ r: 3, fill: 'var(--fg-muted)', strokeWidth: 0 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
