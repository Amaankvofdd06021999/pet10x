import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** A setting that is on or off: the words, then the switch. The whole row taps. */
export function ToggleRow({
  label,
  detail,
  checked,
  onChange,
}: {
  label: ReactNode
  detail?: ReactNode
  checked: boolean
  onChange: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="flex min-h-13 w-full items-center justify-between gap-4 py-3 text-left outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="min-w-0">
        <span className="block text-body text-foreground">{label}</span>
        {detail && <span className="block text-meta text-muted-foreground">{detail}</span>}
      </span>
      <span className={cn('relative h-7 w-12 flex-shrink-0 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-input')}>
        <span
          className={cn(
            'absolute left-0 top-0.5 h-6 w-6 rounded-full bg-card transition-transform',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </span>
    </button>
  )
}
