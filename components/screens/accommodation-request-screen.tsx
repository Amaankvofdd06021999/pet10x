"use client"

import { Button } from "@/components/ui/button"
/**
 * Pet10x — the resident asks their building to accommodate an assistance animal.
 *
 * Until this screen existed there was no intake form anywhere in the product,
 * so the manager's accommodation queue could only ever be filled by hand in
 * SQL, and `accommodation_documents` held zero rows because nothing had ever
 * written one.
 *
 * WHAT THIS SCREEN DELIBERATELY DOES NOT HAVE:
 *
 *   * No dropdown of conditions, no diagnosis field, no impairment picker.
 *     `animal_desc` is free text in the resident's own words, and the label
 *     says plainly who will read it. A structured clinical column invites a
 *     report, and a report is how `emergency_directory` ended up returning
 *     `p.conditions` while its own header said medical history was withheld.
 *   * It NEVER renders `legal_note`. RLS admits that column to the resident —
 *     `accom_select` matches on `resident_id = auth.uid()` and reads the whole
 *     row — and the seeded notes read like manager-only counsel ("Seek legal
 *     advice before denying"). Putting that in front of the applicant is not
 *     the product. This is a UI decision about a column the policy exposes,
 *     stated here so nobody later "fixes" the omission.
 */

import { useEffect, useMemo, useRef, useState } from "react"
import { isDirty } from "@/lib/unsaved"
import { useUnsavedGuard } from "@/components/use-unsaved-guard"
import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { NavBackButton } from "@/components/nav-back-button"
import { toast } from "sonner"
import { useMyBuildingLink, usePets } from "@/lib/data"
import { shortDate } from "@/lib/dates"
import {
  useMyAccommodations,
  useAccommodationDocuments,
  createAccommodationDraft,
  updateAccommodationDraft,
  submitAccommodationRequest,
  withdrawAccommodationRequest,
  type AccommodationRequestView,
} from "@/lib/data/accommodations-live"
import { uploadAccommodationDoc, removeAccommodationDoc } from "@/lib/data/accommodation-docs"
import {
  checklistFor,
  missingRequired,
  fileSize,
  DOC_KIND_LABEL,
  ACCOMMODATION_TYPE_LABEL,
  STATUS_LABEL,
  REQUIRED_KINDS,
  OPTIONAL_KINDS,
  type AccommodationType,
  type DocKind,
} from "@/lib/data/accommodations"
import { FileText, Heart, Loader2, Shield, Trash2 } from "lucide-react"

const STATUS_VARIANT: Record<AccommodationRequestView["status"], "idle" | "warning" | "success" | "danger"> = {
  draft: "idle",
  pending: "warning",
  approved: "success",
  denied: "danger",
  info_requested: "warning",
  withdrawn: "idle",
}

/** What an `<input type="file">` will offer. Mirrors the bucket's allow-list. */
const ACCEPT = "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"

