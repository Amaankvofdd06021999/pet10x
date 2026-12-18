"use client"

import { useState } from "react"
import { toast } from "sonner"
import { MailQuestion, Check } from "lucide-react"
import type { ResidentLinkRow } from "@/lib/data"
import { Button } from "@/components/ui/button"

/**
 * Ask a resident, through their building link, for what is still missing.
 * In the app and by email; see /api/manager/request-info. Shared by the button
 * below and the "Approve with missing documents?" dialog on Approvals.
 */
export async function sendInfoRequest(
  linkId: string,
  missing: string[],
): Promise<{ error: string | null; emailed?: boolean }> {
  try {
    const res = await fetch("/api/manager/request-info", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ linkId, missing }),
    })
    const json = (await res.json()) as { ok?: boolean; emailed?: boolean; error?: string }
    if (!res.ok || !json.ok) return { error: json.error ?? "Please try again." }
    return { error: null, emailed: json.emailed }
  } catch {
    return { error: "Check your connection and try again." }
  }
}

/**
 * "Ask for details" — the manager's half of the completeness loop.
 *
 * The manager does not choose what to ask for. The list is derived from the
 * building's own rules by the same function the resident's card reads, so a
 * manager cannot demand something their building does not require and the two
 * views cannot disagree about what is outstanding.
 *
 * Shows when it was last sent, because the failure mode here is social: a
 * resident chased three times in a day stops reading the messages.
 */
export function RequestInfoButton({
  resident,
  missing,
  onDone,
  label = "Ask for details",
}: {
  resident: ResidentLinkRow
  missing: string[]
  onDone?: () => void
  /** The button's words before anyone has been asked. */
  label?: string
}) {
  const [sending, setSending] = useState(false)
  const [sentAt, setSentAt] = useState<string | null>(resident.infoRequestedAt)

  const askedRecently = sentAt && Date.now() - new Date(sentAt).getTime() < 24 * 60 * 60 * 1000

  async function send() {
    setSending(true)
    const { error, emailed } = await sendInfoRequest(resident.linkId, missing)
    setSending(false)
    if (error) {
      toast.error("Couldn't send", { description: error })
      return
    }
    setSentAt(new Date().toISOString())
    toast.success(`Asked ${resident.residentName}`, {
      description: emailed ? "Sent in the app and by email." : "Sent in the app.",
    })
    onDone?.()
  }

  if (missing.length === 0) {
    return (
      <span className="flex items-center gap-1 text-caption font-semibold text-foreground">
        <Check className="h-3.5 w-3.5 text-success" strokeWidth={3} /> Complete
      </span>
    )
  }

  return (
    <Button
      size="sm"
      variant={askedRecently ? "quiet" : "secondary"}
      onClick={send}
      loading={sending}
    >
      {!sending && <MailQuestion className="h-3.5 w-3.5" />}
      {askedRecently ? "Ask again" : label}
    </Button>
  )
}
