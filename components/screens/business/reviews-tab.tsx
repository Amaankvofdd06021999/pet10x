"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useBusinessReviews, replyToReview, type ReviewItem } from "@/lib/data/bookings"
import type { MyBusiness } from "@/lib/data/business"
import { awaitingReply } from "@/lib/data/business-bookings"
import { ChoiceChip } from "@/components/ui/choice-chip"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { SectionCard } from "@/components/ui/section-card"
import { Spinner } from "@/components/ui/spinner"
import { EmptyState } from "@/components/ui/empty"
import { StatStrip, StatTile } from "@/components/ui/stat-tile"
import { Stars } from "./business-ui"
import { MessageSquare, CornerDownRight } from "lucide-react"

export function ReviewsTab({ business }: { business: MyBusiness }) {
  const { data: reviews, isLoading, refetch } = useBusinessReviews(business.id)
  const waiting = awaitingReply(reviews)
  const unreplied = waiting.length
  const [filter, setFilter] = useState<"all" | "awaiting">("all")
  const shown = filter === "awaiting" ? waiting : reviews

  if (isLoading) return <Spinner />

  return (
    <div className="space-y-7">
      <StatStrip>
        <StatTile label="Rating" value={business.ratingCount ? business.ratingAvg.toFixed(1) : "—"} hint="average" tone="good" />
        <StatTile label="Reviews" value={business.ratingCount} hint="total" />
        <StatTile
          label="Awaiting reply"
          value={unreplied}
          hint="replying builds trust"
          tone={unreplied ? "warn" : "default"}
          onClick={unreplied ? () => setFilter("awaiting") : undefined}
        />
      </StatStrip>

      {reviews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", `All (${reviews.length})`],
              ["awaiting", `Awaiting reply (${unreplied})`],
            ] as const
          ).map(([id, label]) => (
            <ChoiceChip key={id} selected={filter === id} onClick={() => setFilter(id)}>
              {label}
            </ChoiceChip>
          ))}
        </div>
      )}

      {reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-8 w-8" />}
          title="No reviews yet"
          detail="Customers can review you once a booking is completed."
        />
      ) : shown.length === 0 ? (
        <p className="py-8 text-center text-meta text-muted-foreground">Every review has a reply.</p>
      ) : (
        <div className="space-y-4">
          {shown.map((r) => (
            <ReviewCard key={r.id} review={r} onReplied={refetch} />
          ))}
        </div>
      )}
    </div>
  )
}

function ReviewCard({ review, onReplied }: { review: ReviewItem; onReplied: () => void }) {
  const [replying, setReplying] = useState(false)
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)

  async function send() {
    if (!text.trim()) return toast.error("Write a reply first.")
    setBusy(true)
    const { error } = await replyToReview(review.id, text.trim())
    setBusy(false)
    if (error) return toast.error("Couldn't reply", { description: error })
    toast.success("Reply posted")
    setReplying(false)
    setText("")
    onReplied()
  }

  return (
    <SectionCard>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Stars rating={review.rating} />
            <span className="text-body font-semibold text-foreground">{review.authorName}</span>
          </div>
          {review.comment && <p className="mt-1 text-body text-foreground">{review.comment}</p>}
        </div>
        <span className="flex-shrink-0 text-meta text-muted-foreground">
          {new Date(review.createdAt).toLocaleDateString()}
        </span>
      </div>

      {review.ownerReply ? (
        <div className="mt-4 flex gap-3 border-t border-border pt-4">
          <CornerDownRight className="mt-0.5 h-4 w-4 flex-shrink-0 text-foreground" />
          <div>
            <p className="text-body text-foreground">{review.ownerReply}</p>
            <p className="mt-0.5 text-meta text-muted-foreground">
              Your reply{review.repliedAt ? ` · ${new Date(review.repliedAt).toLocaleDateString()}` : ""}
            </p>
          </div>
        </div>
      ) : replying ? (
        <div className="mt-4 flex flex-col gap-3">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            placeholder="Thank them, or address the issue publicly…"
            aria-describedby={`reply-public-${review.id}`}
          />
          <p id={`reply-public-${review.id}`} className="-mt-1 text-meta text-muted-foreground">
            Replies are public.
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={send} loading={busy}>
              Post reply
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setReplying(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => setReplying(true)}>
          Reply to this review
        </Button>
      )}
    </SectionCard>
  )
}
