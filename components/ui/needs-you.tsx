"use client"

import { ChevronRight } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { visibleNeedsYou, NEEDS_YOU_MAX, type NeedsYouItem } from "@/lib/needs-you"
import { WORK_STATE_LABEL, WORK_STATE_VARIANT } from "@/lib/work-state"
import { cn } from "@/lib/utils"

/**
 * The block every workspace leads with: the few things waiting on this person,
 * each with the action that clears it. At most five rows; the rest sit behind
 * "See all". When nothing is waiting it says so in one calm line.
 */
export function NeedsYou({
  title = "Needs you",
  items,
  max = NEEDS_YOU_MAX,
  onSeeAll,
  emptyText = "Nothing is waiting on you.",
  loading = false,
  className,
}: {
  title?: string
  items: NeedsYouItem[]
  max?: number
  onSeeAll?: () => void
  emptyText?: string
  loading?: boolean
  className?: string
}) {
  const { shown, hidden } = visibleNeedsYou(items, max)

  return (
    <section className={className} aria-label={title}>
      <header className="mb-3 flex items-end justify-between gap-3">
        <h2 className="text-title text-foreground">
          {title}
          {!loading && items.length > 0 && (
            <span className="ml-2 align-middle text-meta font-medium tabular-nums text-muted-foreground">
              {items.length}
            </span>
          )}
        </h2>
        {onSeeAll && hidden > 0 && (
          <Button variant="link" size="sm" onClick={onSeeAll}>
            See all {items.length}
          </Button>
        )}
      </header>

      {loading ? (
        <div className="space-y-2 rounded-lg border border-border bg-card p-4" aria-busy="true">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-5 w-1/2" />
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-lg border border-border bg-card px-4 py-3.5 text-meta text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {shown.map((item) => (
            <NeedsYouRow key={item.id} item={item} />
          ))}
          {onSeeAll && hidden > 0 && (
            <li>
              <button
                type="button"
                onClick={onSeeAll}
                className="flex min-h-11 w-full items-center justify-between px-4 text-left text-meta font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {hidden} more waiting
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  )
}

function NeedsYouRow({ item }: { item: NeedsYouItem }) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-medium text-foreground">{item.label}</span>
        {item.detail && <span className="block truncate text-meta text-muted-foreground">{item.detail}</span>}
      </span>
      {item.state && (
        <Badge variant={WORK_STATE_VARIANT[item.state]} className="hidden sm:inline-flex">
          {WORK_STATE_LABEL[item.state]}
        </Badge>
      )}
    </>
  )

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      {item.onOpen ? (
        <button
          type="button"
          onClick={item.onOpen}
          className={cn(
            "-my-1 flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          {body}
          {!item.action && <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>
      )}
      {item.action && (
        <Button variant="secondary" size="sm" onClick={item.action.onClick} className="shrink-0">
          {item.action.label}
        </Button>
      )}
    </li>
  )
}
