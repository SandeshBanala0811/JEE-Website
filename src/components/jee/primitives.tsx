'use client'

import { EXAM_NAMES, examTypeOf } from '@/lib/mock-scoring'
import { forwardRef } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { SUBJECT_META } from '@/lib/chapters'
import { AlertTriangle, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'

/* ---------- page header ---------- */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: React.ReactNode
  subtitle?: string
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-4 pb-2', className)}>
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-[1.75rem]">{title}</h1>
        {subtitle ? <p className="mt-0.5 font-reading text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

/* ---------- stat card ---------- */
export function StatCard({
  label,
  value,
  suffix,
  sub,
  icon: Icon,
  iconClass,
  trend,
  trendLabel,
  children,
  className,
}: {
  label: string
  value: React.ReactNode
  suffix?: string
  sub?: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
  iconClass?: string
  trend?: number | null
  trendLabel?: string
  children?: React.ReactNode
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.21, 0.87, 0.37, 1] }}
      className={cn(
        'apex-panel group relative overflow-hidden rounded-xl border bg-card p-4 md:p-5',
        className
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground/[0.06] to-transparent" />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium tracking-wide text-muted-foreground">{label}</p>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="tabular font-metric text-2xl font-semibold tracking-tight md:text-[1.7rem]">{value}</span>
            {suffix ? <span className="text-sm font-medium text-muted-foreground">{suffix}</span> : null}
          </div>
          {sub ? <div className="mt-1 text-xs text-muted-foreground">{sub}</div> : null}
        </div>
        {Icon ? (
          <div className={cn('apex-icon rounded-lg border p-2 transition-colors', iconClass)}>
            <Icon className="size-4" />
          </div>
        ) : null}
      </div>
      {trend !== undefined && trend !== null ? (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <span
            className={cn(
              'tabular inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium',
              trend > 0 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : trend < 0 ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-muted text-muted-foreground'
            )}
          >
            {trend > 0 ? '▲' : trend < 0 ? '▼' : '•'} {Math.abs(trend)}
          </span>
          {trendLabel ? <span className="truncate text-muted-foreground">{trendLabel}</span> : null}
        </div>
      ) : null}
      {children}
    </motion.div>
  )
}

/* ---------- subject badge ---------- */
export function SubjectBadge({ subject, size = 'sm' }: { subject: string; size?: 'sm' | 'xs' }) {
  const meta = SUBJECT_META[subject]
  if (!meta) return null
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        meta.bg,
        meta.text,
        meta.border,
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-1.5 py-px text-[10px]'
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.solid)} />
      {meta.label}
    </span>
  )
}

export function ExamTypeBadge({ type }: { type: string }) {
  if (type !== 'MAIN' && type !== 'ADVANCED') {
    return <span className="inline-flex rounded-full border bg-secondary px-2 py-0.5 text-xs font-medium">{EXAM_NAMES[examTypeOf(type) ?? 'CUSTOM']}</span>
  }
  return type === 'ADVANCED' ? (
    <span className="inline-flex items-center rounded-full border border-violet-500/25 bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-600 dark:text-violet-400">
      Advanced
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
      Main
    </span>
  )
}

export function DifficultyBadge({ level }: { level: string }) {
  const map: Record<string, string> = {
    EASY: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    MEDIUM: 'border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400',
    HARD: 'border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400',
  }
  return (
    <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-xs font-medium', map[level] ?? map.MEDIUM)}>
      {level.charAt(0) + level.slice(1).toLowerCase()}
    </span>
  )
}

/* ---------- progress bar ---------- */
export function ProgressBar({
  value,
  className,
  barClass,
  height = 'h-1.5',
}: {
  value: number
  className?: string
  barClass?: string
  height?: string
}) {
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-secondary/80', height, className)}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className={cn('h-full rounded-full bg-primary/70', barClass)}
      />
    </div>
  )
}

/* ---------- empty state ---------- */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-14 text-center', className)}>
      <div className="mb-3 rounded-xl border border-primary/25 bg-primary/[0.035] p-3 text-primary">
        <Icon className="size-6" />
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function EmptyRowAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button onClick={onClick} size="sm" className="gap-1.5">
      <Plus className="size-3.5" /> {label}
    </Button>
  )
}

/* ---------- skeleton ---------- */
export function StatSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-xl border bg-card p-5', className)}>
      <div className="h-3 w-24 apex-skeleton rounded bg-muted" />
      <div className="mt-3 h-7 w-20 apex-skeleton rounded bg-muted" />
      <div className="mt-2 h-3 w-32 apex-skeleton rounded bg-muted/70" />
    </div>
  )
}

export function BlockSkeleton({ className }: { className?: string }) {
  return <div className={cn('apex-skeleton rounded-xl border bg-card', className)} />
}

/* ---------- row actions menu ---------- */
export function RowActions({
  onEdit,
  onDelete,
  extra,
  deleteLabel = 'Delete',
}: {
  onEdit: () => void
  onDelete: () => void
  extra?: React.ReactNode
  deleteLabel?: string
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-7 text-muted-foreground hover:text-foreground" aria-label="Row actions">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {extra}
        <DropdownMenuItem onClick={onEdit} className="gap-2">
          <Pencil className="size-3.5" /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onDelete} className="gap-2 text-destructive focus:text-destructive">
          <Trash2 className="size-3.5" /> {deleteLabel}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* ---------- confirm dialog ---------- */
export const ConfirmDialog = forwardRef<
  HTMLDivElement,
  {
    open: boolean
    onOpenChange: (v: boolean) => void
    title: string
    description: string
    confirmLabel?: string
    onConfirm: () => void
    danger?: boolean
  }
>(function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = 'Confirm', onConfirm, danger = true }, _ref) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <div className="mb-1 flex size-9 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10">
            <AlertTriangle className="size-4 text-destructive" />
          </div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
})

/* ---------- misc ---------- */
export function fmtDate(iso: string | Date) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function fmtDateShort(iso: string | Date) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function fmtTime(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export function SectionCard({
  title,
  subtitle,
  actions,
  children,
  className,
  contentClass,
}: {
  title?: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClass?: string
}) {
  return (
    <div className={cn('apex-panel rounded-xl border bg-card', className)}>
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 md:px-5">
          <div>
            <h2 className="font-display text-sm font-semibold tracking-tight">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cn('p-4 md:p-5', contentClass)}>{children}</div>
    </div>
  )
}
