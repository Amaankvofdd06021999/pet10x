import { useId, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

export type StatTone = 'default' | 'good' | 'warn' | 'bad' | 'info' | 'accent'

// The number stays dark; the tone is a small solid dot beside the label.
// Coloured digits on white are hard to read.
const TONE_DOT: Record<StatTone, string | null> = {
  default: null,
  good: 'bg-success',
  warn: 'bg-warning',
  bad: 'bg-destructive',
  info: 'bg-info',
  accent: 'bg-primary',
}

/**
 * Numbers sit together in one white strip with hairlines between them, rather
 * than in a row of separate boxes. Put every StatTile inside one of these.
 */
export function StatStrip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function StatTile({
  label,
  value,
  hint,
  tone = 'default',
  onClick,
}: {
  label: string
  value: string | number
  // A node, not only a string: a tile whose read failed puts its Retry here.
  hint?: ReactNode
  tone?: StatTone
  onClick?: () => void
}) {
  const Tag = onClick ? 'button' : 'div'
  const dot = TONE_DOT[tone]
  const hintId = useId()
  return (
    <Tag
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={cn(
        'bg-card px-4 py-3.5 text-left',
        onClick &&
          'transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
      )}
    >
      <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
        {dot && <span aria-hidden="true" className={cn('size-2 rounded-full', dot)} />}
        {label}
      </p>
      <p
        aria-describedby={hint ? hintId : undefined}
        className="mt-1 font-headline text-heading font-semibold tabular-nums tracking-tight text-foreground"
      >
        {value}
      </p>
      {hint && (
        <div id={hintId} className="text-caption text-muted-foreground">
          {hint}
        </div>
      )}
    </Tag>
  )
}
