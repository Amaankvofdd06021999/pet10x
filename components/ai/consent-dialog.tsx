"use client"

import { ErrorText } from "@/components/ui/error-text"
import { useState } from "react"
import Image from "next/image"
import { Lock, PawPrint, Siren, Stethoscope } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface ConsentDialogProps {
  open: boolean
  onAccept: () => Promise<boolean>
  onDecline: () => void
}

/**
 * The consent gate, shown once before first use.
 *
 * Deliberately blunt about what this is and is not. The server re-checks
 * profiles.ai_consent_at on every message, so this dialog is the explanation,
 * not the enforcement.
 */
export function ConsentDialog({ open, onAccept, onDecline }: ConsentDialogProps) {
  const [isSaving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleAccept = async () => {
    setSaving(true)
    setError(null)
    const ok = await onAccept()
    setSaving(false)
    // A save that failed is not a refusal. Keep the dialog up so the owner can
    // try again rather than bouncing them out of the assistant entirely.
    if (!ok) setError("Couldn't save that just now. Please try again.")
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onDecline()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <Image src="/site/role0.webp" alt="" width={84} height={88} className="mb-2 h-20 w-auto self-start" />
          <DialogTitle className="text-left text-display">Before you ask</DialogTitle>
          <DialogDescription className="text-left text-meta">
            A quick word on what this assistant is.
          </DialogDescription>
        </DialogHeader>

        <ul className="flex flex-col gap-4 text-meta text-foreground">
          <li className="flex gap-3">
            <Stethoscope aria-hidden="true" className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <span>
              <strong className="font-semibold">It is not a veterinarian.</strong> It gives general information and
              helps you decide when to call one. It will not diagnose your pet or tell you what to give them.
            </span>
          </li>
          <li className="flex gap-3">
            <PawPrint aria-hidden="true" className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <span>
              <strong className="font-semibold">It reads your pet&apos;s records.</strong> Their chart, vaccinations,
              medications and care log are sent with your question so answers fit your actual animal.
            </span>
          </li>
          <li className="flex gap-3">
            <Lock aria-hidden="true" className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <span>
              <strong className="font-semibold">Your conversations are private.</strong> Your building manager cannot
              see them.
            </span>
          </li>
          <li className="flex gap-3">
            <Siren aria-hidden="true" className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <span>
              <strong className="font-semibold">In an emergency, call your vet.</strong> Do not wait for an answer
              here.
            </span>
          </li>
        </ul>

        <div className="mt-1 flex flex-col gap-2">
          {error && <ErrorText className="text-center text-caption">{error}</ErrorText>}
          <Button onClick={handleAccept} disabled={isSaving} className="w-full">
            {isSaving ? "One moment…" : "I understand"}
          </Button>
          <Button variant="quiet" onClick={onDecline} disabled={isSaving} className="w-full">
            Not now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
