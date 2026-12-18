import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/**
 * One option out of several: a filter, a unit, a kind. The chosen one is
 * filled with ink, never with the blue of a primary button, so "this is
 * selected" and "press this" do not look alike.
 */
export function ChoiceChip({ selected, className, ...props }: ComponentProps<'button'> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...props}
      className={cn(
        'inline-flex min-h-10 flex-shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-meta font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 [&_svg]:size-4',
        selected ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground hover:border-foreground',
        className,
      )}
    />
  )
}
