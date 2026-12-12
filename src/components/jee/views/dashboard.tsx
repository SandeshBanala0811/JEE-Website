'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useMockTests, useProfile, useRevision, useGoals, usePractice, useMistakes } from '@/hooks/use-data'
import { computeOverallStats, computeRevisionStats, computeGoalStats, computePracticeStats, computeMistakeStats, nextExam, daysUntil } from '@/lib/analytics'
import { StatCard, SectionCard, ProgressBar, EmptyState, StatSkeleton, fmtDate, ExamTypeBadge } from '@/components/jee/primitives'
import { examChoices, mockMaximum, mockTotal } from '@/lib/mock-scoring'
import { ScoreAreaChart, Sparkline, subjectColor } from '@/components/jee/charts'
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
  PencilLine,
  ArrowRight,
  Rocket,
  BookMarked,
} from 'lucide-react'

export function DashboardView({ onNavigate }: { onNavigate: (v: ViewId) => void }) {
  const { data: session } = useSession()
  const { data: tests = [], isLoading: tl, isLoadingError: mockLoadFailed, refetch: retryMocks } = useMockTests()
  const { data: profile, isLoading: pl } = useProfile()
  const { data: revData, isLoading: rl } = useRevision()
  const { data: goals = [], isLoading: gl } = useGoals()
  const { data: practice = [], isLoading: practiceLoading } = usePractice()
  const { data: mistakes = [], isLoading: mistakesLoading } = useMistakes()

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
  const firstName = (profile?.name ?? session?.user?.name ?? 'Student').split(' ')[0]

  const activeGoals = goalStats.active.slice(0, 4)
  const weakest = prStats.chapters
    .filter((chapter) => chapter.attempted > 0 && chapter.accuracy < 100)
    .sort((a, b) => a.accuracy - b.accuracy || b.attempted - a.attempted)[0]
  const openMistakes = computeMistakeStats(mistakes.filter((mistake) => mistake.status === 'OPEN')).byChapter[0]
  const dueRevision = (revData?.chapters ?? [])
    .filter((chapter) => chapter.targetDate && (daysUntil(chapter.targetDate) ?? 1) <= 0)
    .sort((a, b) => (a.targetDate ?? '').localeCompare(b.targetDate ?? ''))[0]
  const nextAction = dueRevision?.targetDate
    ? { view: 'revision', icon: RefreshCcw, title: `Revise ${dueRevision.chapter}`, reason: `Revision target ${fmtDate(dueRevision.targetDate)}.` }
    : openMistakes
      ? { view: 'mistakes', icon: BookOpenCheck, title: `Review ${openMistakes.chapter} mistakes`, reason: `${openMistakes.count} unresolved ${openMistakes.count === 1 ? 'mistake' : 'mistakes'} in this chapter.` }
      : weakest
        ? { view: 'practice', icon: PencilLine, title: `Practise ${weakest.chapter}`, reason: `${weakest.accuracy}% accuracy across ${weakest.attempted} attempted questions.` }
        : { view: 'practice', icon: PencilLine, title: 'Log a practice session', reason: 'Practice logs show which chapters need another pass.' }
  const NextActionIcon = nextAction.icon
  const recentTests = [...tests].slice(0, 5)
  const activityByDay = useMemo(() => {
    const counts = new Map<string, number>()
    const dates = [
      ...practice.map((entry) => entry.date),
      ...tests.map((test) => test.date),
      ...(revData?.logs ?? []).filter((log) => log.kind !== 'TARGET').map((log) => log.date),
    ]
    for (const date of dates) {
      const key = date.slice(0, 10)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return counts
  }, [practice, tests, revData])
  const today = new Date()
  const activity = Array.from({ length: 98 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - 97 + index)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    return { key, count: activityByDay.get(key) ?? 0 }
  })
  const latestScores = stats.points.slice(-7).map(({ total }) => ({ v: total }))

  return (
    <div className="apex-dashboard space-y-6 lg:space-y-8">
      {/* Greeting strip */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="apex-key-heading font-display text-3xl font-bold tracking-tight md:text-[40px] md:leading-tight">
            {greeting}, {firstName}
          </p>
          <p className="mt-2 font-reading text-base text-muted-foreground">
            {tl
              ? 'Loading your preparation snapshot…'
              : mockLoadFailed
                ? 'Could not load your mock results.'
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

      <div className="apex-dashboard-overview grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
        <div className="grid min-w-0 gap-3">
          <SectionCard title="Next up" className="apex-overview-section apex-dashboard-glow">
            {rl || practiceLoading || mistakesLoading ? (
              <p role="status" className="p-3 text-sm text-muted-foreground">Finding your next study action…</p>
            ) : (
              <Link
                href={`/${nextAction.view}`}
                className="flex min-w-0 items-center gap-4 rounded-xl border border-primary/30 bg-card p-3 hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <NextActionIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold">{nextAction.title}</span>
                  <span className="block text-xs text-muted-foreground">{nextAction.reason}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
              </Link>
            )}
          </SectionCard>
          <div className="grid grid-cols-2 gap-3">
            {tl ? <StatSkeleton /> : (
              <StatCard label="Latest mock" value={tests.length ? stats.latestTotal : '—'} icon={Activity}
                suffix={stats.latest ? `/ ${mockMaximum(stats.latest)}` : undefined}
                sub={tests.length ? 'Recent mock scores' : 'Log a mock to see your score'}>
                {latestScores.length > 1 && <div className="mt-2"><Sparkline data={latestScores} height={35} /></div>}
              </StatCard>
            )}
            {mistakesLoading ? <StatSkeleton /> : (
              <StatCard label="Mistakes saved" value={mistakes.length} icon={BookMarked}
                sub={`${mistakes.filter((mistake) => mistake.status === 'OPEN').length} to review`} />
            )}
          </div>
          {tests.length > 0 && (
            <SectionCard title="Subject-wise average" subtitle="Average percentage of available marks" className="apex-overview-section">
              <div className="grid grid-cols-3 gap-2 text-center">
                {stats.subjects.map((subject) => {
                  const fill = Math.min(100, Math.max(0, subject.averagePercent))
                  const color = subjectColor(subject.subject)
                  return (
                    <div key={subject.subject} className="grid min-w-0 justify-items-center gap-2">
                      <div role="img" aria-label={`${subject.label}, ${subject.averagePercent}% average`}
                        className="grid aspect-square w-full max-w-16 place-items-center rounded-full p-[5px]"
                        style={{ backgroundImage: `conic-gradient(${color} ${fill}%, var(--muted) 0)` }}>
                        <span aria-hidden="true" className="grid size-full place-items-center rounded-full bg-card tabular text-sm font-semibold">{subject.averagePercent}%</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{subject.subject === 'math' ? 'Maths' : subject.label}</span>
                      <span className="text-xs tabular">Best {subject.best}/{subject.bestMaximum}</span>
                    </div>
                  )
                })}
              </div>
            </SectionCard>
          )}
        </div>
        <div className="grid min-w-0 gap-3">
          <SectionCard title="Syllabus revised" className="apex-overview-section" subtitle={rl ? undefined : `${revStats.completed} of ${revStats.total} chapters`}>
            {rl ? <div className="apex-skeleton h-24 rounded-xl" /> : (
              <div className="grid grid-cols-3 gap-2 text-center">
                {SUBJECTS.map((subject) => {
                  const meta = SUBJECT_META[subject]
                  const percent = revStats.bySubject.find((entry) => entry.subject === subject)?.percent ?? 0
                  return (
                    <div key={subject} className="grid min-w-0 justify-items-center gap-2">
                      <div
                        role="img"
                        aria-label={`${meta.label}, ${percent}% revised`}
                        className="apex-progress-ring grid aspect-square w-full max-w-16 place-items-center rounded-full p-[5px]"
                        style={{ backgroundImage: `conic-gradient(${meta.color} ${percent}%, var(--muted) 0)` }}
                      >
                        <span className="grid size-full place-items-center rounded-full bg-card tabular text-base font-semibold" aria-hidden="true">{percent}%</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{subject === 'MATHEMATICS' ? 'Maths' : meta.label}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </SectionCard>
          <SectionCard title="Study activity" subtitle="Last 14 weeks" className="apex-overview-section" contentClass="px-4 py-3 md:px-5 md:py-3">
            {tl || rl || practiceLoading ? <div className="apex-skeleton h-24 rounded-xl" /> : (
              <>
                <div role="img" aria-label={`Logged study activity over 14 weeks, ${activity.reduce((sum, day) => sum + day.count, 0)} activities`}
                  className="grid max-w-[263px] grid-flow-col grid-rows-7 grid-cols-[repeat(14,minmax(0,1fr))] gap-[3px]">
                  {activity.map(({ key, count }) => (
                    <span key={key} title={`${key}: ${count} ${count === 1 ? 'activity' : 'activities'}`}
                      className="aspect-square rounded-sm"
                      style={{ background: count ? `color-mix(in srgb, var(--apex-secondary-accent) ${Math.min(28 + count * 16, 100)}%, var(--muted))` : 'var(--muted)' }}
                      aria-hidden="true" />
                  ))}
                </div>
                <p className="mt-2 max-w-[263px] text-right text-xs text-muted-foreground">Less to more activity</p>
              </>
            )}
          </SectionCard>
        </div>
      </div>

      {/* Stat cards */}
      {tl ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <StatSkeleton key={i} />
          ))}
        </div>
      ) : mockLoadFailed ? (
        <EmptyState
          icon={ClipboardList}
          title="Could not load mock results"
          description="Try loading your mock results again."
          action={<Button variant="outline" onClick={() => void retryMocks()}>Try again</Button>}
        />
      ) : tests.length === 0 ? (
        <EmptyState
          icon={Rocket}
          title="No mock tests yet"
          description="Log your first mock test and this dashboard will fill up with live analytics — score trends, accuracy, subject strengths and more."
          action={
            <Button onClick={() => onNavigate('mock-tests')} className="gap-1.5">
              <Plus className="size-4" /> Log your first mock test
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Personal best"
            value={stats.bestTotal}
            suffix={`/ ${stats.best ? mockMaximum(stats.best) : 300}`}
            icon={Trophy}
            sub={stats.best ? `${stats.best.name} · ${fmtDate(stats.best.date)}` : undefined}
          />
          <StatCard
            label="Average score"
            value={stats.avgTotal}
            icon={Gauge}
            sub={`Average ${stats.avgPercent}% across ${stats.count} tests`}
          />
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

      {/* Progression + subject mix */}
      {tests.length > 0 && (
        <div>
          <SectionCard
            title="Score progression"
            subtitle="Total marks per mock"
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
                {examChoices.map(([type, label]) => <option key={type} value={type}>{label}</option>)}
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
        </div>
      )}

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
          {tl || mockLoadFailed ? (
            <p className="p-5 text-sm text-muted-foreground">{tl ? 'Loading mock tests…' : 'Could not load mock tests.'}</p>
          ) : tests.length === 0 ? (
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
                    const total = mockTotal(t)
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
                          <span className="text-xs font-normal text-muted-foreground">/{mockMaximum(t)}</span>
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
            {rl || practiceLoading ? (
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
