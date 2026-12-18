"use client"

import { CalendarClock, FileWarning, Pill, Stethoscope, Syringe, X } from "lucide-react"
import type { AiSuggestion, SuggestionKind } from "@/lib/ai/types"

const KIND_ICON: Record<SuggestionKind, typeof Syringe> = {
  vaccination_due: Syringe,
  medication_due: Pill,
  care_adherence: CalendarClock,
  document_missing: FileWarning,
  checkup_due: Stethoscope,
}

/* Colour only where something is late or needs a decision; the rest is ink. */
const SEVERITY_ICON = {
  error: "text-destructive",
  warning: "text-warning-foreground",
  info: "text-foreground",
  success: "text-foreground",
} as const

interface SuggestionCardProps {
  suggestion: AiSuggestion
  onAction: (target: string | null) => void
  onDismiss: (id: string) => void
}

/**
 * A nudge on Home.
 *
 * The title comes from a deterministic rule and the body is that same fact
 * rephrased — the model never decided anything here, only how it reads.
 */
export function SuggestionCard({ suggestion, onAction, onDismiss }: SuggestionCardProps) {
  const Icon = KIND_ICON[suggestion.kind] ?? CalendarClock
  const iconColor = SEVERITY_ICON[suggestion.severity] ?? SEVERITY_ICON.info

  return (
    <div className="flex gap-3 py-3.5">
      <Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${iconColor}`} />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-body font-semibold leading-snug text-foreground">{suggestion.title}</p>
          <button
            onClick={() => onDismiss(suggestion.id)}
            aria-label="Dismiss suggestion"
            className="-mr-2 -mt-2 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {suggestion.body && suggestion.body !== suggestion.title && (
          <p className="mt-0.5 text-meta text-muted-foreground">{suggestion.body}</p>
        )}

        {suggestion.actionLabel && (
          <button
            onClick={() => onAction(suggestion.actionTarget)}
            className="mt-1 flex min-h-8 items-center text-meta font-semibold text-foreground underline underline-offset-4"
          >
            {suggestion.actionLabel}
          </button>
        )}
      </div>
    </div>
  )
}
