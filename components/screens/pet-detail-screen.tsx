"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RequiredTag } from "@/components/screens/pet/required-tag"
import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { canOptimize } from "@/lib/image-src"
import { toast } from "sonner"
import { CareTracker } from "@/components/screens/care/care-tracker"
import { PetPhotoGallery } from "@/components/screens/pet/photo-gallery"
import { VetRecords } from "@/components/screens/pet/vet-records"
import { RemovePetSheet } from "@/components/screens/pet/remove-pet-sheet"
import { WeightInput, useWeightField } from "@/components/screens/pet/weight-input"
import { useUndoableRemove } from "@/components/screens/pet/use-undoable-remove"
import { PET_STATUS_TONE } from "@/components/screens/pet/pet-status"
import { undoable } from "@/components/undoable"
import { NeedsYou } from "@/components/ui/needs-you"
import type { NeedsYouItem } from "@/lib/needs-you"
import type { DeferredActionHandle } from "@/lib/deferred-action"
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  CircleAlert,
  ExternalLink,
  FileText,
  HeartPulse,
  IdCard,
  Loader2,
  PawPrint,
  Pencil,
  Phone,
  Pill,
  Sparkles,
  Stethoscope,
  Syringe,
  Trash2,
} from "lucide-react"
import { InitialAvatar } from "@/components/initial-avatar"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { NavBackButton } from "@/components/nav-back-button"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { Switch } from "@/components/ui/switch"
import { shortDate, shortDay } from "@/lib/dates"
import {
  useMyCompleteness,
  type Gap,
  usePet,
  usePetVaccinations,
  usePetDocuments,
  usePetEmergencyContacts,
  updatePet,
  setPetPhoto,
  addPetVaccination,
  deletePetVaccination,
  addPetDocument,
  deletePetDocument,
  addPetContact,
  deletePetContact,
  type PetDocKind,
  type PetStatus,
} from "@/lib/data"
import { petFileSignedUrl } from "@/lib/supabase/storage"
import { VACCINES, vaccineSpecies } from "@/lib/data/vaccines"

type DetailTab = "overview" | "care" | "vaccinations" | "documents" | "contacts"

const STATUSES: { value: PetStatus; label: string }[] = [
  { value: "home", label: "Home" },
  { value: "away", label: "Away" },
  { value: "at-vet", label: "At Vet" },
  { value: "vacation", label: "Vacation" },
]

const DOC_KINDS: { value: PetDocKind; label: string }[] = [
  { value: "municipal_license", label: "License" },
  { value: "liability_insurance", label: "Insurance" },
  { value: "microchip_registration", label: "Microchip" },
  { value: "building_registration", label: "Registration" },
  { value: "esa_letter", label: "ESA letter" },
  { value: "other", label: "Other" },
]

function statusBadge(status: string): "success" | "warning" | "danger" | "idle" {
  switch (status) {
    case "current":
    case "active":
    case "approved":
      return "success"
    case "expiring":
      return "warning"
    case "expired":
    case "rejected":
    case "missing":
      return "danger"
    default:
      return "idle"
  }
}

interface PetDetailScreenProps {
  onBack: () => void
  petId?: string
  /** A `DetailTab`; anything else opens Overview. Profile's Documents &
      Records row lands on "documents". "edit" opens the Edit form at the
      spay/neuter switch — the one field a building's ask points into. */
  initialTab?: string
  onNavigate?: (screen: string, id?: string, petId?: string, tab?: string) => void
}

const DETAIL_TABS: { id: DetailTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "care", label: "Care" },
  /* "Health", not "Vaccinations": vet visits live here too, and were hidden
     under a name that did not mention them. The id stays for old links. */
  { id: "vaccinations", label: "Health" },
  { id: "documents", label: "Documents" },
  { id: "contacts", label: "Contacts" },
]

type Pet = NonNullable<ReturnType<typeof usePet>["data"]>

