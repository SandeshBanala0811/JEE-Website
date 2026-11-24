'use client'

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TestPoint, SubjectStat } from '@/lib/analytics'
import { SUBJECT_META } from '@/lib/chapters'

const SUBJECT_COLORS: Record<string, string> = {
  PHYSICS: SUBJECT_META.PHYSICS.color,
  CHEMISTRY: SUBJECT_META.CHEMISTRY.color,
  MATHEMATICS: SUBJECT_META.MATHEMATICS.color,
  physics: SUBJECT_META.PHYSICS.color,
  chemistry: SUBJECT_META.CHEMISTRY.color,
  math: SUBJECT_META.MATHEMATICS.color,
}

export const CHART_ACCENT = '#10b981'
export const CHART_ACCENT_2 = '#f59e0b'
export const CHART_VIOLET = '#8b5cf6'
export const CHART_ROSE = '#f43f5e'

/* ---------- shared tooltip ---------- */
function ChartTip({ active, payload, label, formatter }: {
  active?: boolean
  payload?: Array<{ name?: string; value?: number | string; color?: string; dataKey?: string | number; payload?: Record<string, unknown> }>
  label?: string | number
  formatter?: (p: Array<{ name?: string; value?: number | string; color?: string; dataKey?: string | number; payload?: Record<string, unknown> }>) => React.ReactNode
}) {
  if (!active || !payload?.length) return null
  const first = payload[0]?.payload as { name?: string; date?: string; examType?: string } | undefined
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
      {first?.name ? <p className="mb-1 max-w-48 truncate font-semibold text-popover-foreground">{first.name}</p> : null}
      {first?.date ? (
        <p className="mb-1 text-[10px] text-muted-foreground">
          {new Date(first.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          {first.examType ? ` · ${first.examType === 'ADVANCED' ? 'Advanced' : 'Main'}` : ''}
        </p>
      ) : label ? (
        <p className="mb-1 font-semibold text-popover-foreground">{label}</p>
      ) : null}
      {formatter ? (
        formatter(payload)
      ) : (
        <div className="space-y-0.5">
          {payload.map((p, i) => (
            <div key={i} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="size-2 rounded-full" style={{ background: p.color ?? ((p.payload as { fill?: string })?.fill ?? '#888') }} />
                {p.name}
              </span>
              <span className="tabular font-medium text-popover-foreground">{p.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const axisProps = {
  stroke: 'hsl(var(--muted-foreground))',
  strokeOpacity: 0.35,
  tickLine: false,
  axisLine: false,
  tick: { fontSize: 11, fill: 'hsl(var(--muted-foreground))' },
} as const

function GridPlain() {
  return <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
}

/* ---------- score progression (overall area) ---------- */
export function ScoreAreaChart({ data, height = 260 }: { data: TestPoint[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_ACCENT} stopOpacity={0.28} />
            <stop offset="100%" stopColor={CHART_ACCENT} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <GridPlain />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis {...axisProps} domain={[0, (max: number) => Math.max(50, Math.ceil((max * 1.15) / 50) * 50)]} />
        <Tooltip content={<ChartTip />} cursor={{ stroke: 'hsl(var(--border))' }} />
        <Area
          type="monotone"
          dataKey="total"
          name="Score"
          stroke={CHART_ACCENT}
          strokeWidth={2.2}
          fill="url(#scoreFill)"
          dot={{ r: 2.5, fill: CHART_ACCENT, strokeWidth: 0 }}
          activeDot={{ r: 4.5 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/* ---------- subject-wise lines ---------- */
export function SubjectLineChart({
  data,
  height = 260,
}: {
  data: Array<{ label: string; date?: string; name?: string; examType?: string; physics: number; chemistry: number; math: number }>
  height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <GridPlain />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis {...axisProps} domain={[0, (max: number) => Math.max(50, Math.ceil(max * 1.15 / 20) * 20)]} />
        <Tooltip content={<ChartTip />} cursor={{ stroke: 'hsl(var(--border))' }} />
        <Line type="monotone" dataKey="physics" name="Physics" stroke={SUBJECT_COLORS.physics} strokeWidth={2} dot={{ r: 2.2, strokeWidth: 0 }} activeDot={{ r: 4 }} />
        <Line type="monotone" dataKey="chemistry" name="Chemistry" stroke={SUBJECT_COLORS.chemistry} strokeWidth={2} dot={{ r: 2.2, strokeWidth: 0 }} activeDot={{ r: 4 }} />
        <Line type="monotone" dataKey="math" name="Mathematics" stroke={SUBJECT_COLORS.math} strokeWidth={2} dot={{ r: 2.2, strokeWidth: 0 }} activeDot={{ r: 4 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

/* ---------- accuracy line ---------- */
export function AccuracyLineChart({ data, height = 220 }: { data: TestPoint[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <GridPlain />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis {...axisProps} domain={[0, 100]} unit="%" />
        <Tooltip content={<ChartTip />} cursor={{ stroke: 'hsl(var(--border))' }} />
        <Line type="monotone" dataKey="accuracy" name="Accuracy" stroke={CHART_ACCENT_2} strokeWidth={2.2} dot={{ r: 2.5, fill: CHART_ACCENT_2, strokeWidth: 0 }} activeDot={{ r: 4.5 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

/* ---------- comparison bar (main vs advanced) ---------- */
export function ComparisonBarChart({
  data,
  height = 240,
}: {
  data: Array<{ label: string; total: number; examType: string; name?: string; date?: string }>
  height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="18%">
        <GridPlain />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
        <YAxis {...axisProps} />
        <Tooltip
          content={<ChartTip />}
          cursor={{ fill: 'hsl(var(--muted))', fillOpacity: 0.4 }}
        />
        <Bar dataKey="total" name="Score" radius={[4, 4, 0, 0]} maxBarSize={26}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.examType === 'ADVANCED' ? CHART_VIOLET : CHART_ACCENT} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/* ---------- horizontal subject bars ---------- */
export function SubjectBarH({
  data,
  height = 180,
  max,
}: {
  data: Array<{ label: string; value: number; color: string }>
  height?: number
  max?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }} barCategoryGap="26%">
        <XAxis type="number" hide domain={[0, max ?? 'dataMax']} />
        <YAxis type="category" dataKey="label" width={88} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
        <Tooltip
          content={<ChartTip />}
          cursor={{ fill: 'hsl(var(--muted))', fillOpacity: 0.4 }}
        />
        <Bar dataKey="value" name="Avg score" radius={[0, 5, 5, 0]} maxBarSize={18}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color} fillOpacity={0.9} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/* ---------- donut ---------- */
export function DonutChart({
  segments,
  centerLabel,
  centerSub,
  height = 200,
}: {
  segments: Array<{ label: string; value: number; color: string }>
  centerLabel?: string
  centerSub?: string
  height?: number
}) {
  const total = segments.reduce((a, s) => a + s.value, 0)
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={total ? segments : segments.map((s) => ({ ...s, value: 1 }))}
            dataKey="value"
            nameKey="label"
            innerRadius="72%"
            outerRadius="92%"
            paddingAngle={total ? 2 : 0}
            strokeWidth={0}
            startAngle={90}
            endAngle={-270}
          >
            {segments.map((s, i) => (
              <Cell key={i} fill={s.color} fillOpacity={total ? s.value ? 1 : 0.15 : 0.12} />
            ))}
          </Pie>
          <Tooltip
            content={<ChartTip />}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="tabular text-xl font-semibold">{centerLabel}</span>
        {centerSub ? <span className="text-[11px] text-muted-foreground">{centerSub}</span> : null}
      </div>
    </div>
  )
}

/* ---------- chapter accuracy bars ---------- */
export function ChapterAccuracyChart({
  data,
  height = 260,
}: {
  data: Array<{ label: string; accuracy: number; color: string; subject: string; attempted?: number }>
  height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 30, left: 8, bottom: 0 }}>
        <XAxis type="number" hide domain={[0, 100]} />
        <YAxis
          type="category"
          dataKey="label"
          width={150}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
        />
        <Tooltip
          content={<ChartTip />}
          cursor={{ fill: 'hsl(var(--muted))', fillOpacity: 0.4 }}
        />
        <Bar dataKey="accuracy" name="Accuracy" radius={[0, 4, 4, 0]} maxBarSize={14}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/* ---------- mini sparkline ---------- */
export function Sparkline({ data, color = CHART_ACCENT, height = 36 }: { data: Array<{ v: number }>; color?: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={`spark-${color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.6} fill={`url(#spark-${color.slice(1)})`} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function subjectColor(subject: string) {
  return SUBJECT_COLORS[subject] ?? CHART_ACCENT
}

export type { SubjectStat }
