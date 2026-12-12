'use client'

import { useMemo, useState } from 'react'
import { useMockTests, usePractice, useMistakes } from '@/hooks/use-data'
import { computeOverallStats, computePracticeStats, computeMistakeStats } from '@/lib/analytics'
import { PageHeader, SectionCard, EmptyState, StatCard, BlockSkeleton } from '@/components/jee/primitives'
import { ScoreAreaChart, SubjectLineChart, AccuracyLineChart, ComparisonBarChart, ChapterAccuracyChart, subjectColor, CHART_ACCENT, CHART_ACCENT_2, CHART_VIOLET, CHART_ROSE } from '@/components/jee/charts'
import { SUBJECT_META } from '@/lib/chapters'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { BarChart3, ShieldCheck, TrendingUp, TrendingDown, Zap, Percent, Scale, Clock3, ArrowUpRight, ArrowDownRight } from 'lucide-react'

export function AnalyticsView() {
  const { data: tests = [], isLoading } = useMockTests()
  const { data: practice = [] } = usePractice()
  const { data: mistakes = [] } = useMistakes()

  const stats = useMemo(() => computeOverallStats(tests), [tests])
  const prStats = useMemo(() => computePracticeStats(practice), [practice])
  const mkStats = useMemo(() => computeMistakeStats(mistakes), [mistakes])

  const [metric, setMetric] = useState<'total' | 'percent'>('total')
  const [showMain, setShowMain] = useState(true)
  const [showAdv, setShowAdv] = useState(true)

  const filtered = useMemo(
    () => stats.points.filter((p) => (p.examType === 'MAIN' ? showMain : p.examType === 'ADVANCED' ? showAdv : true)),
    [stats.points, showMain, showAdv]
  )

  const trendUp = stats.latestDelta !== null && stats.latestDelta > 0
  const trendDown = stats.latestDelta !== null && stats.latestDelta < 0

  const chapterBars = useMemo(() => {
    return prStats.chapters
      .filter((c) => c.attempted >= 6)
      .slice(0, 10)
      .map((c) => ({ label: c.chapter, accuracy: c.accuracy, color: subjectColor(c.subject), subject: c.subject, attempted: c.attempted }))
  }, [prStats])

  if (isLoading) {
    return (
      <div className="space-y-5">
        <PageHeader title={<>Performance <span className="text-brand-red">Analytics</span></>} subtitle="Loading your data…" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <BlockSkeleton key={i} className="h-28" />
          ))}
        </div>
        <BlockSkeleton className="h-72" />
      </div>
    )
  }

  if (tests.length === 0) {
    return (
      <div className="space-y-5">
        <PageHeader title={<>Performance <span className="text-brand-red">Analytics</span></>} subtitle="Deep-dive into every mock and subject" />
        <EmptyState
          icon={BarChart3}
          title="Analytics unlock with mock data"
          description="Log a few mock tests and this page becomes your personal performance lab — score curves, accuracy trends, consistency, Main vs Advanced splits and chapter diagnostics."
        />
      </div>
    )
  }

  const strongest = stats.strongest
  const weakest = stats.weakest

  return (
    <div className="space-y-5">
      <PageHeader
        title={<>Performance <span className="text-brand-red">Analytics</span></>}
        subtitle="Everything updates automatically as you add, edit or delete mock tests."
      />

      {/* Insight strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Score trend"
          value={
            <span className={cn('flex items-center gap-1', trendUp ? 'text-emerald-500' : trendDown ? 'text-rose-500' : '')}>
              {trendUp ? <ArrowUpRight className="size-5" /> : trendDown ? <ArrowDownRight className="size-5" /> : null}
              {stats.latestDelta === null ? '—' : `${stats.latestDelta > 0 ? '+' : ''}${stats.latestDelta}`}
            </span>
          }
          sub={`Latest ${stats.latestTotal} vs previous test`}
          icon={trendUp ? TrendingUp : TrendingDown}
          
        />
        <StatCard
          label="Consistency"
          value={`${stats.consistency}%`}
          icon={ShieldCheck}
         
          sub={`Std deviation ±${stats.stdDev} marks`}
        />
        <StatCard
          label="Strongest subject"
          value={strongest ? strongest.label : '—'}
          sub={strongest ? `Avg ${strongest.averagePercent}% · best ${strongest.best}/${strongest.bestMaximum}` : undefined}
          icon={Zap}
         
        />
        <StatCard
          label="Weakest subject"
          value={weakest ? weakest.label : '—'}
          sub={weakest ? `Avg ${weakest.averagePercent}% · best ${weakest.best}/${weakest.bestMaximum}` : undefined}
          icon={Scale}
         
        />
      </div>

      {/* Progression */}
      <SectionCard
        title="Overall score progression"
        subtitle={`${stats.count} mocks · chronological`}
        actions={
          <div className="flex items-center gap-1 rounded-lg border p-0.5">
            {(['total', 'percent'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMetric(m)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  metric === m ? 'apex-filter-active' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {m === 'total' ? 'Marks' : 'Percent'}
              </button>
            ))}
          </div>
        }
      >
        {metric === 'total' ? (
          <ScoreAreaChart data={stats.points} height={280} />
        ) : (
          <AccuracyLineChart data={stats.points} height={280} />
        )}
      </SectionCard>

      {/* Subject + accuracy */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <SectionCard title="Subject-wise progression" subtitle="Physics, Chemistry and Mathematics across every mock">
          <SubjectLineChart data={stats.points} height={260} />
          <div className="mt-3 grid grid-cols-3 gap-2">
            {stats.subjects.map((s) => {
              const meta = SUBJECT_META[s.subject === 'math' ? 'MATHEMATICS' : s.subject.toUpperCase()]
              return (
                <div key={s.subject} className="rounded-lg border bg-secondary/40 p-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="size-2 rounded-full" style={{ background: meta.color }} />
                    {s.label}
                  </p>
                  <p className="tabular font-metric mt-1 text-sm font-semibold">
                    avg {s.averagePercent}%
                    <span className="text-xs font-normal text-muted-foreground"> · best {s.best}/{s.bestMaximum}</span>
                  </p>
                </div>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard title="Accuracy trend" subtitle="Share of attempted questions answered correctly">
          <AccuracyLineChart data={stats.points} height={260} />
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-lg border bg-secondary/40 p-2.5">
              <p className="text-[11px] text-muted-foreground">Overall accuracy</p>
              <p className="tabular font-metric mt-1 text-sm font-semibold">{stats.overallAccuracy}%</p>
            </div>
            <div className="rounded-lg border bg-secondary/40 p-2.5">
              <p className="text-[11px] text-muted-foreground">Questions faced</p>
              <p className="tabular font-metric mt-1 text-sm font-semibold">{stats.totalQuestionsAttempted}</p>
            </div>
            <div className="rounded-lg border bg-secondary/40 p-2.5">
              <p className="text-[11px] text-muted-foreground">Avg test time</p>
              <p className="tabular font-metric mt-1 text-sm font-semibold">{Math.round(stats.totalTimeHours / Math.max(1, stats.count) * 60)}m</p>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Main vs Advanced */}
      <SectionCard
        title="JEE Main vs Advanced"
        subtitle="Violet bars are Advanced papers, green bars are Main"
        actions={
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setShowMain(!showMain)}
              className={cn('flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium transition-colors', showMain ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}
            >
              <span className="size-2 rounded-full" style={{ background: CHART_ACCENT }} /> Main
            </button>
            <button
              onClick={() => setShowAdv(!showAdv)}
              className={cn('flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium transition-colors', showAdv ? 'border-violet-500/40 bg-violet-500/10 text-violet-600 dark:text-violet-400' : 'text-muted-foreground')}
            >
              <span className="size-2 rounded-full" style={{ background: CHART_VIOLET }} /> Advanced
            </button>
          </div>
        }
      >
        <ComparisonBarChart data={filtered} height={240} />
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
          <div className="rounded-lg border bg-secondary/40 p-2.5">
            <p className="text-[11px] text-muted-foreground">Main avg</p>
            <p className="tabular font-metric mt-1 text-sm font-semibold">
              {stats.mainStats.avg} <span className="text-xs font-normal text-muted-foreground">({stats.mainStats.count} tests)</span>
            </p>
          </div>
          <div className="rounded-lg border bg-secondary/40 p-2.5">
            <p className="text-[11px] text-muted-foreground">Main best</p>
            <p className="tabular font-metric mt-1 text-sm font-semibold">{stats.mainStats.best}</p>
          </div>
          <div className="rounded-lg border bg-secondary/40 p-2.5">
            <p className="text-[11px] text-muted-foreground">Advanced avg</p>
            <p className="tabular font-metric mt-1 text-sm font-semibold">
              {stats.advStats.avg} <span className="text-xs font-normal text-muted-foreground">({stats.advStats.count} tests)</span>
            </p>
          </div>
          <div className="rounded-lg border bg-secondary/40 p-2.5">
            <p className="text-[11px] text-muted-foreground">Advanced best</p>
            <p className="tabular font-metric mt-1 text-sm font-semibold">{stats.advStats.best}</p>
          </div>
        </div>
      </SectionCard>

      {/* Chapter diagnostics */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <SectionCard title="Chapter-wise practice accuracy" subtitle="From your question practice logs (min. 6 questions)">
          {chapterBars.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Log practice sessions with at least 6 questions per chapter to unlock chapter diagnostics.
            </div>
          ) : (
            <ChapterAccuracyChart data={chapterBars} height={Math.max(200, chapterBars.length * 26 + 40)} />
          )}
        </SectionCard>

        <div className="space-y-3">
          <SectionCard title="Mistake profile" subtitle="Where your marks leak">
            {mistakes.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No mistakes recorded yet — your mistake book is clean.</div>
            ) : (
              <div className="space-y-2.5">
                {mkStats.byType.map((t) => {
                  const label = { CONCEPTUAL: 'Conceptual', CALCULATION: 'Calculation', SILLY: 'Silly mistakes', TIME: 'Time management' }[t.type]
                  const pct = mkStats.total ? Math.round((t.count / mkStats.total) * 100) : 0
                  const color = t.type === 'CONCEPTUAL' ? CHART_ROSE : t.type === 'CALCULATION' ? CHART_ACCENT_2 : t.type === 'SILLY' ? '#64748b' : CHART_VIOLET
                  return (
                    <div key={t.type}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">{label}</span>
                        <span className="tabular font-metric text-muted-foreground">
                          {t.count} · {pct}%{t.open ? ` · ${t.open} open` : ''}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-secondary/80">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                      </div>
                    </div>
                  )
                })}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded-lg border bg-secondary/40 p-2.5 text-center">
                    <p className="tabular font-metric text-base font-semibold">{mkStats.total}</p>
                    <p className="text-[10px] text-muted-foreground">recorded</p>
                  </div>
                  <div className="rounded-lg border bg-secondary/40 p-2.5 text-center">
                    <p className="tabular font-metric text-base font-semibold">{mkStats.open}</p>
                    <p className="text-[10px] text-muted-foreground">still open</p>
                  </div>
                  <div className="rounded-lg border bg-secondary/40 p-2.5 text-center">
                    <p className="tabular font-metric text-base font-semibold">{mkStats.resolutionRate}%</p>
                    <p className="text-[10px] text-muted-foreground">resolved</p>
                  </div>
                </div>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Efficiency snapshot" subtitle="Marks per minute and speed">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border bg-secondary/40 p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Clock3 className="size-3.5" /> Marks / hour (latest)
                </div>
                <p className="tabular font-metric mt-1.5 text-lg font-semibold">
                  {stats.latest && stats.latest.timeTaken ? Math.round(((stats.latest.physics + stats.latest.chemistry + stats.latest.math) / stats.latest.timeTaken) * 60) : '—'}
                </p>
              </div>
              <div className="rounded-lg border bg-secondary/40 p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Percent className="size-3.5" /> Attempt rate (latest)
                </div>
                <p className="tabular font-metric mt-1.5 text-lg font-semibold">
                  {stats.latest ? Math.round((stats.latest.attempted / Math.max(1, stats.latest.attempted + stats.latest.unattempted)) * 100) : '—'}%
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Top aspirants typically attempt 85%+ of the paper with 75%+ accuracy. Use the accuracy trend to decide whether to push attempts or stabilise precision first.
            </p>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}
