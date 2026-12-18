"use client"

import { ErrorText } from "@/components/ui/error-text"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import { MapPin, Phone, Send, Check } from "lucide-react"
import type { EmergencyCard as EmergencyCardData } from "@/lib/ai/types"
import { notifyArrival } from "@/lib/data/owner-vets"

/**
 * Rendered instead of an answer when triage says emergency.
 *
 * Nothing here is model-written. The owner's own vet number comes first,
 * because at 2am the thing that helps is a number to press, not prose.
 */
export function EmergencyCard({ card }: { card: EmergencyCardData }) {
  const subject = card.petName ? card.petName : "Your pet"
  const [told, setTold] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  // The clinic whose "Tell them I'm coming" failed: shown inline, with its
  // number, while the button stays for another try.
  const [failed, setFailed] = useState<string | null>(null)

  return (
    <div>
      <h3 className="font-headline text-display font-semibold text-destructive">Call a vet now</h3>
      <p className="mt-1 text-body text-foreground">
        {subject} may need urgent care — {card.reasons.join("; ").toLowerCase()}. Don&apos;t wait for advice here.
      </p>

      {card.vetPhone && (
        <a
          href={`tel:${card.vetPhone.replace(/[^\d+]/g, "")}`}
          className="mt-4 flex items-center gap-3 rounded-full bg-destructive px-6 py-3 text-destructive-foreground"
        >
          <Phone className="h-5 w-5 flex-shrink-0" fill="currentColor" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-caption font-medium">
              {subject}&apos;s vet{card.vetClinic ? ` · ${card.vetClinic}` : ""}
            </span>
            <span className="block truncate text-title font-semibold">{card.vetPhone}</span>
          </span>
        </a>
      )}

      {card.clinics.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-body font-semibold text-foreground">
            Emergency clinics nearby
          </p>
          <div className="flex flex-col gap-3">
            {card.clinics.map((clinic) => {
              const where = [clinic.address, clinic.city].filter(Boolean).join(", ")
              return (
                <div key={clinic.id} className="rounded-lg card-raised p-4">
                  <div className="flex items-start gap-2">
                                        <div className="min-w-0 flex-1">
                      <p className="text-body font-semibold text-foreground">{clinic.name}</p>
                      <p className="text-meta text-muted-foreground">
                        {where || "Address not listed"}
                        {clinic.distanceKm != null ? ` · ${clinic.distanceKm.toFixed(1)} km` : ""}
                      </p>
                    </div>
                  </div>
                  {/* These rows used to be inert text on the one screen where
                      seconds matter. Now every one of them does something. */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {clinic.phone && (
                      <a
                        href={`tel:${clinic.phone.replace(/[^\d+]/g, "")}`}
                        className="inline-flex min-h-10 items-center gap-2 rounded-full bg-destructive px-4 text-meta font-semibold text-destructive-foreground"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" /> Call
                      </a>
                    )}
                    {where && (
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(`${clinic.name} ${where}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-input px-4 text-meta font-semibold text-foreground"
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> Directions
                      </a>
                    )}
                    {clinic.canNotify && card.petId && (
                      told === clinic.id ? (
                        <span className="inline-flex min-h-10 items-center gap-2 text-meta font-semibold text-foreground [&>svg]:text-success">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" /> They know you are coming
                        </span>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          type="button"
                          disabled={busy === clinic.id}
                          onClick={async () => {
                            if (!card.petId) return
                            setBusy(clinic.id)
                            setFailed(null)
                            const res = await notifyArrival(
                              clinic.id,
                              card.petId,
                              card.reasons.join("; ") || "Emergency",
                              20,
                            )
                            setBusy(null)
                            if (res.error) setFailed(clinic.id)
                            else setTold(clinic.id)
                          }}
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          {busy === clinic.id ? "Telling them…" : "Tell them I'm coming"}
                        </Button>
                      )
                    )}
                  </div>
                  {failed === clinic.id && (
                    <ErrorText className="mt-2 text-caption font-medium">
                      Couldn&apos;t reach them through Pet10x —{" "}
                      {clinic.phone ? (
                        <>
                          call{" "}
                          <a href={`tel:${clinic.phone.replace(/[^\d+]/g, "")}`} className="font-semibold underline">
                            {clinic.phone}
                          </a>{" "}
                          instead.
                        </>
                      ) : (
                        "try again, or head straight there."
                      )}
                    </ErrorText>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="mt-6">
        <p className="mb-2 text-body font-semibold text-foreground">
          If something was swallowed
        </p>
        <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
          {card.poisonControl.map((line) => (
            <a
              key={line.phone}
              href={`tel:${line.phone.replace(/[^\d+]/g, "")}`}
              className="flex items-center gap-3 py-3"
            >
              <Phone className="h-4 w-4 flex-shrink-0 text-destructive" />
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-foreground">{line.name}</span>
                <span className="block text-meta text-muted-foreground">
                  {line.phone} · {line.note}
                </span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
