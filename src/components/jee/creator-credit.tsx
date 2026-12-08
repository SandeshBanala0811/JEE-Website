import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

export function CreatorCredit({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span className={cn(
      'inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-md border border-[#a25949]/45 bg-[#fff3ee] px-2 py-1 text-xs font-semibold leading-tight text-[#522d24]',
      'dark:bg-[#2d1a15] dark:text-[#ffbfae]',
      onDark && 'bg-[#2d1a15] text-[#ffbfae]',
      className,
    )}>
      <Sparkles className="mr-1.5 size-3.5 shrink-0" aria-hidden="true" />
      Made By&nbsp;<strong className="font-extrabold">Sandesh</strong>
    </span>
  )
}
