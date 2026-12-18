import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * A titled section: the heading sits on the page ground and the white card
 * holds only the content. An empty state inside drops its own border, so a
 * box never sits in a box.
 */
export function SectionCard({
  title,
  subtitle,
  actions,
  children,
  className = '',
}: {
  title?: ReactNode
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={className}>
      {(title || actions) && (
        <header className="mb-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            {title && <h2 className="text-title text-foreground">{title}</h2>}
            {subtitle && <p className="text-meta text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div
        className={cn(
          'rounded-lg border border-border bg-card p-4 sm:px-5',
          // A list of rows brings its own space above and below.
          '[&>.divide-y:first-child]:-mt-4 [&>.divide-y:last-child]:-mb-4',
          '[&_[data-slot=empty-state]]:border-0 [&_[data-slot=empty-state]]:bg-transparent [&_[data-slot=empty-state]]:py-6',
        )}
      >
        {children}
      </div>
    </section>
  )
}
