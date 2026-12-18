"use client"

import { useEffect, useState } from "react"
import { Siren, Clock, AlertTriangle, ShieldOff, KeyRound } from "lucide-react"
import type { ClinicMembership } from "@/lib/data/clinic/context"
import { capabilities } from "@/lib/data/clinic/context"
import {
  useEmergencyArrivals, setArrivalStatus, useEmergencyPulls, emergencyPull,
  useOnCall, type EmergencyProjection, type EmergencyArrival,
} from "@/lib/data/clinic/emergency"
import { useClinicCustomers, matchingPatients } from "@/lib/data/clinic/customers"
import { readLookupInput, emergencyAccessNote } from "@/lib/data/clinic/emergency-lookup"
import { BOARD_REFRESH_MS } from "@/lib/data/clinic/refresh"
import { formatDateShort } from "@/lib/data/clinic/time"
import { undoable } from "@/components/undoable"
import { LinkedBadge } from "./linked-badge"
import { UpdatedAgo } from "./updated-ago"
import { SectionCard } from "@/components/ui/section-card"
import { Spinner } from "@/components/ui/spinner"
import { LoadError } from "@/components/ui/load-error"
import { EmptyState } from "@/components/ui/empty"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Modal } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function ClinicEmergencyScreen({ clinic }: { clinic: ClinicMembership }) {
  const arrivals = useEmergencyArrivals(clinic.businessId, { refreshMs: BOARD_REFRESH_MS })
  const pulls = useEmergencyPulls(clinic.businessId)
  const onCall = useOnCall(clinic.businessId)
  const [pullOpen, setPullOpen] = useState(false)
  // What an Undo can still take back: arrivals marked in, and ones closed.
  const [arrivedIds, setArrivedIds] = useState<string[]>([])
  const [doneIds, setDoneIds] = useState<string[]>([])
  const caps = capabilities(clinic.role, clinic.tier, clinic.isOwner)
  const accessNote = emergencyAccessNote(clinic.role, clinic.tier)
  const shown = arrivals.data.filter((a) => !doneIds.includes(a.id))

  function markArrived(a: EmergencyArrival) {
    undoable(`${a.petName ?? "The animal"} marked arrived`, {
      hide: () => setArrivedIds((ids) => [...ids, a.id]),
      restore: () => setArrivedIds((ids) => ids.filter((x) => x !== a.id)),
      commit: async () => {
        const res = await setArrivalStatus(a.id, "arrived")
        if (!res.error) arrivals.refetch()
        return res
      },
    })
  }

  function markDone(a: EmergencyArrival) {
    undoable(`${a.petName ?? "The animal"} taken off the board`, {
      hide: () => setDoneIds((ids) => [...ids, a.id]),
      restore: () => setDoneIds((ids) => ids.filter((x) => x !== a.id)),
      commit: async () => {
        const res = await setArrivalStatus(a.id, "handled")
        if (!res.error) arrivals.refetch()
        return res
      },
    })
  }

  return (
    <div className="flex flex-col gap-8">
      <UpdatedAgo at={arrivals.updatedAt} className="-mb-6 text-right text-caption tabular-nums text-muted-foreground" />

      {accessNote && (
        <p className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-4 text-meta text-foreground">
          <ShieldOff className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
          {accessNote}
        </p>
      )}

      <SectionCard
        title="On their way"
        subtitle="Sent by owners from the Pet10x emergency card"
        actions={
          caps.emergencyPull && (
            <Button size="sm" variant="danger" onClick={() => setPullOpen(true)}>
              Emergency lookup
            </Button>
          )
        }
      >
        {arrivals.isLoading ? (
          <Spinner />
        ) : arrivals.error ? (
          <LoadError message={arrivals.error} onRetry={arrivals.refetch} />
        ) : shown.length === 0 ? (
          <EmptyState
            title="Nothing inbound"
            detail="When an owner taps “tell them I'm coming”, the animal appears here with weight and allergies before it arrives."
            icon={<Siren className="h-5 w-5" aria-hidden="true" />}
          />
        ) : (
          <ul className="divide-y divide-border">
            {shown.map((a) => {
              const status = arrivedIds.includes(a.id) ? "arrived" : a.status
              return (
              <li key={a.id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-body font-semibold text-foreground">
                      {a.petName ?? "Animal"}
                      <Badge variant="danger">{a.triageLevel}</Badge>
                      {a.etaMinutes !== null && <Badge variant="warning">ETA {a.etaMinutes} min</Badge>}
                      <Badge variant="neutral">{status}</Badge>
                    </p>
                    <p className="mt-0.5 text-meta text-foreground">{a.problem}</p>
                    <p className="text-meta text-muted-foreground">
                      {[
                        a.species,
                        a.weightGrams ? `${(a.weightGrams / 1000).toFixed(1)} kg` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {a.allergies && (
                      <p className="mt-1 flex items-center gap-1.5 text-caption font-semibold text-foreground">
                        <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 text-destructive" aria-hidden="true" />
                        Allergies: {a.allergies}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {a.contactPhone && (
                      <Button asChild variant="secondary" size="sm">
                        <a href={`tel:${a.contactPhone.replace(/[^\d+]/g, "")}`}>
                          Call owner
                        </a>
                      </Button>
                    )}
                    {status === "incoming" && (
                      <Button size="sm" onClick={() => markArrived(a)}>
                        Arrived
                      </Button>
                    )}
                    <Button size="sm" variant="quiet" onClick={() => markDone(a)}>
                      Done
                    </Button>
                  </div>
                </div>
              </li>
              )
            })}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="On call" subtitle="Who covers after hours">
        {onCall.data.length === 0 ? (
          <EmptyState title="No on-call cover set" icon={<Clock className="h-5 w-5" aria-hidden="true" />} />
        ) : (
          <ul className="divide-y divide-border">
            {onCall.data.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-4">
                <div>
                  <p className="text-meta font-semibold text-foreground">{s.staffName}</p>
                  <p className="text-meta text-muted-foreground">
                    {formatDateShort(s.startsAt)} → {formatDateShort(s.endsAt)}
                  </p>
                </div>
                {s.phone && <Badge variant="neutral">{s.phone}</Badge>}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="Emergency access log" subtitle="Every break-glass lookup, reviewable">
        {pulls.data.length === 0 ? (
          <EmptyState title="No emergency lookups" detail="Break-glass access is rare by design and always recorded." />
        ) : (
          <ul className="divide-y divide-border">
            {pulls.data.map((p) => (
              <li key={p.id} className="py-4">
                <p className="text-meta font-medium text-foreground">{p.reason}</p>
                <p className="text-meta text-muted-foreground">
                  {formatDateShort(p.pulledAt)} ·{" "}
                  {p.reviewedAt ? `reviewed: ${p.reviewOutcome}` : "awaiting review"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <EmergencyPullModal
        open={pullOpen}
        onClose={() => setPullOpen(false)}
        businessId={clinic.businessId}
        onDone={() => {
          pulls.refetch()
        }}
      />
    </div>
  )
}

/**
 * Finding the animal, then opening its record. The record itself is opened
 * exactly as before (clinic_emergency_pull: role and verification checked,
 * reason required, owner notified, every pull logged); only how the pet is
 * found has changed. The search covers this practice's own patients that are
 * linked to Pet10x, by microchip, owner's phone or name. A Pet10x pet ID read
 * from a tag still opens directly.
 */
function EmergencyPullModal({
  open, onClose, businessId, onDone,
}: {
  open: boolean
  onClose: () => void
  businessId: string
  onDone: () => void
}) {
  const [query, setQuery] = useState("")
  const [term, setTerm] = useState("")
  const [picked, setPicked] = useState<{ petId: string; label: string } | null>(null)
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<EmergencyProjection | null>(null)

  const input = readLookupInput(query)
  const searchFor = input.kind === "search" ? input.term : ""
  // Wait for a pause in typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(searchFor), 250)
    return () => clearTimeout(timer)
  }, [searchFor])

  const customers = useClinicCustomers(term ? businessId : null, term)
  const matches = term ? matchingPatients(customers.data, term).slice(0, 8) : []
  const petId = input.kind === "pet-id" ? input.petId : picked?.petId ?? null

  function close() {
    setResult(null)
    setError(null)
    setQuery("")
    setTerm("")
    setPicked(null)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Emergency lookup"
      description="For an animal in front of you whose owner cannot be reached. The owner is told immediately and every lookup is reviewed."
      footer={
        !result && (
          <>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button
              variant="danger"
              loading={busy}
              disabled={!petId}
              onClick={async () => {
                if (!petId) return
                setBusy(true)
                setError(null)
                const res = await emergencyPull(businessId, petId, reason)
                setBusy(false)
                if (res.error) setError(res.error)
                else {
                  setResult(res.data ?? null)
                  onDone()
                }
              }}
            >
              Open emergency record
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div className="flex flex-col gap-2">
          <p className="rounded-lg border border-border bg-card p-4 text-meta text-foreground">
            The owner has been notified and this lookup is logged.
          </p>
          <dl className="grid gap-2 sm:grid-cols-2">
            {[
              ["Name", result.name],
              ["Species", result.species],
              ["Breed", result.breed],
              ["Weight", result.weight_grams ? `${(result.weight_grams / 1000).toFixed(1)} kg` : null],
              ["Allergies", result.allergies],
              ["Conditions", result.conditions],
              ["Medications", result.medications_notes],
              ["Owner", result.owner_name],
              ["Owner phone", result.owner_phone],
            ].map(([k, v]) => (
              <div key={String(k)}>
                <dt className="text-caption font-semibold text-muted-foreground">{k}</dt>
                <dd className="text-meta text-foreground">{v ? String(v) : "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Field
            label="Microchip, owner's phone or pet name"
            hint="Searches your patients who are linked to Pet10x. A Pet10x pet ID read from a tag works too."
            required
          >
            {(p) => (
              <Input
                {...p}
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPicked(null)
                }}
                placeholder="985112003344556"
                autoComplete="off"
              />
            )}
          </Field>

          {input.kind === "pet-id" && (
            <p className="rounded-lg border border-border bg-card p-3 text-meta text-foreground">
              Pet10x pet ID entered. Add a reason to open the record.
            </p>
          )}

          {input.kind === "desk-code" && (
            <p className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3 text-meta text-foreground">
              <KeyRound className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
              That looks like a desk code. A desk code is the owner sharing the record themselves, so it needs
              no emergency access: redeem it under Customers, then Desk code.
            </p>
          )}

          {term !== "" &&
            (customers.isLoading ? (
              <Spinner />
            ) : customers.error ? (
              <p className="text-meta text-muted-foreground">{customers.error}</p>
            ) : matches.length === 0 ? (
              <p className="text-meta text-muted-foreground">
                None of your patients match. If the animal has a Pet10x tag, enter the pet ID from it.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border" aria-label="Matching patients">
                {matches.map((m) => {
                  const on = picked?.petId !== undefined && picked.petId === m.petId
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        disabled={!m.petId}
                        aria-pressed={on}
                        onClick={() => m.petId && setPicked({ petId: m.petId, label: m.name })}
                        className={`flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed ${on ? "bg-muted" : "hover:bg-muted"}`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-meta font-semibold text-foreground">{m.name}</span>
                          <span className="block truncate text-caption text-muted-foreground">
                            {m.petId
                              ? [m.customerName, m.customerPhone, m.microchip ? `chip ${m.microchip}` : null]
                                  .filter(Boolean)
                                  .join(" · ")
                              : "Not on Pet10x, so there is no record to open. Its chart is under Customers."}
                          </span>
                        </span>
                        <LinkedBadge linked={Boolean(m.petId)} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            ))}

          {picked && (
            <p className="text-meta text-foreground">
              Opening <span className="font-semibold">{picked.label}</span>&apos;s emergency record.
            </p>
          )}

          <Field label="Reason" required error={error} hint="Retained with your name against this lookup.">
            {(p) => (
              <Input
                {...p}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Collapsed on arrival, owner unreachable"
              />
            )}
          </Field>
        </div>
      )}
    </Modal>
  )
}
