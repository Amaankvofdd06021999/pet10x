"use client"

import { FileText } from "lucide-react"
import type { Citation } from "@/lib/ai/types"

/**
 * Link cards under an answer.
 *
 * These are links out, never excerpts — both publishers are copyrighted and
 * prohibit reproduction, so the owner clicks through to read the source.
 */
export function CitationList({ citations }: { citations: Citation[] }) {
  if (citations.length === 0) return null

  return (
    <div className="mt-4">
      <p className="mb-2 text-caption text-muted-foreground">Veterinary references</p>
      <div className="flex flex-wrap gap-2">
        {citations.map((citation) => (
          <a
            key={citation.url}
            href={citation.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`${citation.title} (${citation.source})`}
            className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-border bg-card px-3.5 text-meta text-foreground transition-colors hover:border-foreground"
          >
            <FileText className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">{citation.title}</span>
            <span className="max-w-28 flex-shrink-0 truncate text-muted-foreground">{citation.source}</span>
          </a>
        ))}
      </div>
    </div>
  )
}
