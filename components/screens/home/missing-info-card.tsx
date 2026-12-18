"use client"

import { useEffect, useState } from "react"
import { ChevronRight, IdCard } from "lucide-react"
import { topGaps, useMyCompleteness } from "@/lib/data"
import { useAuth } from "@/lib/auth-context"

/**
 * The banner on Home asking for what is still outstanding.
 *
 * It used to tell an owner with no building "Your building needs these to
 * register you", file their home address under building requirements, and fold
 * everything past the first two items into one row that opened only the first
 * gap. Now the heading comes from computeGaps (which knows whether there is a
 * building at all) and every gap is its own row opening the exact place that
 * fixes it — the pet's contacts, vaccinations or documents tab, or the profile.
 *
 * It is the top part of Home's building card, not a card of its own, and it
 * shows whenever something is missing — pending and unlinked owners included.
 * It used to show to approved members only, so the people with the most to
 * add never learned what it was. The first three asks show, the rest behind
 * "+N more".
 */

/** Asks shown before "+N more". */
const VISIBLE_GAPS = 3

const DISMISS_KEY = (profileId: string) => `pet10x.missinginfo.dismissed.${profileId}`

export function MissingInfoCard({
  onNavigate,
}: {
  onNavigate?: (screen: string, id?: string, petId?: string, tab?: string) => void
}) {
  const { heading, gaps: allGaps, isLoading } = useMyCompleteness()
  /* "Add your pet" is left to Home's own Add-your-first-pet card, which is
     always on screen when it applies; listing it here too said it twice. */
  const gaps = allGaps.filter((g) => g.key !== "pet")
  const { user } = useAuth()
  const [dismissed, setDismissed] = useState(false)
  const [expanded, setExpanded] = useState(false)

  /* Dismissal persists per profile.
   *
   * Previously it was session-only and reappeared on every load, which is what
   * made it feel like an alert. "Hide for now" means hide it — the manager's
   * chase email is the escalation path, not a banner that ignores being
   * closed. Keyed by profile so two accounts on one device do not inherit each
   * other's choice, and re-armed below when the ask changes. */
  const signature = gaps.map((g) => g.key).sort().join("|")

  useEffect(() => {
    if (!user?.id) return
    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY(user.id)) === signature)
    } catch {
      setDismissed(false)
    }
  }, [user?.id, signature])

  function dismiss() {
    setDismissed(true)
    if (!user?.id) return
    try {
      // Stores WHAT was dismissed, not just that something was. A new
      // requirement from the building produces a different signature and the
      // banner returns — dismissing today cannot silence tomorrow's ask.
      window.localStorage.setItem(DISMISS_KEY(user.id), signature)
    } catch {
      /* private mode — dismissal is then session-only, which is acceptable */
    }
  }

  if (isLoading || gaps.length === 0 || dismissed) return null

  const { shown, more } = expanded ? { shown: gaps, more: 0 } : topGaps(gaps, VISIBLE_GAPS)

  return (
    <div className="p-4">
      <div className="flex items-start gap-3">
        <IdCard className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-foreground" />
        <p className="min-w-0 flex-1 text-body font-semibold text-foreground">{heading}</p>
      </div>

      <div className="ml-8 mt-1 flex flex-col">
        {shown.map((gap) => (
          <button
            key={gap.key}
            onClick={() => onNavigate?.(gap.target.screen, gap.target.id, undefined, gap.target.tab)}
            className="flex min-h-11 items-center gap-2 border-b border-border text-left last:border-b-0"
          >
            <span className="min-w-0 flex-1 text-meta font-semibold text-foreground underline underline-offset-4">
              {gap.label}
            </span>
            <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
          </button>
        ))}
        {more > 0 && (
          <button
            onClick={() => setExpanded(true)}
            className="flex min-h-11 items-center text-left text-meta font-medium text-muted-foreground"
          >
            {`+${more} more`}
          </button>
        )}
      </div>

      <button
        onClick={dismiss}
        className="-mb-2 ml-8 flex min-h-11 items-center text-meta font-medium text-muted-foreground"
      >
        Hide for now
      </button>
    </div>
  )
}