export function PetDetailScreen({ onBack, petId, initialTab, onNavigate }: PetDetailScreenProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>(
    DETAIL_TABS.find((t) => t.id === initialTab)?.id ?? "overview",
  )
  const { data: pet, isLoading, refetch } = usePet(petId)
  const photoInput = useRef<HTMLInputElement>(null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [editing, setEditing] = useState(initialTab === "edit")
  // Which field the form should bring into view, when opened from a gap.
  const [editFocus, setEditFocus] = useState<Gap["focus"]>(initialTab === "edit" ? "neutered" : undefined)
  /* A status chosen but not yet written: shown at once, written when its
     Undo toast runs out. Only the latest choice is ever written. */
  const [pendingStatus, setPendingStatus] = useState<{ next: PetStatus; from: PetStatus } | null>(null)
  const statusWrite = useRef<DeferredActionHandle | null>(null)

  // The form lives in Overview, so Edit from another tab goes there first.
  const openEdit = (focus?: Gap["focus"]) => {
    setActiveTab("overview")
    setEditFocus(focus)
    setEditing(true)
  }

  if (isLoading && !pet) {
    return (
      <Shell onBack={onBack}>
        <div className="flex flex-1 items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </Shell>
    )
  }
  if (!pet) {
    return (
      <Shell onBack={onBack}>
        <div className="flex flex-1 flex-col items-center justify-center py-20 text-center">
          <p className="text-body font-semibold text-foreground">Pet not found</p>
          <button onClick={onBack} className="mt-3 text-body font-medium text-foreground">
            Go back
          </button>
        </div>
      </Shell>
    )
  }

  async function onPhotoPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file || !pet) return
    setUploadingPhoto(true)
    const { error } = await setPetPhoto(pet.id, file)
    setUploadingPhoto(false)
    if (error) toast.error("Photo upload failed", { description: error })
    else {
      toast.success("Photo updated")
      refetch()
    }
  }

  // The tapped status shows until the pet reloads with a different one, which
  // means the write landed (or someone else changed it since).
  const shownStatus = pendingStatus && pendingStatus.from === pet.status ? pendingStatus.next : pet.status

  /* One tap selects; the write waits out an Undo toast. A status saved on a
     single tap with no way back is how a pet read "At Vet" for a week. Undo
     needs nothing written back: the previous status was never replaced. */
  function setStatus(next: PetStatus) {
    if (!pet || next === shownStatus) return
    const petId = pet.id
    const from = pet.status
    // A second tap inside the window replaces the first, which is never sent.
    statusWrite.current?.undo()
    statusWrite.current = undoable(`Status set to ${STATUSES.find((s) => s.value === next)?.label}`, {
      hide: () => setPendingStatus({ next, from }),
      restore: () => setPendingStatus(null),
      commit: async () => {
        const result = await updatePet(petId, { status: next })
        if (!result.error) refetch()
        return result
      },
    })
  }

  // A pet with no breed is named by its species, and only a cat is "Cat".
  const speciesName = pet.species === "dog" ? "Dog" : pet.species === "cat" ? "Cat" : "Pet"
  const facts = [pet.breed || speciesName, pet.age, pet.weight].filter(Boolean).join(", ")
  const status = STATUSES.find((s) => s.value === shownStatus)
  const photo = (
    <Image
      src={pet.image}
      alt={pet.name}
      fill
      sizes="(min-width: 1024px) 320px, 100vw"
      className="object-cover"
      priority
      unoptimized={!canOptimize(pet.image)}
    />
  )
  const changePhoto = (className: string) => (
    <button
      onClick={() => photoInput.current?.click()}
      disabled={uploadingPhoto}
      className={`flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted ${className}`}
      aria-label="Change photo"
    >
      {uploadingPhoto ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
    </button>
  )

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="ios-scroll flex-1 pb-24">
        <input ref={photoInput} type="file" accept="image/*" onChange={onPhotoPick} className="hidden" />

        {/* Below lg the photo runs edge to edge and the page rises over it.
            From lg it moves to the right-hand column. On every tab but
            Overview it shrinks to a 120px strip: under a full photo, the Care
            tab's three rows of tabs started half way down the phone. */}
        <div
          className={`relative w-full bg-muted md:mx-4 md:w-auto md:overflow-hidden md:rounded-lg lg:hidden ${
            activeTab === "overview" ? "aspect-[6/5] md:aspect-[5/2]" : "h-[120px]"
          }`}
        >
          {photo}
          <div className="absolute inset-x-4 top-[calc(env(safe-area-inset-top)+12px)] flex items-center gap-2">
            <button
              onClick={onBack}
              aria-label="Back"
              className="mr-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            {changePhoto("")}
            {!editing && (
              <button
                onClick={() => openEdit()}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted"
                aria-label="Edit pet"
              >
                <Pencil className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        <div className="relative -mt-6 rounded-t-lg bg-background px-4 pt-6 md:mt-0 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-12 lg:pt-2">
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-2">
                <div className="hidden lg:block">
                  <NavBackButton onClick={onBack} />
                </div>
                <div className="min-w-0">
                  <h1 className="break-words text-display text-foreground">{pet.name}</h1>
                  <p className="text-body text-muted-foreground">{facts}</p>
                </div>
              </div>
              <div className="flex flex-shrink-0 items-center gap-4 pt-2 lg:pt-0">
                <Badge variant={PET_STATUS_TONE[shownStatus]} className="lg:hidden">
                  {status?.label ?? "Home"}
                </Badge>
                {!editing && (
                  <Button variant="secondary" size="sm" className="hidden lg:inline-flex" onClick={() => openEdit()}>
                    Edit
                  </Button>
                )}
              </div>
            </div>

            <div className="sticky top-0 z-30 -mx-4 bg-background px-4 pb-5 pt-3 pt-safe">
              <SegmentedTabs
                label={`${pet.name}'s profile`}
                active={activeTab}
                onChange={(tab) => {
                  setActiveTab(tab)
                  setEditing(false)
                }}
                tabs={DETAIL_TABS}
              />
            </div>

            {activeTab === "overview" &&
              (editing ? (
                <EditForm
                  pet={pet}
                  focus={editFocus}
                  onDone={() => setEditing(false)}
                  onSaved={refetch}
                  /* Home, not Back: Back could be a screen about this pet. */
                  onRemoved={() => (onNavigate ? onNavigate("home") : onBack())}
                />
              ) : (
                <OverviewTab
                  pet={pet}
                  status={shownStatus}
                  onStatus={setStatus}
                  onTab={setActiveTab}
                  onEdit={openEdit}
                  onAsk={onNavigate ? () => onNavigate("ai-chat", pet.id) : undefined}
                />
              ))}
            {/* Care lives here as well as on the Trackers screen: logs and
                targets belong to the animal, and looking at a pet is when an
                owner wants them. Same component, so the two cannot disagree. */}
            {activeTab === "care" && <CareTracker pet={pet} />}
            {activeTab === "vaccinations" && (
              <>
                <VaccinationsTab
                  petId={pet.id}
                  species={pet.species}
                  onBookVet={onNavigate ? () => onNavigate("my-vets", undefined, undefined, "visits") : undefined}
                />
                <VetRecords petId={pet.id} />
              </>
            )}
            {activeTab === "documents" && <DocumentsTab petId={pet.id} />}
            {activeTab === "contacts" && <ContactsTab petId={pet.id} />}
          </div>

          <aside className="sticky top-6 hidden lg:block">
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted">
              {photo}
              {changePhoto("absolute bottom-3 right-3")}
            </div>
            <dl className="mt-4">
              {petFacts(pet).map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 py-1.5 text-body">
                  <dt className="flex-shrink-0 text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 break-words text-right text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </main>
    </div>
  )
}

function petFacts(pet: Pet): [string, string][] {
  return [
    ["Age", pet.age || "—"],
    ["Weight", pet.weight || "—"],
    ["Gender", `${pet.gender || "—"}${pet.neutered ? " · Neutered" : ""}`],
    ["Color", pet.color || "—"],
    ...(pet.microchip ? ([["Microchip", pet.microchip]] as [string, string][]) : []),
  ]
}

/* ------------------------------- Overview ------------------------------- */

function OverviewTab({
  pet,
  status,
  onStatus,
  onTab,
  onEdit,
  onAsk,
}: {
  pet: Pet
  /** The status as shown, which may be a choice still inside its Undo window. */
  status: PetStatus
  onStatus: (s: PetStatus) => void
  onTab: (tab: DetailTab) => void
  onEdit: (focus?: Gap["focus"]) => void
  onAsk?: () => void
}) {
  const m = pet.medical
  const medicalRows = [
    { icon: HeartPulse, label: "Conditions", value: m?.conditions },
    { icon: Pill, label: "Medications", value: m?.medications },
    { icon: CircleAlert, label: "Allergies", value: m?.allergies },
    { icon: PawPrint, label: "Behavioral notes", value: m?.behavioralNotes },
  ]
  const hasVet = m?.vetClinic || m?.vetName || m?.vetPhone

  return (
    <div className="divide-y divide-border [&>*]:py-6 [&>*:first-child]:pt-0">
      <DueAndMissing pet={pet} onTab={onTab} onEdit={onEdit} />

      {/* From lg these facts sit under the photo instead. */}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 lg:hidden">
        {petFacts(pet).map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-meta text-muted-foreground">{label}</dt>
            <dd className="break-words text-body font-semibold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Ask the assistant, scoped to this pet's chart */}
      {onAsk && (
        <button onClick={onAsk} className="flex w-full items-center gap-3 text-left">
          <Sparkles className="h-5 w-5 flex-shrink-0 text-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block text-body font-semibold text-foreground">Ask about {pet.name}</span>
            <span className="block text-meta text-muted-foreground">The assistant reads this chart</span>
          </span>
          <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
        </button>
      )}

      <section>
        <h2 className="mb-3 text-title text-foreground">Status</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
          {STATUSES.map((s) => (
            <button
              key={s.value}
              onClick={() => onStatus(s.value)}
              aria-pressed={status === s.value}
              className={`min-h-11 rounded-full border px-4 text-meta font-semibold transition-colors ${
                status === s.value
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-foreground hover:border-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-title text-foreground">Medical</h2>
        <div className="flex flex-col gap-4">
          {medicalRows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" />
              <div className="min-w-0">
                <p className="text-body font-semibold text-foreground">{label}</p>
                <p className="break-words text-body text-muted-foreground">{value || "None reported"}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {hasVet && (
        <section>
          <h2 className="mb-3 text-title text-foreground">Veterinarian</h2>
          <div className="flex items-start gap-3">
            <Stethoscope className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" />
            <div className="min-w-0">
              <p className="text-body font-semibold text-foreground">{m?.vetClinic || m?.vetName || "—"}</p>
              <p className="text-body text-muted-foreground">
                {[m?.vetName, m?.vetPhone].filter(Boolean).join(" · ") || ""}
              </p>
            </div>
          </div>
        </section>
      )}

      <PetPhotoGallery petId={pet.id} />
    </div>
  )
}

/* ---------------------------- Due and missing --------------------------- */

/**
 * What this pet is due or missing, at the top of Overview, each with the tap
 * that fixes it. It used to lead with sex, birth date and microchip, and what
 * the building needed only showed on the Documents tab as badges you could
 * not tap.
 *
 * Built from the same gaps Home's building card reads, plus vaccinations that
 * have run out or are about to. Absent when there is nothing to say.
 */
function DueAndMissing({
  pet,
  onTab,
  onEdit,
}: {
  pet: Pet
  onTab: (tab: DetailTab) => void
  onEdit: (focus?: Gap["focus"]) => void
}) {
  const { gaps, isLoading: gapsLoading } = useMyCompleteness()
  const { data: vax, isLoading: vaxLoading } = usePetVaccinations(pet.id)
  const [showAll, setShowAll] = useState(false)

  const open = (g: Gap) => {
    if (g.target.tab === "edit") onEdit(g.focus)
    else onTab(DETAIL_TABS.find((t) => t.id === g.target.tab)?.id ?? "overview")
  }

  const items: NeedsYouItem[] = [
    ...vax
      .filter((v) => v.status === "expired" || v.status === "expiring")
      .map((v): NeedsYouItem => {
        const when = v.expiresOn ? ` ${shortDay(v.expiresOn)}` : ""
        return {
          id: `vax:${v.id}`,
          label: v.status === "expired" ? `${v.name} expired${when}` : `${v.name} expires${when}`,
          state: v.status === "expired" ? "at-risk" : undefined,
          // What has already run out comes before what is merely missing.
          priority: v.status === "expired" ? 0 : 20,
          action: { label: "Update", onClick: () => onTab("vaccinations") },
        }
      }),
    ...gaps
      .filter((g) => g.target.id === pet.id)
      .map((g): NeedsYouItem => ({
        id: g.key,
        label: g.label,
        priority: 10,
        action: { label: "Add", onClick: () => open(g) },
      })),
  ]

  if (gapsLoading || vaxLoading || items.length === 0) return null

  return (
    <NeedsYou
      title="Due and missing"
      items={items}
      max={showAll ? items.length : undefined}
      onSeeAll={() => setShowAll(true)}
    />
  )
}

/* ------------------------------- Edit form ------------------------------ */

function EditForm({
  pet,
  focus,
  onDone,
  onSaved,
  onRemoved,
}: {
  pet: NonNullable<ReturnType<typeof usePet>["data"]>
  /** The field to bring into view and mark, when the form opened for it. */
  focus?: Gap["focus"]
  onDone: () => void
  onSaved: () => void
  onRemoved: () => void
}) {
  const m = pet.medical
  // The edit form only mounts after a tap, so reading the locale here is client-only.
  // pet.weight is the stored kg as text ("31.8 kg"); the field shows it in the chosen unit.
  const weightField = useWeightField(pet.weight ? parseFloat(pet.weight) : null)
  const [f, setF] = useState({
    name: pet.name,
    breed: pet.breed,
    dob: pet.dob ?? "",
    gender: pet.gender ?? "Unknown",
    color: pet.color ?? "",
    microchip: pet.microchip ?? "",
    neutered: pet.neutered ?? false,
    conditions: m?.conditions ?? "",
    medications: m?.medications ?? "",
    allergies: m?.allergies ?? "",
    behavioralNotes: m?.behavioralNotes ?? "",
    vetClinic: m?.vetClinic ?? "",
    vetName: m?.vetName ?? "",
    vetPhone: m?.vetPhone ?? "",
  })
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState(false)
  const set = (k: keyof typeof f, v: string | boolean) => setF((p) => ({ ...p, [k]: v }))

  /* Opened from "Confirm Max is spayed or neutered": the switch is half way
     down a long form, so take the owner to it. */
  const neuteredRow = useRef<HTMLLabelElement>(null)
  useEffect(() => {
    if (focus === "neutered") neuteredRow.current?.scrollIntoView({ block: "center", behavior: "smooth" })
  }, [focus])

  async function save() {
    if (!f.name.trim()) {
      toast.error("Name is required.")
      return
    }
    if (!weightField.valid) return
    setSaving(true)
    // Only send a weight the user actually changed, so an untouched stored
    // value is not rounded or rejected behind their back.
    const weightPatch = weightField.edited && weightField.parsed.ok ? { weightKg: weightField.parsed.kg } : {}
    const { error } = await updatePet(pet.id, {
      name: f.name.trim(),
      breed: f.breed.trim() || null,
      dob: f.dob || null,
      sex: f.gender === "Male" ? "male" : f.gender === "Female" ? "female" : "unknown",
      ...weightPatch,
      color: f.color.trim() || null,
      microchip: f.microchip.trim() || null,
      neutered: f.neutered,
      conditions: f.conditions.trim() || null,
      medications: f.medications.trim() || null,
      allergies: f.allergies.trim() || null,
      behavioralNotes: f.behavioralNotes.trim() || null,
      vetClinic: f.vetClinic.trim() || null,
      vetName: f.vetName.trim() || null,
      vetPhone: f.vetPhone.trim() || null,
    })
    setSaving(false)
    if (error) {
      toast.error("Couldn't save", { description: error })
      return
    }
    toast.success("Pet updated")
    onSaved()
    onDone()
  }

  return (
    <div className="flex flex-col gap-3">
      <TextField label="Name" value={f.name} onChange={(v) => set("name", v)} />
      <TextField label="Breed" value={f.breed} onChange={(v) => set("breed", v)} />
      <div className="grid grid-cols-2 gap-3">
        <DateField label="Date of birth" value={f.dob} onChange={(v) => set("dob", v)} />
        <div>
          <Label>Weight</Label>
          <WeightInput field={weightField} compact />
        </div>
      </div>
      <div>
        <Label>Gender</Label>
        <div className="grid grid-cols-3 gap-2">
          {["Male", "Female", "Unknown"].map((g) => (
            <button
              key={g}
              onClick={() => set("gender", g)}
              className={`rounded-lg border py-2 text-meta font-semibold transition-all ${
                f.gender === g ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextField label="Color" value={f.color} onChange={(v) => set("color", v)} />
        <TextField label="Microchip" value={f.microchip} onChange={(v) => set("microchip", v)} />
      </div>
      <label
        ref={neuteredRow}
        className={`flex items-center justify-between border-y border-border py-4 ${
          focus === "neutered" ? "-mx-3 rounded-md px-3 ring-2 ring-ring" : ""
        }`}
      >
        <span className="text-body font-semibold text-foreground">Spayed / Neutered</span>
        <Switch checked={f.neutered} onCheckedChange={(v) => set("neutered", v)} />
      </label>

      <h2 className="mt-3 text-title text-foreground">Medical</h2>
      <TextField label="Conditions" value={f.conditions} onChange={(v) => set("conditions", v)} />
      <TextField label="Medications" value={f.medications} onChange={(v) => set("medications", v)} />
      <TextField label="Allergies" value={f.allergies} onChange={(v) => set("allergies", v)} />
      <TextField label="Behavioral notes" value={f.behavioralNotes} onChange={(v) => set("behavioralNotes", v)} />
      <div className="grid grid-cols-2 gap-3">
        <TextField label="Vet clinic" value={f.vetClinic} onChange={(v) => set("vetClinic", v)} />
        <TextField label="Vet name" value={f.vetName} onChange={(v) => set("vetName", v)} />
      </div>
      <TextField label="Vet phone" value={f.vetPhone} onChange={(v) => set("vetPhone", v)} />

      <div className="mt-2 flex gap-2">
        <Button variant="secondary" onClick={onDone} className="flex-1">
          Cancel
        </Button>
        <Button onClick={save} disabled={saving || !weightField.valid} className="flex-1">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
        </Button>
      </div>

      {/* Destructive, and last: below Save so it is never the button a thumb
          lands on by habit, and behind a sheet that asks why. */}
      <Button
        variant="secondary"
        onClick={() => setRemoving(true)}
        className="mt-4"
      >
        <Trash2 className="h-4 w-4 text-destructive" /> Remove pet
      </Button>

      {removing && (
        <RemovePetSheet petId={pet.id} petName={pet.name} onClose={() => setRemoving(false)} onRemoved={onRemoved} />
      )}
    </div>
  )
}

/* ----------------------------- Vaccinations ----------------------------- */

const VAX_LABEL: Record<string, string> = { current: "Up to date", expiring: "Due soon", expired: "Overdue" }

function VaccinationsTab({
  petId,
  species,
  onBookVet,
}: {
  petId: string
  species: string | null
  onBookVet?: () => void
}) {
  const { data: vax, isLoading, refetch } = usePetVaccinations(petId)
  const [adding, setAdding] = useState(false)
  // `choice` is a list key, or OTHER to reveal the free-text name. The stored
  // name is the list label, so existing rows and the matcher keep working.
  const OTHER = "__other"
  const options = VACCINES[vaccineSpecies(species)]
  const [f, setF] = useState({ choice: "", custom: "", givenOn: "", expiresOn: "" })
  const [saving, setSaving] = useState(false)
  const vaccineName = f.choice === OTHER ? f.custom.trim() : (options.find((o) => o.key === f.choice)?.label ?? "")
  const valid = vaccineName !== "" && f.givenOn !== "" && f.expiresOn !== ""

  async function add() {
    if (!valid) return
    setSaving(true)
    const { error } = await addPetVaccination({ petId, name: vaccineName, givenOn: f.givenOn, expiresOn: f.expiresOn })
    setSaving(false)
    if (error) return toast.error("Couldn't save", { description: error })
    toast.success("Vaccination added")
    setF({ choice: "", custom: "", givenOn: "", expiresOn: "" })
    setAdding(false)
    refetch()
  }

  const { isHidden, remove: removeLater } = useUndoableRemove()
  const remove = (id: string) => removeLater(id, "Vaccination removed", () => deletePetVaccination(id), refetch)
  const shown = vax.filter((v) => !isHidden(v.id))

  // What has run out comes first, with the way to fix it.
  const overdue = shown.filter((v) => v.status === "expired")

  return (
    <div className="flex flex-col gap-3">
      {overdue.length > 0 && (
        <div className="mb-2 flex items-start gap-3 rounded-lg border border-border bg-card p-4">
          <Syringe className="mt-0.5 h-5 w-5 flex-shrink-0 text-destructive" />
          <div className="min-w-0">
            <p className="text-body font-semibold text-foreground">
              {overdue.length === 1 ? `${overdue[0].name} is overdue` : `${overdue.length} vaccinations are overdue`}
            </p>
            <p className="text-meta text-muted-foreground">
              {overdue.length === 1 && overdue[0].expiresOn
                ? `It ran out on ${shortDate(overdue[0].expiresOn)}.`
                : overdue.map((v) => v.name).join(", ")}
            </p>
            {onBookVet && (
              <button
                onClick={onBookVet}
                className="-mb-2 flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4"
              >
                Book a vet visit
              </button>
            )}
          </div>
        </div>
      )}
      <SectionHeader title="Vaccinations" onAdd={() => setAdding((v) => !v)} adding={adding} />
      {adding && (
        <div className="flex flex-col gap-2.5 rounded-lg card-raised p-3.5">
          <div>
            <Label required>Vaccine</Label>
            <div className="flex flex-wrap gap-2">
              {[...options, { key: OTHER, label: "Other…" }].map((o) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => setF((p) => ({ ...p, choice: o.key }))}
                  aria-pressed={f.choice === o.key}
                  className={`rounded-full border px-3 py-1.5 text-caption font-semibold transition-colors ${
                    f.choice === o.key ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          {f.choice === OTHER && (
            <TextField label="Vaccine name" required value={f.custom} onChange={(v) => setF((p) => ({ ...p, custom: v }))} placeholder="Heartworm, Giardia…" />
          )}
          <div className="grid grid-cols-2 gap-3">
            <DateField label="Given on" required value={f.givenOn} onChange={(v) => setF((p) => ({ ...p, givenOn: v }))} />
            <DateField label="Expires" required value={f.expiresOn} onChange={(v) => setF((p) => ({ ...p, expiresOn: v }))} />
          </div>
          <SaveRow saving={saving} disabled={!valid} onSave={add} onCancel={() => setAdding(false)} />
        </div>
      )}
      {isLoading ? (
        <Spinner />
      ) : shown.length === 0 ? (
        <Empty icon={Syringe} text="No vaccinations yet" hint="Add a shot to keep records handy at the vet." />
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
          {shown.map((v) => (
            <div key={v.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-body text-foreground">{v.name}</p>
                <p className="text-meta text-muted-foreground">
                  {v.givenOn ? `Given ${shortDate(v.givenOn)}` : "Given —"}
                  {v.expiresOn ? ` · Expires ${shortDate(v.expiresOn)}` : ""}
                </p>
              </div>
              <Badge variant={statusBadge(v.status)} className="first-letter:uppercase">{VAX_LABEL[v.status] ?? v.status}</Badge>
              <DeleteBtn onClick={() => remove(v.id)} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------- Documents ------------------------------ */

function DocumentsTab({ petId }: { petId: string }) {
  const { data: docs, isLoading, refetch } = usePetDocuments(petId)
  // The same list Home's building notice reads, cut down to this pet's papers.
  const { gaps } = useMyCompleteness()
  const wanted = gaps.filter((g) => g.target.id === petId && g.target.tab === "documents")
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState<{ kind: PetDocKind; name: string; expiresOn: string; file: File | null }>({
    kind: "municipal_license",
    name: "",
    expiresOn: "",
    file: null,
  })
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Type always has a value (it defaults), but it is still marked required;
  // the file is what makes a document worth keeping.
  const valid = f.file !== null

  async function add() {
    if (!f.file) return
    setSaving(true)
    const { error } = await addPetDocument({
      petId,
      kind: f.kind,
      name: f.name.trim() || DOC_KINDS.find((d) => d.value === f.kind)?.label,
      file: f.file,
      expiresOn: f.expiresOn || null,
    })
    setSaving(false)
    if (error) return toast.error("Couldn't save", { description: error })
    toast.success("Document added")
    setF({ kind: "municipal_license", name: "", expiresOn: "", file: null })
    setAdding(false)
    refetch()
  }

  async function view(path: string | null) {
    if (!path) return toast("No file attached")
    const url = await petFileSignedUrl(path)
    if (url) window.open(url, "_blank")
    else toast.error("Couldn't open file")
  }

  const { isHidden, remove: removeLater } = useUndoableRemove()
  const remove = (doc: (typeof docs)[number]) =>
    removeLater(doc.id, "Document removed", () => deletePetDocument(doc), refetch)
  const shownDocs = docs.filter((d) => !isHidden(d.id))

  return (
    <div className="flex flex-col gap-3">
      {wanted.length > 0 && (
        <section className="mb-3">
          <h2 className="mb-3 text-title text-foreground">What your building asks for</h2>
          <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
            {wanted.map((g) => (
              <div key={g.key} className="flex items-center gap-3 py-3">
                <IdCard className="h-5 w-5 flex-shrink-0 text-foreground" />
                <p className="min-w-0 flex-1 text-body text-foreground">{g.label}</p>
                <Badge variant="danger">Missing</Badge>
              </div>
            ))}
          </div>
        </section>
      )}
      <SectionHeader title="Documents" onAdd={() => setAdding((v) => !v)} adding={adding} />
      {adding && (
        <div className="flex flex-col gap-2.5 rounded-lg card-raised p-3.5">
          <div>
            <Label required>Type</Label>
            <div className="flex flex-wrap gap-2">
              {DOC_KINDS.map((d) => (
                <button
                  key={d.value}
                  onClick={() => setF((p) => ({ ...p, kind: d.value }))}
                  className={`rounded-full border px-3 py-1.5 text-caption font-semibold transition-colors ${
                    f.kind === d.value ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <TextField label="Name" value={f.name} onChange={(v) => setF((p) => ({ ...p, name: v }))} placeholder="Optional label" />
          <DateField label="Expires (optional)" value={f.expiresOn} onChange={(v) => setF((p) => ({ ...p, expiresOn: v }))} />
          <div>
            <Label required>File</Label>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center gap-2 rounded-lg border border-dashed border-border bg-background px-3.5 py-2.5 text-meta text-muted-foreground"
            >
              <FileText className="h-4 w-4" />
              {f.file ? f.file.name : "Attach image or PDF"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setF((p) => ({ ...p, file: e.target.files?.[0] ?? null }))}
              className="hidden"
            />
          </div>
          <SaveRow saving={saving} disabled={!valid} onSave={add} onCancel={() => setAdding(false)} />
        </div>
      )}
      {isLoading ? (
        <Spinner />
      ) : shownDocs.length === 0 ? (
        <Empty icon={FileText} text="No documents yet" hint="Keep licenses and insurance in one safe place." />
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
          {shownDocs.map((doc) => (
            <div key={doc.id} className="flex items-center gap-3 py-3">
              <FileText className="h-5 w-5 flex-shrink-0 text-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body text-foreground">
                  {doc.name || DOC_KINDS.find((d) => d.value === doc.kind)?.label || "Document"}
                </p>
                <p className="text-meta text-muted-foreground">
                  {doc.expiresOn ? `Expires ${shortDate(doc.expiresOn)}` : "No expiry"}
                </p>
              </div>
              <Badge variant={statusBadge(doc.status)} className="capitalize">{doc.status}</Badge>
              {doc.storagePath && (
                <button
                  onClick={() => view(doc.storagePath)}
                  className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-foreground hover:bg-muted"
                  aria-label="View document"
                >
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}
              <DeleteBtn onClick={() => remove(doc)} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------- Contacts ------------------------------- */

function ContactsTab({ petId }: { petId: string }) {
  const { data: contacts, isLoading, refetch } = usePetEmergencyContacts(petId)
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState({ role: "", name: "", phone: "" })
  const [saving, setSaving] = useState(false)
  const valid = f.name.trim() !== "" && f.phone.trim() !== ""

  async function add() {
    if (!valid) return
    setSaving(true)
    const { error } = await addPetContact({ petId, role: f.role.trim() || "Contact", name: f.name.trim(), phone: f.phone.trim() })
    setSaving(false)
    if (error) return toast.error("Couldn't save", { description: error })
    toast.success("Contact added")
    setF({ role: "", name: "", phone: "" })
    setAdding(false)
    refetch()
  }

  const { isHidden, remove: removeLater } = useUndoableRemove()
  const remove = (id: string) => removeLater(id, "Contact removed", () => deletePetContact(id), refetch)
  const shownContacts = contacts.filter((c) => !isHidden(c.id))

  return (
    <div className="flex flex-col gap-3">
      <SectionHeader title="Emergency contacts" onAdd={() => setAdding((v) => !v)} adding={adding} />
      {adding && (
        <div className="flex flex-col gap-2.5 rounded-lg card-raised p-3.5">
          <TextField label="Role" value={f.role} onChange={(v) => setF((p) => ({ ...p, role: v }))} placeholder="Vet, sitter, owner…" />
          <TextField label="Name" required value={f.name} onChange={(v) => setF((p) => ({ ...p, name: v }))} />
          <TextField label="Phone" required value={f.phone} onChange={(v) => setF((p) => ({ ...p, phone: v }))} type="tel" />
          <SaveRow saving={saving} disabled={!valid} onSave={add} onCancel={() => setAdding(false)} />
        </div>
      )}
      {isLoading ? (
        <Spinner />
      ) : shownContacts.length === 0 ? (
        <Empty icon={Phone} text="No contacts yet" hint="Add a vet or sitter for peace of mind." />
      ) : (
        <div className="divide-y divide-border">
          {shownContacts.map((c) => (
            <div key={c.id} className="flex items-center gap-3 py-3.5">
              <InitialAvatar name={c.name} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-semibold text-foreground">{c.name}</p>
                <p className="truncate text-meta text-muted-foreground">{`${c.role} · ${c.phone}`}</p>
              </div>
              <a
                href={`tel:${c.phone}`}
                aria-label={`Call ${c.name}, ${c.phone}`}
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted"
              >
                <Phone className="h-5 w-5" />
              </a>
              <DeleteBtn onClick={() => remove(c.id)} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------- Primitives ----------------------------- */

function Shell({ children, onBack }: { children: React.ReactNode; onBack: () => void }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar title="" leftAction={<NavBackButton onClick={onBack} />} />
      {children}
    </div>
  )
}

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <p className="mb-1.5 flex items-center gap-1.5 text-meta font-semibold text-foreground">
      {children}
      {required && <RequiredTag />}
    </p>
  )
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required,
}: {
  label: string
  required?: boolean
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <div>
      <Label required={required}>{label}</Label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-input bg-card px-3.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
      />
    </div>
  )
}

function DateField({ label, value, onChange, required }: { label: string; value: string; onChange: (v: string) => void; required?: boolean }) {
  return (
    <div>
      <Label required={required}>{label}</Label>
      <input
        type="date"
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-input bg-card px-3.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
      />
    </div>
  )
}

function SectionHeader({ title, onAdd, adding }: { title: string; onAdd: () => void; adding: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-title text-foreground">{title}</h2>
      <button
        onClick={onAdd}
        className="-my-2 flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4"
      >
        {adding ? "Close" : "Add"}
      </button>
    </div>
  )
}

function SaveRow({ saving, disabled, onSave, onCancel }: { saving: boolean; disabled?: boolean; onSave: () => void; onCancel: () => void }) {
  return (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={onCancel} className="flex-1">
        Cancel
      </Button>
      <Button onClick={onSave} disabled={saving || disabled} className="flex-1">
        {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
      </Button>
    </div>
  )
}

/* 44px, and undoable at every call site: it was a 32px trash can that deleted
   on the first touch, beside rows people scroll past with their thumb. */
function DeleteBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="Remove" className="-mr-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors active:bg-muted">
      <Trash2 className="h-4 w-4" />
    </button>
  )
}

function Spinner() {
  return (
    <div className="flex justify-center py-8">
      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
    </div>
  )
}

function Empty({ icon: Icon, text, hint }: { icon: typeof Syringe; text: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-6 py-8 text-center">
      <Icon className="mx-auto h-7 w-7 text-foreground" />
      <p className="mt-2.5 text-body font-semibold text-foreground">{text}</p>
      {hint && <p className="mt-0.5 text-meta text-muted-foreground">{hint}</p>}
    </div>
  )
}
