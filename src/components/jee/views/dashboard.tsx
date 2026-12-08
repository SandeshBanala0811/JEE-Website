'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useMockTests, useProfile, useRevision, useGoals, usePractice, useMistakes } from '@/hooks/use-data'
import { computeOverallStats, computeRevisionStats, computeGoalStats, computePracticeStats, computeMistakeStats, nextExam, daysUntil } from '@/lib/analytics'
import { StatCard, SectionCard, ProgressBar, EmptyState, StatSkeleton, fmtDate, ExamTypeBadge } from '@/components/jee/primitives'
import { ScoreAreaChart, SubjectBarH, Sparkline, subjectColor } from '@/components/jee/charts'
import { Button } from '@/components/ui/button'
import { SUBJECT_META, SUBJECTS } from '@/lib/chapters'
import { cn } from '@/lib/utils'
import type { ViewId } from '@/lib/store'
import {
  Trophy,
  Gauge,
  Activity,
  ClipboardList,
  Plus,
  Target,
  RefreshCcw,
  ArrowUpRight,
  CalendarDays,
  BookOpenCheck,
  BookOpen,
  FunctionSquare,
  PencilLine,
  ArrowRight,
} from 'lucide-react'

export function DashboardView({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const { data: tests = [], isLoading: tl } = useMockTests()
  const { data: profile, isLoading: pl } = useProfile()
  const { data: revData, isLoading: rl } = useRevision()
  const { data: goals = [], isLoading: gl } = useGoals()
  const { data: practice = [] } = usePractice()
  const { data: mistakes = [] } = useMistakes()

  const stats = useMemo(() => computeOverallStats(tests), [tests])
  const revStats = useMemo(() => computeRevisionStats(revData?.chapters ?? []), [revData])
  const goalStats = useMemo(() => computeGoalStats(goals), [goals])
  const prStats = useMemo(() => computePracticeStats(practice), [practice])
  const exam = nextExam(profile)
  const [trendExam, setTrendExam] = useState('all')
  const [trendRange, setTrendRange] = useState('all')
  const trendStart = new Date()
  trendStart.setHours(0, 0, 0, 0)
  trendStart.setDate(trendStart.getDate() - Number(trendRange) + 1)
  const trendPoints = stats.points.filter((point) =>
    (trendExam === 'all' || point.examType === trendExam)
    && (trendRange === 'all' || new Date(point.date) >= trendStart))

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = (profile?.name ?? 'Student').split(' ')[0]

  const activeGoals = goalStats.active.slice(0, 4)
  const weakest = prStats.chapters
    .filter((chapter) => chapter.attempted > 0 && chapter.accuracy < 100)
    .sort((a, b) => a.accuracy - b.accuracy || b.attempted - a.attempted)[0]
  const openMistakes = computeMistakeStats(mistakes.filter((mistake) => mistake.status === 'OPEN')).byChapter[0]
  const dueRevision = (revData?.chapters ?? [])
    .filter((chapter) => chapter.targetDate && (daysUntil(chapter.targetDate) ?? 1) <= 0)
    .sort((a, b) => (a.targetDate ?? '').localeCompare(b.targetDate ?? ''))[0]
  const suggestions = [
    {
      view: 'practice',
      icon: PencilLine,
      title: weakest ? `Practise ${weakest.chapter}` : 'Log a practice session',
      reason: weakest
        ? `${weakest.accuracy}% accuracy across ${weakest.attempted} attempted questions.`
        : 'Practice logs show which chapters need another pass.',
    },
    {
      view: 'mistakes',
      icon: BookOpenCheck,
      title: openMistakes ? `Review ${openMistakes.chapter} mistakes` : 'Open your mistake book',
      reason: openMistakes
        ? `${openMistakes.count} unresolved ${openMistakes.count === 1 ? 'mistake' : 'mistakes'} in this chapter.`
        : 'Save the reasoning you want to revisit after practice.',
    },
    {
      view: 'revision',
      icon: RefreshCcw,
      title: dueRevision ? `Revise ${dueRevision.chapter}` : 'Check your revision plan',
      reason: dueRevision && dueRevision.targetDate
        ? `Revision target ${fmtDate(dueRevision.targetDate)}.`
        : 'Choose a chapter and set its next revision date.',
    },
  ] as const
  const recentTests = [...tests].slice(0, 5)
  const today = new Date()
  const studyWeek = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - 6 + index)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    const count = practice.filter((entry) => entry.date.startsWith(key)).length
      + tests.filter((test) => test.date.startsWith(key)).length
      + (revData?.logs ?? []).filter((log) => log.kind !== 'TARGET' && log.date.startsWith(key)).length
    return { key, day: date.toLocaleDateString('en', { weekday: 'short' }), count }
  })
  const busiestDay = studyWeek.reduce<(typeof studyWeek)[number] | undefined>(
    (best, day) => day.count > (best?.count ?? 0) ? day : best, undefined)
  const sparkData = stats.points.map((p) => ({ v: p.total }))

  const subjectOf = (s: 'physics' | 'chemistry' | 'math') =>
    stats.subjects.find((x) => x.subject === s)

  return (
    <div className="space-y-5">
      <SectionCard title="Next up" className="apex-dashboard-glow">
        <div className="grid gap-2 sm:grid-cols-3">
          {suggestions.map(({ view, icon: Icon, title, reason }, index) => (
            <Link key={view} href={`/${view}`}
              className={cn('group flex min-w-0 items-center gap-3 rounded-xl border bg-card p-3 hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                index === 0 && 'border-primary/30 shadow-[0_0_16px_rgba(255,45,61,0.12)]')}>
              <Icon className={cn('size-4 shrink-0', index === 0 ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="block text-xs text-muted-foreground">{reason}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </SectionCard>
      {/* Greeting strip */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
            {greeting}, {firstName}
          </p>
          <p className="mt-1 font-reading text-sm text-muted-foreground">
            {tl
              ? 'Loading your preparation snapshot…'
              : tests.length
                ? `${stats.count} mock ${stats.count === 1 ? 'test' : 'tests'} recorded · overall accuracy ${stats.overallAccuracy}%`
                : 'Set up your first mock test to unlock your analytics.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {exam ? (
            <div className="flex items-center gap-2 rounded-xl border bg-card px-3.5 py-2">
              <CalendarDays className="size-4 text-amber-500" />
              <div className="leading-tight">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{exam.label}</p>
                <p className="tabular font-metric text-sm font-semibold">
                  {exam.days} days <span className="text-xs font-normal text-muted-foreground">to go</span>
                </p>
              </div>
            </div>
          ) : pl ? (
            <div className="h-12 w-36 animate-pulse rounded-xl bg-muted" />
          ) : (
            <Button variant="outline" size="sm" onClick={() => onNavigate('settings')} className="gap-1.5">
              <CalendarDays className="size-3.5" /> Set exam date
            </Button>
          )}
        </div>
      </div>

      {/* Study workspace */}
      <section className="apex-hero apex-dashboard-glow overflow-hidden rounded-2xl border px-5 py-6 sm:px-7 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Your study workspace</p>
            <h2 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">Your next breakthrough starts with understanding.</h2>
            <p className="mt-3 font-reading text-sm leading-relaxed text-muted-foreground">Review a concept, practise a question, or revisit what you've learnt. One focused step at a time.</p>
          </div>
          <Button onClick={() => onNavigate('notes')} className="gap-2" size="lg">Continue studying <ArrowRight className="size-4" /></Button>
        </div>
        <div className="mt-6 grid gap-2 sm:grid-cols-3">
          {([
            { title: 'Short notes', subtitle: 'Review key concepts', icon: BookOpen, view: 'notes' },
            { title: 'Formula hub', subtitle: 'Find a formula or result', icon: FunctionSquare, view: 'formulas' },
            { title: 'Practice', subtitle: 'Work through your next set', icon: PencilLine, view: 'practice' },
          ] as const).map(({ title, subtitle, icon: Icon, view }) => (
            <button key={view} onClick={() => onNavigate(view)} className="group flex min-w-0 items-center gap-3 rounded-xl border bg-card/70 p-3 text-left transition-colors duration-150 hover:border-primary/25 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/25 apex-filter-active"><Icon className="size-4" /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-muted-foreground">{subtitle}</span></span>
              <ArrowRight className="size-4 shrink-0 text-primary transition-transform motion-safe:group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>
      </section>

      {/* Stat cards */}
      {tl ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <StatSkeleton key={i} />
          ))}
        </div>
      ) : tests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No mock tests yet"
          description="Log your first mock test and this dashboard will fill up with live analytics — score trends, accuracy, subject strengths and more."
          action={
            <Button onClick={() => onNavigate('mock-tests')} className="gap-1.5">
              <Plus className="size-4" /> Log your first mock test
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            label="Latest score"
            value={stats.latestTotal}
            suffix={`/ ${stats.latest ? stats.latest.maxPerSubject * 3 : 300}`}
            icon={Activity}
            trend={stats.latestDelta}
            trendLabel={`vs previous · ${stats.latest ? fmtDate(stats.latest.date) : ''}`}
          />
          <StatCard
            label="Personal best"
            value={stats.bestTotal}
            suffix={`/ ${stats.best ? stats.best.maxPerSubject * 3 : 300}`}
            icon={Trophy}
            sub={stats.best ? `${stats.best.name} · ${fmtDate(stats.best.date)}` : undefined}
          />
          <StatCard
            label="Average score"
            value={stats.avgTotal}
            icon={Gauge}
            sub={`Average ${stats.avgPercent}% across ${stats.count} tests`}
          >
            <div className="-mb-1 mt-2">
              <Sparkline data={sparkData} height={30} />
            </div>
          </StatCard>
          <StatCard
            label="Mocks attempted"
            value={stats.count}
            icon={ClipboardList}
          />
          <StatCard
            label="Overall accuracy"
            value={stats.totalQuestionsAttempted ? stats.overallAccuracy : '—'}
            suffix={stats.totalQuestionsAttempted ? '%' : undefined}
            icon={ClipboardList}
            sub={stats.totalQuestionsAttempted ? `${stats.totalCorrect}/${stats.totalQuestionsAttempted} questions correct` : 'Add question counts to a mock'}
          />
        </div>
      )}

      <SectionCard title="Study activity" subtitle="Practice, mocks and revision logged over the past seven days">
        <ul className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {studyWeek.map(({ key, day, count }) => (
            <li key={key} aria-label={`${day}, ${count} ${count === 1 ? 'activity' : 'activities'}`} className="text-center">
              <div className={cn('grid min-h-9 place-items-center rounded-lg border font-metric text-xs',
                key === busiestDay?.key ? 'border-primary/40 bg-primary/10 text-primary' : count ? 'bg-muted text-foreground' : 'text-muted-foreground')}>
                {count}
              </div>
              <span className="mt-1 block text-[11px] text-muted-foreground">{day}</span>
            </li>
          ))}
        </ul>
      </SectionCard>

      {/* Progression + subject mix */}
      {tests.length > 0 && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <SectionCard
            title="Score progression"
            subtitle="Total marks per mock"
            className="lg:col-span-2"
            actions={
              <Link
                href="/analytics"
                onClick={(e) => {
                  e.preventDefault()
                  onNavigate('analytics')
                }}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Full analytics <ArrowUpRight className="size-3" />
              </Link>
            }
          >
            <div className="mb-4 flex flex-wrap gap-2">
              <select aria-label="Exam type" value={trendExam} onChange={(event) => setTrendExam(event.target.value)} className="rounded-lg border bg-background px-2 py-1 text-sm">
                <option value="all">All exams</option>
                <option value="MAIN">JEE Main</option>
                <option value="ADVANCED">JEE Advanced</option>
              </select>
              <select aria-label="Date range" value={trendRange} onChange={(event) => setTrendRange(event.target.value)} className="rounded-lg border bg-background px-2 py-1 text-sm">
                <option value="all">All time</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
              </select>
            </div>
            {trendPoints.length ? <ScoreAreaChart data={trendPoints} /> : (
              <p className="py-12 text-center text-sm text-muted-foreground">No mocks match these filters. Try a wider date range or another exam.</p>
            )}
          </SectionCard>

          <SectionCard title="Subject-wise average" subtitle="Mean marks per subject">
            <SubjectBarH
              data={stats.subjects.map((s) => ({ label: s.label, value: s.avg, color: subjectColor(s.subject) }))}
              max={100}
              height={190}
            />
            <div className="mt-3 space-y-2">
              {stats.subjects.map((s) => {
                const meta = SUBJECT_META[s.subject === 'math' ? 'MATHEMATICS' : s.subject.toUpperCase()]
                return (
                  <div key={s.subject} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full" style={{ background: meta.color }} />
                      <span className="text-muted-foreground">{s.label} best</span>
                    </span>
                    <span className="tabular font-medium">{s.best}/100</span>
                  </div>
                )
              })}
            </div>
          </SectionCard>
        </div>
      )}

      {/* Subject cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {SUBJECTS.map((subject) => {
          const meta = SUBJECT_META[subject]
          const key = subject === 'MATHEMATICS' ? 'math' : subject.toLowerCase()
          const st = subjectOf(key as 'physics' | 'chemistry' | 'math')
          const rev = revStats.bySubject.find((r) => r.subject === subject)
          const pct = rev?.percent ?? 0
          return (
            <motion.div
              key={subject}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="apex-panel rounded-xl border bg-card p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={cn('flex size-8 items-center justify-center rounded-lg border text-xs font-bold', meta.bg, meta.text, meta.border)}>
                    {meta.short}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{meta.label}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {st && st.avg > 0 ? `Avg ${st.avg} · Best ${st.best}` : 'No mock data yet'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="tabular font-metric text-lg font-semibold leading-none">{pct}%</p>
                  <p className="text-[10px] text-muted-foreground">revised</p>
                </div>
              </div>
              <div className="mt-3">
                <ProgressBar value={pct} barClass={meta.solid} height="h-1.5" />
                <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
                  <span>{rev ? `${rev.completed}/${rev.total} chapters done` : '—'}</span>
                  <span>{rev && rev.inProgress > 0 ? `${rev.inProgress} in progress` : ''}</span>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <SectionCard
          title="Recent mock tests"
          subtitle="Your last five attempts"
          className="lg:col-span-2"
          actions={
            tests.length > 0 ? (
              <Button variant="outline" size="sm" onClick={() => onNavigate('mock-tests')}>
                View all
              </Button>
            ) : null
          }
          contentClass="p-0"
        >
          {tests.length === 0 ? (
            <div className="p-5 text-sm text-muted-foreground">No tests recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">Test</th>
                    <th className="px-3 py-2.5 font-medium">Date</th>
                    <th className="px-3 py-2.5 font-medium">Type</th>
                    <th className="hidden px-3 py-2.5 text-right font-medium md:table-cell">P / C / M</th>
                    <th className="px-3 py-2.5 text-right font-medium">Total</th>
                    <th className="px-4 py-2.5 text-right font-medium">Acc.</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTests.map((t) => {
                    const total = t.physics + t.chemistry + t.math
                    const acc = Math.round((t.correct / Math.max(1, t.attempted)) * 100)
                    return (
                      <tr key={t.id} className="border-b last:border-0 transition-colors hover:bg-accent/40">
                        <td className="max-w-44 truncate px-4 py-2.5 font-medium">{t.name}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">{fmtDate(t.date)}</td>
                        <td className="px-3 py-2.5">
                          <ExamTypeBadge type={t.examType} />
                        </td>
                        <td className="tabular hidden whitespace-nowrap px-3 py-2.5 text-right text-muted-foreground md:table-cell">
                          {Math.round(t.physics)} / {Math.round(t.chemistry)} / {Math.round(t.math)}
                        </td>
                        <td className="tabular whitespace-nowrap px-3 py-2.5 text-right font-semibold">
                          {total}
                          <span className="text-xs font-normal text-muted-foreground">/{t.maxPerSubject * 3}</span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span
                            className={cn(
                              'tabular rounded-full px-2 py-0.5 text-xs font-medium',
                              acc >= 70
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : acc >= 50
                                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                            )}
                          >
                            {acc}%
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <div className="space-y-3">
          <SectionCard
            title="Active targets"
            subtitle="From your goal planner"
            actions={
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => onNavigate('goals')}>
                All goals
              </Button>
            }
          >
            {gl ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-9 animate-pulse rounded bg-muted" />
                ))}
              </div>
            ) : activeGoals.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-3 text-center">
                <Target className="size-5 text-primary" />
                <p className="text-xs text-muted-foreground">No active goals. Plan your week in the Goals section.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeGoals.map((g) => (
                  <div key={g.id}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium">{g.title}</span>
                      <span className="tabular shrink-0 text-muted-foreground">
                        {g.currentValue}
                        {g.targetValue ? `/${g.targetValue}` : ''} {g.unit ?? ''}
                      </span>
                    </div>
                    <ProgressBar value={goalStats.progressOf(g)} className="mt-1.5" height="h-1" />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Revision pulse" subtitle="Completion and practice accuracy">
            {rl ? (
              <div className="space-y-3">
                {[0, 1].map((i) => (
                  <div key={i} className="h-9 animate-pulse rounded bg-muted" />
                ))}
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <RefreshCcw className="size-3.5 text-primary" /> Chapter completion
                  </div>
                  <span className="tabular font-metric text-sm font-semibold">{revStats.percent}%</span>
                </div>
                <ProgressBar value={revStats.percent} height="h-1.5" />
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-lg border bg-secondary/40 px-3 py-2">
                    <p className="tabular font-metric text-base font-semibold">{revStats.dueChapters.length}</p>
                    <p className="text-[10px] text-muted-foreground">chapters due</p>
                  </div>
                  <div className="rounded-lg border bg-secondary/40 px-3 py-2">
                    <p className="tabular font-metric text-base font-semibold">{prStats.accuracy}%</p>
                    <p className="text-[10px] text-muted-foreground">practice accuracy</p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('revision')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed py-2 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  <BookOpenCheck className="size-3.5" /> Open revision tracker
                </button>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  )
}