export function AccommodationRequestScreen({
  onBack,
  onNavigate,
}: {
  onBack: () => void
  onNavigate?: (screen: string) => void
}) {
  const { data: link, isLoading: linkLoading } = useMyBuildingLink()
  const { data: requests, isLoading, refetch } = useMyAccommodations()
  const [editing, setEditing] = useState<string | null>(null)

  const approvedLink = link && link.status === "approved" ? link : null
  const openDraft = requests.find((r) => r.id === editing) ?? null

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar
        title="Assistance animal requests"
        largeTitle={false}
        leftAction={<NavBackButton onClick={onBack} />}
      />

      <main className="ios-scroll flex-1 px-4 pb-32 pt-4">
        {linkLoading || isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : !approvedLink ? (
          /* A resident with no approved link gets the affordance that actually
             helps, not a form that would be refused by `accom_resident_insert`
             (which requires `is_resident_of(building_id)` — an APPROVED link
             and a non-suspended profile). */
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <Image src="/site/role1.webp" alt="" width={96} height={96} className="mx-auto h-24 w-24 object-contain" />
            <h3 className="mt-2 text-title text-foreground">Join your building first</h3>
            <p className="mx-auto mt-1 max-w-[22rem] break-words text-meta text-muted-foreground">
              An accommodation request goes to the managers of the building you live in, so your membership has
              to be approved before you can file one.
            </p>
            <Button onClick={() => onNavigate?.("link-building")} className="mt-4">
              Link my building
            </Button>
          </div>
        ) : openDraft ? (
          <RequestEditor
            request={openDraft}
            onClose={() => {
              setEditing(null)
              refetch()
            }}
            refetchRequests={refetch}
          />
        ) : (
          <RequestList
            requests={requests}
            buildingId={approvedLink.buildingId}
            buildingName={approvedLink.buildingName}
            onOpen={setEditing}
            refetch={refetch}
          />
        )}
      </main>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* The list, and starting a new one                                    */
/* ------------------------------------------------------------------ */

function RequestList({
  requests,
  buildingId,
  buildingName,
  onOpen,
  refetch,
}: {
  requests: AccommodationRequestView[]
  buildingId: string
  buildingName: string
  onOpen: (id: string) => void
  refetch: () => void
}) {
  const [creating, setCreating] = useState(false)

  async function startRequest(type: AccommodationType) {
    setCreating(true)
    /* THE DRAFT ROW IS CREATED HERE, BEFORE ANY DOCUMENT EXISTS, AND THAT IS
       LOAD-BEARING. The `accommodation-docs` storage policies key on the
       REQUEST ID (path segment 2), so a request row must exist before a
       document can attach to it. Do not "simplify" this into an insert at
       submit time — every upload would fail, with a 403 from storage and no
       obvious cause. */
    const { id, error } = await createAccommodationDraft(buildingId, type)
    setCreating(false)
    if (error || !id) {
      toast.error("Couldn't start that request", { description: error ?? undefined })
      return
    }
    refetch()
    onOpen(id)
  }

  /* Starting one comes first. The list of past requests only appears once
     there is something in it, so a first-time visitor is not met by an empty box. */
  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="mb-3 text-title text-foreground">
          New request
        </h2>
        {requests.length === 0 && (
          <p className="mb-3 text-body text-muted-foreground">
            You haven&apos;t asked {buildingName} for an accommodation yet.
          </p>
        )}
        <div className="flex flex-col gap-3">
          <TypeButton
            disabled={creating}
            icon={<Heart className="h-5 w-5 text-foreground" />}
            title="Emotional support animal"
            subtitle="You will be asked for a letter from your provider."
            onClick={() => void startRequest("esa")}
          />
          <TypeButton
            disabled={creating}
            icon={<Shield className="h-5 w-5 text-foreground" />}
            title="Service animal"
            subtitle="You will be asked for the provider's licence."
            onClick={() => void startRequest("service_animal")}
          />
        </div>
      </section>

      {requests.length > 0 && (
        <section>
          <h2 className="mb-3 text-title text-foreground">
            Your requests
          </h2>
          <div className="flex flex-col gap-3">
            {requests.map((r) => (
              <div key={r.id} className="w-full rounded-lg card-interactive">
                <button
                  onClick={() => onOpen(r.id)}
                  className="w-full p-4 text-left"
                >
                  <div className="flex items-start gap-4">
                    <span className="mt-0.5 flex-shrink-0">
                      {r.type === "esa" ? (
                        <Heart className="h-5 w-5 text-foreground" />
                      ) : (
                        <Shield className="h-5 w-5 text-foreground" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-body font-semibold text-foreground">
                        {ACCOMMODATION_TYPE_LABEL[r.type]}
                      </p>
                      {(r.submittedAt || r.petName) && (
                        <p className="break-words text-meta text-muted-foreground">
                          {[r.petName, r.submittedAt ? `sent ${shortDate(r.submittedAt)}` : null].filter(Boolean).join(", ")}
                        </p>
                      )}
                      <Badge variant={STATUS_VARIANT[r.status]} className="mt-1">{STATUS_LABEL[r.status]}</Badge>
                      {r.decisionNote && (
                        <p className="mt-1 whitespace-pre-wrap break-words text-caption text-foreground">
                          {r.decisionNote}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
                {/* The building asked for more: the way to answer sits on the note itself. */}
                {r.status === "info_requested" && (
                  <div className="px-4 pb-4 pl-[3.25rem]">
                    <Button variant="secondary" size="sm" onClick={() => onOpen(r.id)}>
                      Reply with documents
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function TypeButton({
  icon,
  title,
  subtitle,
  onClick,
  disabled,
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
  onClick: () => void
  disabled: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-start gap-4 rounded-lg card-interactive p-4 text-left disabled:opacity-60"
    >
      <span className="mt-0.5 flex-shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="break-words text-body font-semibold text-foreground">{title}</p>
        <p className="break-words text-meta text-muted-foreground">{subtitle}</p>
      </div>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* One request                                                         */
/* ------------------------------------------------------------------ */

function RequestEditor({
  request,
  onClose,
  refetchRequests,
}: {
  request: AccommodationRequestView
  onClose: () => void
  refetchRequests: () => void
}) {
  const { data: pets } = usePets()
  const { data: documents, refetch: refetchDocs } = useAccommodationDocuments(request.id)
  const [desc, setDesc] = useState(request.animalDesc ?? "")
  const [petId, setPetId] = useState<string | null>(request.petId)
  const [busy, setBusy] = useState(false)
  const savedRef = useRef({ desc: request.animalDesc ?? "", petId: request.petId })
  /* The same value as state, so `dirty` re-renders when a save lands. The ref
     stays: the debounced save and `submit` read it without waiting a render. */
  const [saved, setSaved] = useState({ desc: request.animalDesc ?? "", petId: request.petId })

  const editable = request.status === "draft" || request.status === "info_requested"
  const items = useMemo(
    () => checklistFor({ type: request.type, animalDesc: desc }, documents),
    [request.type, desc, documents],
  )
  const missing = missingRequired(items)

  /* An edit the 700ms autosave below has not written yet. Leaving the screen
     then would drop it, so the shell asks first (its `onBack` is guarded), and
     so does "All requests" here, which the shell never sees. Sending or
     withdrawing flushes first and closes without asking. */
  const dirty = editable && isDirty(saved, { desc, petId })
  const confirmLeave = useUnsavedGuard(dirty)

  // Persist the text field on the way out of it, not on every keystroke.
  useEffect(() => {
    if (!editable) return
    const t = setTimeout(async () => {
      if (desc === savedRef.current.desc && petId === savedRef.current.petId) return
      const { error } = await updateAccommodationDraft(request.id, { animalDesc: desc, petId })
      if (error) {
        toast.error("That change didn't save", { description: error })
        return
      }
      savedRef.current = { desc, petId }
      setSaved({ desc, petId })
    }, 700)
    return () => clearTimeout(t)
  }, [desc, petId, editable, request.id])

  async function submit() {
    setBusy(true)
    // Flush any pending edit first: the debounce above may not have fired, and
    // submitting a description the database has never seen is how a form
    // reports `description_required` for text the resident is looking at.
    if (desc !== savedRef.current.desc || petId !== savedRef.current.petId) {
      const { error } = await updateAccommodationDraft(request.id, { animalDesc: desc, petId })
      if (error) {
        setBusy(false)
        toast.error("That change didn't save", { description: error })
        return
      }
      savedRef.current = { desc, petId }
      setSaved({ desc, petId })
    }
    const res = await submitAccommodationRequest(request.id)
    setBusy(false)
    if (!res.ok) {
      toast.error("Couldn't send that request", {
        description: res.missing?.length
          ? `Still needed: ${res.missing.map((k) => DOC_KIND_LABEL[k as DocKind] ?? k).join(", ")}.`
          : (res.error ?? undefined),
      })
      return
    }
    toast.success("Request sent", { description: "Your building manager will review it." })
    refetchRequests()
    onClose()
  }

  const [confirmingWithdraw, setConfirmingWithdraw] = useState(false)

  /* Runs from the confirm dialog. A refusal keeps the dialog open with the
     reason in it; success closes it and the request. */
  async function withdraw(): Promise<{ error: string | null }> {
    setBusy(true)
    const res = await withdrawAccommodationRequest(request.id)
    setBusy(false)
    if (!res.ok) return { error: res.error ?? "Couldn't withdraw that request. Try again." }
    toast("Request withdrawn")
    refetchRequests()
    onClose()
    return { error: null }
  }

  const kinds: DocKind[] = [...REQUIRED_KINDS[request.type], ...OPTIONAL_KINDS[request.type]]

  return (
    <div className="flex flex-col gap-8">
      <button
        onClick={() => {
          void confirmLeave().then((ok) => {
            if (ok) onClose()
          })
        }}
        className="-mb-5 -mt-2 flex min-h-11 items-center self-start text-meta font-semibold text-foreground underline underline-offset-4"
      >
        All requests
      </button>

      <div>
        <Badge variant={STATUS_VARIANT[request.status]}>{STATUS_LABEL[request.status]}</Badge>
        <h2 className="mt-1 break-words text-display text-foreground">{ACCOMMODATION_TYPE_LABEL[request.type]}</h2>
        {request.submittedAt && (
          <p className="mt-1 text-body text-muted-foreground">{`Sent ${shortDate(request.submittedAt)}`}</p>
        )}
        {request.decisionNote && (
          <p className="mt-4 whitespace-pre-wrap break-words rounded-lg border border-border bg-card p-4 text-body text-foreground">
            {request.decisionNote}
          </p>
        )}
      </div>

      <section>
        {/* `htmlFor` ONLY when there is a form control to bind to. Once the
            request is decided this section is a record, and a label pointing at
            a <p> binds to nothing — the same shape as the id-with-a-space that
            silently unbound a control in Phase 5. */}
        {editable ? (
          <label htmlFor="accom-animal-desc" className="mb-1 block text-meta font-semibold text-foreground">
            Describe the animal and why you need it
          </label>
        ) : (
          <h2 className="mb-1 text-meta font-semibold text-foreground">What you told your building</h2>
        )}
        {editable && (
          <p className="mb-1.5 break-words text-meta text-muted-foreground">
            Your building manager will read this. Write it in your own words — there is no form to fill in and
            nothing you have to name.
          </p>
        )}
        {editable ? (
          <textarea
            id="accom-animal-desc"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            rows={5}
            className="w-full rounded-md border border-input bg-card px-3.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
          />
        ) : (
          /* Once it is decided this is a RECORD, not a field. A disabled
             textarea would keep a fixed five-row box with the rest of the
             resident's own words behind an internal scrollbar — reachable, but
             clipped out of the page's flow, which is the shape of the defect
             Phase 6 shipped. Prose with `break-words` shows all of it and wraps
             an unbroken token; `pre-wrap` alone wraps only at spaces. */
          <p className="w-full whitespace-pre-wrap break-words text-body text-muted-foreground">
            {desc}
          </p>
        )}
      </section>

      <section>
        {editable ? (
          <>
            <label htmlFor="accom-pet" className="mb-1 block text-meta font-semibold text-foreground">
              Which animal? (optional)
            </label>
            <p className="mb-1.5 break-words text-meta text-muted-foreground">
              An animal you have not registered yet is exactly what a request may be about, so this can be
              left blank.
            </p>
            <select
              id="accom-pet"
              value={petId ?? ""}
              onChange={(e) => setPetId(e.target.value || null)}
              className="w-full rounded-md border border-input bg-card px-3.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            >
              <option value="">Not one of my registered pets</option>
              {pets.map((pet) => (
                <option key={pet.id} value={pet.id}>
                  {pet.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <h2 className="mb-1 text-meta font-semibold text-foreground">Which animal</h2>
            <p className="break-words text-body text-foreground">
              {request.petName ?? "Not one of your registered pets"}
            </p>
          </>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-title text-foreground">Documents</h2>
        <div className="flex flex-col gap-3">
          {kinds.map((kind) => (
            <DocumentRow
              key={kind}
              requestId={request.id}
              kind={kind}
              required={REQUIRED_KINDS[request.type].includes(kind)}
              doc={documents.find((d) => d.kind === kind) ?? null}
              editable={editable || request.status === "pending"}
              onChanged={refetchDocs}
            />
          ))}
        </div>
      </section>

      {editable && (
        <section className="flex flex-col gap-3">
          {missing.length > 0 && (
            /* A plain sentence naming what is still missing, never a silent
               no-op on a disabled button. */
            <p className="break-words text-meta text-muted-foreground">
              Still needed before you can send this: {missing.join(", ")}.
            </p>
          )}
          {/* Stricter than `submit_accommodation_request`, on purpose: the RPC
              accepts a REJECTED required document because a row with a
              storage_path exists, and this button does not. See the note above
              `missingRequired` in lib/data/accommodations.ts — the RPC is the
              authority, this is guidance. */}
          <Button onClick={() => void submit()} disabled={busy || missing.length > 0} className="w-full">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Send to my building
          </Button>
        </section>
      )}

      {/* Its own row, well apart from "Send", and it asks first. */}
      {(editable || request.status === "pending") && (
        <section className="border-t border-border pt-5">
          <Button variant="link" onClick={() => setConfirmingWithdraw(true)} disabled={busy} className="self-start">
            Withdraw this request
          </Button>
          <ConfirmDialog
            open={confirmingWithdraw}
            onOpenChange={setConfirmingWithdraw}
            title="Withdraw this request?"
            description="Your building manager will stop reviewing it. To ask again later, you would start a new request."
            confirmLabel="Withdraw"
            cancelLabel="Keep request"
            tone="danger"
            onConfirm={withdraw}
          />
        </section>
      )}
    </div>
  )
}

function DocumentRow({
  requestId,
  kind,
  required,
  doc,
  editable,
  onChanged,
}: {
  requestId: string
  kind: DocKind
  required: boolean
  doc: { id: string; label: string | null; sizeBytes: number | null; verified: boolean; status: string } | null
  editable: boolean
  onChanged: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const inputId = `accom-file-${kind}`

  async function pick(file: File | undefined) {
    if (!file) return
    setBusy(true)
    const { error } = await uploadAccommodationDoc(requestId, kind, file)
    setBusy(false)
    if (inputRef.current) inputRef.current.value = ""
    if (error) {
      toast.error("That file didn't attach", { description: error })
      return
    }
    toast.success(`${DOC_KIND_LABEL[kind]} attached`)
    onChanged()
  }

  async function remove() {
    if (!doc) return
    setBusy(true)
    const { error } = await removeAccommodationDoc(doc.id)
    setBusy(false)
    if (error) {
      toast.error("Couldn't remove that", { description: error })
      return
    }
    toast("Removed")
    onChanged()
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start gap-4">
        <FileText className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" />
        <div className="min-w-0 flex-1">
          <p className="break-words text-body font-semibold text-foreground">
            {DOC_KIND_LABEL[kind]}
            {required ? "" : " (optional)"}
          </p>
          {doc ? (
            <p className="break-words text-meta text-muted-foreground">
              {doc.label ?? "Attached"} &middot; {fileSize(doc.sizeBytes)}
              {doc.verified ? " · verified" : doc.status === "rejected" ? " · rejected" : ""}
            </p>
          ) : (
            <p className="text-meta text-muted-foreground">Nothing attached yet</p>
          )}
        </div>
        {doc && editable && (
          <button
            onClick={() => void remove()}
            disabled={busy}
            aria-label={`Remove ${DOC_KIND_LABEL[kind]}`}
            className="-mr-2 -mt-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-foreground hover:bg-muted disabled:opacity-60"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        )}
      </div>
      {editable && (
        <div className="mt-3 pl-9">
          {/* The label's `htmlFor` and the input's `id` must match exactly.
              Phase 5 shipped an id containing a space, which binds to nothing
              and leaves a control with no accessible name. */}
          <label
            htmlFor={inputId}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-5 text-meta font-semibold text-foreground hover:bg-muted"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {doc ? "Replace file" : "Choose a file"}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={ACCEPT}
            disabled={busy}
            onChange={(e) => void pick(e.target.files?.[0])}
            className="sr-only"
          />
        </div>
      )}
    </div>
  )
}
