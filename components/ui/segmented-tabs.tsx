'use client'

import { useEffect, useRef, type KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'

/**
 * Tabs that behave like tabs: roles, aria-selected and arrow keys. The active
 * tab is dark text over a dark underline. The row scrolls sideways rather
 * than wrapping onto a second line.
 */
export function SegmentedTabs<T extends string>({
  tabs,
  active,
  onChange,
  label,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>
  active: T
  onChange: (id: T) => void
  label: string
}) {
  // A link can open a page on a tab that starts off the edge of a phone.
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = row.current
    const tab = el?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!el || !tab) return
    const left = tab.offsetLeft - el.offsetLeft
    if (left < el.scrollLeft) el.scrollLeft = left - 16
    else if (left + tab.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollLeft = left + tab.offsetWidth - el.clientWidth + 16
  }, [active])

  const onKeyDown = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === active)
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      onChange(tabs[(i + 1) % tabs.length].id)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      onChange(tabs[(i - 1 + tabs.length) % tabs.length].id)
    }
  }
  return (
    <div
      ref={row}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="no-scrollbar flex gap-5 overflow-x-auto border-b border-border"
    >
      {tabs.map((t) => {
        const on = t.id === active
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              'min-h-11 shrink-0 whitespace-nowrap border-b-2 text-body transition-colors outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
              on
                ? 'border-foreground font-semibold text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
            {typeof t.count === 'number' && (
              <span className="ml-1 text-muted-foreground tabular-nums">({t.count})</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
