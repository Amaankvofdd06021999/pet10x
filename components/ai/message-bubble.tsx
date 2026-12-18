"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { Loader2 } from "lucide-react"
import { petFileSignedUrls } from "@/lib/supabase/storage"
import { AnswerText } from "./answer-text"
import { CitationList } from "./citation-list"
import { EmergencyCard } from "./emergency-card"
import type { ChatTurn } from "@/lib/ai/client"

const DISCLAIMER = "Pet10x gives general information, not veterinary advice. For anything urgent, call your vet."

export function MessageBubble({ turn }: { turn: ChatTurn }) {
  if (turn.role === "user") return <UserBubble turn={turn} />
  return <AssistantBubble turn={turn} />
}

function UserBubble({ turn }: { turn: ChatTurn }) {
  const urls = useSignedUrls(turn.imagePaths)

  return (
    <div className="flex justify-end">
      <div className="max-w-[85%]">
        {urls.length > 0 && (
          <div className="mb-1.5 flex flex-wrap justify-end gap-1.5">
            {urls.map((url) => (
              <div key={url} className="relative h-28 w-28 overflow-hidden rounded-xl bg-muted">
                <Image src={url} alt="Attached photo" fill sizes="112px" className="object-cover" unoptimized />
              </div>
            ))}
          </div>
        )}
        {turn.content && (
          <div className="rounded-2xl rounded-br-md bg-muted px-4 py-3">
            <p className="whitespace-pre-wrap text-body text-foreground">{turn.content}</p>
          </div>
        )}
      </div>
    </div>
  )
}

function AssistantBubble({ turn }: { turn: ChatTurn }) {
  // An emergency renders on its own, with no prose to soften it.
  if (turn.emergency) return <EmergencyCard card={turn.emergency} />

  /* The answer is the page, not a bubble on it: plain text, sources under it. */
  return (
    <div className="min-w-0">
      {turn.error ? (
        <p className="text-body text-foreground">{turn.error}</p>
      ) : turn.content ? (
        // Compound writes markdown regardless of what the prompt asks, so
        // the answer is parsed rather than printed raw.
        <AnswerText text={turn.content} />
      ) : (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {/* Compound fetches live sources mid-answer, so name the wait. */}
          <span className="text-body">{turn.status ?? "Thinking…"}</span>
        </div>
      )}

      <CitationList citations={turn.citations} />

      {turn.content && !turn.streaming && !turn.error && (
        <p className="mt-3 text-meta text-muted-foreground">{DISCLAIMER}</p>
      )}
    </div>
  )
}

/** pet-media is private, so attachments render through short-lived signed URLs. */
function useSignedUrls(paths: string[]): string[] {
  const [urls, setUrls] = useState<string[]>([])

  useEffect(() => {
    if (paths.length === 0) {
      setUrls([])
      return
    }
    let cancelled = false
    void petFileSignedUrls(paths).then((map) => {
      if (!cancelled) setUrls(paths.map((p) => map[p]).filter(Boolean))
    })
    return () => {
      cancelled = true
    }
  }, [paths])

  return urls
}
