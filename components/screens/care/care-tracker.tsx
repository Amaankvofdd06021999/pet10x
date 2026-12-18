"use client"

import { Button } from "@/components/ui/button"
import { ChoiceChip } from "@/components/ui/choice-chip"
import { useState } from "react"
import {
  useCareEntries,
  useCareTargets,
  addCareEntry,
  deleteCareEntry,
  upsertCareTarget,
  deleteCareTarget,
  updatePetDiet,
} from "@/lib/data"
import type { CareEntry, CareEntryKind, CareTarget, Pet, Species } from "@/lib/data"
import { careKindsFor, unitById, type CareKindSpec, type CareUnit } from "@/lib/data/care-catalog"
import { DIET_TYPES } from "@/lib/data/pet-attributes"
import { toast } from "sonner"
import { DialogLayer, DialogTitle } from "@/components/ui/dialog"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import { ScheduleTab } from "@/components/screens/care/schedule-tab"
import { useUndoableRemove } from "@/components/screens/pet/use-undoable-remove"
import { goalProgress } from "@/lib/care-progress"
import {
  Utensils,
  ChevronRight,
  Pill,
  Cookie,
  Footprints,
  Sparkles,
  Trees,
  Droplets,
  Scale,
  CircleDot,
  Plus,
  Trash2,
  Loader2,
  X,
} from "lucide-react"

/**
 * Presentation for a care kind. The *vocabulary* — which kinds a species has
 * and what units they use — comes from `care-catalog`, because that is a
 * question about the animal. This is only how each one looks.
 */
const KIND_ICON: Record<string, typeof Utensils> = {
  food: Utensils,
  water: Droplets,
  treat: Cookie,
  medicine: Pill,
  walk: Footprints,
  play: Sparkles,
  outing: Trees,
  potty: CircleDot,
  weight: Scale,
}

const iconFor = (kind: string) => KIND_ICON[kind] ?? Utensils

function startOfToday(): number {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function dayLabel(iso: string): string {
  const d = new Date(iso)
  const that = new Date(d)
  that.setHours(0, 0, 0, 0)
  const diff = Math.round((startOfToday() - that.getTime()) / 86_400_000)
  if (diff === 0) return "Today"
  if (diff === 1) return "Yesterday"
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
}

/**
 * The `initialKind` that opens the tracker on the Routine view instead of a
 * care kind's log. Home's "Set up routine" sends it; it fits the same URL slot
 * a care kind does, so the link survives a reload.
 */
export const ROUTINE_VIEW = "routine"

/**
 * Logs, daily goals and routine for ONE pet.
 *
 * Extracted so the same tracker serves both places it belongs: the standalone
 * Trackers screen (which adds a pet switcher above it) and the pet's own
 * detail screen, where care is a property of the animal you are already
 * looking at rather than something to go elsewhere for.
 */
export function CareTracker({ pet, initialKind }: { pet: Pet; initialKind?: string }) {
  const petId = pet.id

  /**
   * Which kinds exist depends on the animal. A cat has playtime, not walks; a
   * fish has neither, nor treats. `careKindsFor` is the single answer.
   */
  const kinds: CareKindSpec[] = careKindsFor(pet?.species)

  const [kind, setKind] = useState<CareEntryKind>(
    initialKind && initialKind !== ROUTINE_VIEW ? (initialKind as CareEntryKind) : "food",
  )
  // The pet can change under us (switcher), and the new species may not have
  // the kind that was selected — fall back rather than render a blank tab.
  const spec: CareKindSpec = kinds.find((k) => k.kind === kind) ?? kinds[0]
  const activeKind = spec.kind as CareEntryKind

  const { data: entries, isLoading: entriesLoading, refetch } = useCareEntries(petId, activeKind)
  const { data: allTargets, refetch: refetchTargets } = useCareTargets(petId)
  const targets = allTargets.filter((t) => t.kind === activeKind && t.isActive)

  const [label, setLabel] = useState("")
  const [amount, setAmount] = useState("")
  /**
   * The chosen unit, scoped to the pet AND kind it was chosen for.
   *
   * Plain state was wrong: it initialised from whichever pet happened to be
   * first and then survived every switch, so selecting a cat showed its food
   * in "bowls" — the dog's default — instead of cans. Keying the override
   * means it falls back to the species default the moment either changes,
   * with no effect to keep in sync.
   */
  const [unitOverride, setUnitOverride] = useState<{ key: string; id: string } | null>(null)
  const [saving, setSaving] = useState(false)

  // "log" records what happened; "schedule" (the Routine) plans what should.
  const [view, setView] = useState<"log" | "schedule">(initialKind === ROUTINE_VIEW ? "schedule" : "log")
  const [targetSheet, setTargetSheet] = useState(false)

  const unitKey = `${petId ?? ""}:${activeKind}`
  const unitId = unitOverride?.key === unitKey ? unitOverride.id : (spec.units[0]?.id ?? "")
  const setUnitId = (id: string) => setUnitOverride({ key: unitKey, id })
  const unit: CareUnit = unitById(pet?.species, activeKind, unitId || null)

  const todayStart = startOfToday()
  const todayEntries = entries.filter((e) => new Date(e.loggedAt).getTime() >= todayStart)

  /**
   * Progress per goal, not one aggregate.
   *
   * A pet on two medicines has two goals; summing them into "3 of 4 doses"
   * would say nothing about whether either was actually given. Which goal an
   * entry counts toward is `goalProgress`'s rule — the one Home's tiles use —
   * so an entry whose label matches no goal still counts toward the first,
   * instead of moving Home and leaving this screen at zero. Daily and weekly
   * goals are worked out apart, so a weekly goal never takes a daily one's
   * unmatched entries.
   */
  const doneByTarget = new Map<string, number>()
  for (const period of ["day", "week"] as const) {
    const goals = targets.filter((t) => t.period === period)
    goalProgress(
      todayEntries.map((e) => ({ type: e.kind, label: e.label ?? "", amount: e.amount ?? 0 })),
      goals.map((t) => ({ type: t.kind, name: t.label, target: t.targetAmount ?? 0 })),
    ).forEach((g, i) => doneByTarget.set(goals[i].id, g.done))
  }
  const progressFor = (t: CareTarget) => {
    const done = doneByTarget.get(t.id) ?? 0
    const goal = t.targetAmount ?? 0
    return {
      done,
      goal,
      pct: goal > 0 ? Math.min(100, Math.round((done / goal) * 100)) : 0,
      // Treats are a ceiling, everything else a floor.
      over: activeKind === "treat" && goal > 0 && done > goal,
    }
  }

  // The headline is the day's total across the kind, which is meaningful even
  // when no target is set.
  const todayTotal = todayEntries.reduce((s, e) => s + (e.amount ?? 0), 0)

  async function log(amt: number | null) {
    if (!petId) return
    if (amt == null || Number.isNaN(amt)) {
      toast.error("Enter an amount to log.")
      return
    }
    setSaving(true)
    const entryLabel = label.trim() || spec.defaultLabel
    const { error } = await addCareEntry({
      petId,
      kind: activeKind,
      label: entryLabel,
      amount: amt,
      unit: unit.id,
    })
    setSaving(false)
    if (error) {
      toast.error("Couldn't save", { description: error })
      return
    }
    // Names the animal, as the care reminder that led here already does
    // ("Breakfast for Lola"). A confirmation you cannot check is not one.
    toast.success(`${spec.label} logged for ${pet?.name ?? "your pet"}`, {
      description: `${amt} ${unit.label} · ${entryLabel}`,
    })
    setAmount("")
    setLabel("")
    refetch()
  }

  // A one-tap delete with no way back was the one permanent thing on this
  // screen. The entry goes at once and the delete waits out the Undo toast.
  const { isHidden, remove } = useUndoableRemove()
  const removeEntry = (e: CareEntry) =>
    remove(e.id, pet?.name ? `Removed from ${pet.name}` : "Entry removed", () => deleteCareEntry(e.id), refetch)

  // group all entries by day for the history list
  const groups: { label: string; items: CareEntry[] }[] = []
  for (const e of entries.filter((x) => !isHidden(x.id))) {
    const l = dayLabel(e.loggedAt)
    const last = groups[groups.length - 1]
    if (last && last.label === l) last.items.push(e)
    else groups.push({ label: l, items: [e] })
  }

  return (
    <>
        {/* Log vs plan */}
        <div className="mb-5">
          <SegmentedTabs
            label={`${pet.name}'s care`}
            active={view}
            onChange={setView}
            tabs={[
              { id: "log", label: "Log" },
              { id: "schedule", label: "Routine" },
            ]}
          />
        </div>

        {/* Tracker tabs — one per kind this species actually has. Scrollable
            because a dog has eight and a fish has two. */}
        <div className={`no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 ${view === "schedule" ? "hidden" : ""}`}>
          {kinds.map((k) => {
            const Icon = iconFor(k.kind)
            const on = activeKind === k.kind
            return (
              <ChoiceChip
                selected={on}
                key={k.kind}
                onClick={() => {
                  setKind(k.kind as CareEntryKind)
                  setAmount("")
                  setLabel("")
                }}
                className="flex-shrink-0"
              >
                <Icon className="h-4 w-4" /> {k.label}
              </ChoiceChip>
            )
          })}
        </div>

        {view === "schedule" ? (
          <ScheduleTab petId={petId} petName={pet?.name} species={pet?.species} />
        ) : (
          <>
          {/* Quick log — straight under the care-type chips. It was the sixth
              block down, under the day's total, the diet plan and the goals,
              and logging is what this screen is opened for. */}
          <section className="mb-8">
            <h2 className="mb-3 text-title text-foreground">Log {spec.label.toLowerCase()}</h2>
            {/* With more than one goal, say which one this is for. A tap fills
                the name, so the entry lands on that goal and not the first. */}
            {targets.length > 1 && (
              <div className="mb-2 flex flex-wrap gap-2" role="group" aria-label="Log toward">
                {targets.map((t) => (
                  <ChoiceChip
                    key={t.id}
                    selected={label.trim().toLowerCase() === t.label.trim().toLowerCase()}
                    onClick={() => setLabel(t.label)}
                  >
                    {t.label}
                  </ChoiceChip>
                ))}
              </div>
            )}
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={spec.placeholder}
              list={`targets-${activeKind}`}
              className="mb-2 w-full rounded-md border border-input bg-card px-3.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
            />
            {/* Existing targets as suggestions, so a logged entry lands on the
                goal it belongs to instead of near-missing it by a typo. */}
            <datalist id={`targets-${activeKind}`}>
              {targets.map((t) => (
                <option key={t.id} value={t.label} />
              ))}
            </datalist>

            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                step={unit.step}
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount"
                className="min-w-0 flex-1 rounded-md border border-input bg-card px-3.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
              />
              {/* Unit is a choice, not a constant: a dog's meal is bowls or
                  grams depending on the household, and both are correct. */}
              {spec.units.length > 1 ? (
                <select
                  value={unit.id}
                  onChange={(e) => setUnitId(e.target.value)}
                  aria-label="Unit"
                  className="flex-shrink-0 rounded-md border border-input bg-card px-2.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none"
                >
                  {spec.units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="flex-shrink-0 text-caption font-medium text-muted-foreground">{unit.label}</span>
              )}
              <Button
                onClick={() => log(amount ? parseFloat(amount) : null)}
                disabled={saving}
                className="flex-shrink-0"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Log
              </Button>
            </div>
            {unit.quick.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {unit.quick.map((q) => (
                  <Button variant="secondary" size="sm" key={q} onClick={() => log(q)} disabled={saving}>
                    + {q} {unit.label}
                  </Button>
                ))}
              </div>
            )}
          </section>

          {/* Today */}
          <section className="mb-6">
            <p className="text-meta text-muted-foreground">{`${spec.label} today · ${pet?.name}`}</p>
            <p className="font-headline text-display font-semibold tabular-nums text-foreground">
              {todayTotal}
              <span className="font-sans text-body font-normal text-muted-foreground">{` ${unit.label}`}</span>
            </p>
          </section>

          {/* Targets — a list, because medicines and treats come in more than
              one and a single row could only ever describe the first. */}
          <section className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-title text-foreground">{spec.targetLabel}</h2>
              <button
                onClick={() => setTargetSheet(true)}
                className="-my-2 flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4"
              >
                {spec.multi ? "Add" : targets.length ? "Edit" : "Set"}
              </button>
            </div>

            {targets.length === 0 ? (
              <button
                onClick={() => setTargetSheet(true)}
                className="w-full rounded-lg border border-border bg-card p-4 text-left text-body text-muted-foreground"
              >
                No daily goal set{spec.multi ? " — add one per item" : ""}.
              </button>
            ) : (
              <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
                {targets.map((t) => {
                  const pr = progressFor(t)
                  return (
                    <div key={t.id} className="py-3.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="min-w-0 truncate text-body text-foreground">{t.label}</p>
                        <p className={`flex-shrink-0 text-meta ${pr.over ? "text-foreground" : "text-muted-foreground"}`}>
                          {pr.done} / {pr.goal} {unitById(pet?.species, activeKind, t.unit ?? null).label}
                          {t.period === "week" ? " / wk" : ""}
                        </p>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all ${pr.over ? "bg-destructive" : "bg-foreground"}`}
                          style={{ width: `${pr.pct}%` }}
                        />
                      </div>
                      {pr.over && <p className="mt-1.5 text-caption font-medium text-foreground">Over the daily limit</p>}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Diet plan, as one collapsed row under the goals.
              It was a chip row on the Add Pet form, asked once at registration
              and never seen again. What a pet eats changes — a vet switches
              them to prescription food, an adult moves off puppy kibble — and
              the place an owner looks for that is the food tracker, not the
              form they filled in the day they signed up. */}
          {activeKind === "food" && <DietPlan pet={pet} />}

          {/* History */}
          <section>
            <h2 className="mb-3 text-title text-foreground">History</h2>
            {entriesLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : entries.length === 0 ? (
              <div className="rounded-lg border border-border bg-card p-7 text-center">
                {(() => { const I = iconFor(activeKind); return <I className="mx-auto h-7 w-7 text-foreground" /> })()}
                <p className="mt-2 text-body font-semibold text-foreground">No {spec.label.toLowerCase()} logged yet</p>
                <p className="text-meta text-muted-foreground">Log your first entry above.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {groups.map((g) => (
                  <div key={g.label}>
                    <p className="border-b border-border pb-2 text-meta text-muted-foreground">{g.label}</p>
                    <div className="divide-y divide-border">
                      {g.items.map((e) => (
                        <div
                          key={e.id}
                          className="flex items-center gap-4 py-3"
                        >
                          <span className="w-16 flex-shrink-0 text-meta tabular-nums text-muted-foreground">{timeLabel(e.loggedAt)}</span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-body font-semibold text-foreground">{e.label || spec.defaultLabel}</p>
                            {e.amount != null && (
                              <p className="text-meta text-muted-foreground">
                                {`${e.amount} ${unitById(pet?.species, activeKind, e.unit ?? null).label}`}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => removeEntry(e)}
                            aria-label="Remove entry"
                            className="-mr-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors active:bg-muted"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          </>
        )}

      {targetSheet && (
        <TargetSheet
          petId={petId}
          petName={pet.name}
          spec={spec}
          kind={activeKind}
          species={pet.species}
          existing={targets}
          onClose={() => setTargetSheet(false)}
          onSaved={() => {
            setTargetSheet(false)
            refetchTargets()
          }}
        />
      )}
    </>
  )
}

/**
 * Add or edit the goals for one care kind — as a LIST.
 *
 * It was one row at a time: type a name, save, reopen, type the next. For the
 * kinds that are inherently plural — three kinds of treat, four medications,
 * wet and dry food — that is the same form filled repeatedly, and the owner
 * never sees the set they are actually building.
 *
 * Every row is editable, blank rows can be appended, and one Save writes them
 * all. Removing a row deletes that target.
 */
function TargetSheet({
  petId,
  petName,
  spec,
  kind,
  species,
  existing,
  onClose,
  onSaved,
}: {
  petId: string
  /** Whose goals these are. A sheet that edits one animal's targets and does
   *  not say which is a confirmation the owner cannot check. */
  petName: string
  spec: CareKindSpec
  kind: CareEntryKind
  species?: Species
  existing: CareTarget[]
  onClose: () => void
  onSaved: () => void
}) {
  interface Row {
    /** Present when the row already exists in the database. */
    id?: string
    label: string
    amount: string
    unit: string
    period: "day" | "week"
  }

  const blank = (): Row => ({
    label: "",
    amount: "",
    unit: spec.units[0]?.id ?? "",
    period: "day",
  })

  const [rows, setRows] = useState<Row[]>(() => {
    const fromDb = existing.map((t) => ({
      id: t.id,
      label: t.label,
      amount: t.targetAmount != null ? String(t.targetAmount) : "",
      unit: t.unit ?? spec.units[0]?.id ?? "",
      period: t.period,
    }))
    // Single-kind targets edit in place; plural ones open with an empty row
    // ready so the common action — adding another — takes no extra tap.
    if (!spec.multi) return fromDb.length > 0 ? fromDb : [blank()]
    return fromDb.length > 0 ? [...fromDb, blank()] : [blank()]
  })

  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)

  const patch = (i: number, next: Partial<Row>) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...next } : r)))

  async function save() {
    // Blank rows are how "add another" works, so an untouched one is not an
    // error — it is simply nothing to save.
    const filled = rows.filter((r) => r.label.trim() !== "" || r.amount.trim() !== "")
    const incomplete = filled.find((r) => !r.label.trim() || !r.amount.trim())
    if (incomplete) {
      return toast.error("Each item needs a name and an amount.")
    }
    if (filled.length === 0) {
      onClose()
      return
    }

    // Two rows with the same name would collide on the database's unique index
    // and fail halfway through, leaving some saved and some not.
    const seen = new Set<string>()
    for (const r of filled) {
      const key = r.label.trim().toLowerCase()
      if (seen.has(key)) return toast.error(`"${r.label.trim()}" is listed twice.`)
      seen.add(key)
    }

    setSaving(true)
    let failed = 0
    for (const r of filled) {
      const { error } = await upsertCareTarget({
        petId,
        kind,
        label: r.label.trim(),
        targetAmount: parseFloat(r.amount),
        unit: r.unit,
        period: r.period,
      })
      if (error) failed += 1
    }
    setSaving(false)
    if (failed > 0) return toast.error(`${failed} daily goal${failed === 1 ? "" : "s"} couldn't be saved`)
    toast.success(
      filled.length === 1 ? `Daily goal saved for ${petName}` : `${filled.length} daily goals saved for ${petName}`,
    )
    onSaved()
  }

  async function removeRow(i: number) {
    const row = rows[i]
    // Never saved: drop it locally, nothing to delete.
    if (!row.id) {
      setRows((prev) => prev.filter((_, idx) => idx !== i))
      return
    }
    setRemoving(row.id)
    const { error } = await deleteCareTarget(row.id)
    setRemoving(null)
    if (error) return toast.error("Couldn't remove", { description: error })
    setRows((prev) => prev.filter((_, idx) => idx !== i))
    toast(`Removed from ${petName}`)
  }

  return (
    /* A Radix dialog, portalled to <body>: every screen in /app is wrapped in
       `animate-in fade-in`, which animates opacity and creates a stacking
       context, so a z-index set inside it cannot beat the tab bar outside it.
       Escape and a tap outside close it — not mid-save. */
    <DialogLayer
      open
      onOpenChange={(next) => {
        if (!next && !saving) onClose()
      }}
      overlayClassName="flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      className="relative max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-lg bg-card shadow-float p-5"
    >
          <div className="mb-1 flex items-center justify-between gap-3">
            {/* Names the animal, not just the kind: "Daily target" alone told a
                screen reader nothing in a three-pet household. */}
            <DialogTitle className="text-title font-semibold leading-normal text-foreground">
              {`${spec.targetLabel} · ${petName}`}
            </DialogTitle>
            <button
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {spec.multi && (
            <p className="mb-3 text-meta text-muted-foreground">
              Add one line per item — they are tracked separately.
            </p>
          )}

          <div className="flex flex-col gap-2.5">
            {rows.map((row, i) => (
              <div key={row.id ?? `new-${i}`} className="rounded-lg border border-border bg-background p-3">
                <div className="flex items-center gap-2">
                  <input
                    value={row.label}
                    onChange={(e) => patch(i, { label: e.target.value })}
                    placeholder={spec.placeholder}
                    className="min-w-0 flex-1 rounded-md border border-input bg-card px-3 py-2 text-body focus:border-foreground focus:outline-none"
                  />
                  {(spec.multi || rows.length > 1) && (
                    <button
                      onClick={() => removeRow(i)}
                      disabled={removing === row.id}
                      aria-label={`Remove ${row.label || "item"}`}
                      className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-destructive disabled:opacity-50"
                    >
                      {removing === row.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    step={unitById(species, kind, row.unit).step}
                    min="0"
                    value={row.amount}
                    onChange={(e) => patch(i, { amount: e.target.value })}
                    aria-label="Amount"
                    placeholder="Amount"
                    className="min-w-0 flex-1 rounded-md border border-input bg-card px-3 py-2 text-body focus:border-foreground focus:outline-none"
                  />
                  <select
                    value={row.unit}
                    onChange={(e) => patch(i, { unit: e.target.value })}
                    aria-label="Unit"
                    className="flex-shrink-0 rounded-md border border-input bg-card px-2 py-2 text-meta font-medium text-foreground focus:border-foreground focus:outline-none"
                  >
                    {spec.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={row.period}
                    onChange={(e) => patch(i, { period: e.target.value as "day" | "week" })}
                    aria-label="Per"
                    className="flex-shrink-0 rounded-md border border-input bg-card px-2 py-2 text-meta font-medium text-foreground focus:border-foreground focus:outline-none"
                  >
                    <option value="day">/ day</option>
                    <option value="week">/ week</option>
                  </select>
                </div>
              </div>
            ))}
          </div>

          {spec.multi && (
            <button
              onClick={() => setRows((prev) => [...prev, blank()])}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 min-h-11 rounded-full border border-dashed border-input text-meta font-semibold text-foreground"
            >
              <Plus className="h-3.5 w-3.5" /> Add another
            </button>
          )}

          <Button onClick={save} disabled={saving} className="mt-4 w-full">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </Button>
    </DialogLayer>
  )
}

/** What this pet eats, editable where food is tracked. */
function DietPlan({ pet }: { pet: Pet }) {
  const [open, setOpen] = useState(false)
  const [dietType, setDietType] = useState(pet.dietType ?? "")
  const [notes, setNotes] = useState(pet.dietNotes ?? "")
  const [saving, setSaving] = useState(false)

  const current = DIET_TYPES.find((d) => d.id === (pet.dietType ?? ""))

  async function save() {
    setSaving(true)
    const { error } = await updatePetDiet(pet.id, { dietType: dietType || null, dietNotes: notes || null })
    setSaving(false)
    if (error) return toast.error("Couldn't save", { description: error })
    toast.success(`${pet.name}'s diet updated`)
    setOpen(false)
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mb-8 flex min-h-11 w-full items-center gap-3 border-y border-border py-3 text-left transition-colors active:bg-muted"
      >
        <Utensils className="h-5 w-5 flex-shrink-0 text-foreground" />
        <span className="min-w-0 flex-1">
          <span className="block text-body font-semibold text-foreground">Diet plan</span>
          <span className="block truncate text-meta text-muted-foreground">
            {current ? `${current.label}${pet.dietNotes ? ` · ${pet.dietNotes}` : ""}` : "Not set — raw, dried, wet…"}
          </span>
        </span>
        <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
      </button>
    )
  }

  return (
    <div className="mb-8 rounded-lg card-raised p-4">
      <h3 className="mb-3 text-title text-foreground">Diet plan</h3>
      <div className="flex flex-wrap gap-1.5">
        {DIET_TYPES.map((d) => (
          <ChoiceChip
            selected={dietType === d.id}
            key={d.id}
            onClick={() => setDietType(dietType === d.id ? "" : d.id)}
            title={d.hint}
          >
            {d.label}
          </ChoiceChip>
        ))}
      </div>
      <input
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Brand, portion guidance, allergies to avoid…"
        className="mt-3 w-full rounded-md border border-input bg-card px-3.5 py-3 text-body text-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
      />
      <div className="mt-3 flex items-center gap-2">
        <Button onClick={save} disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
        </Button>
        <button onClick={() => setOpen(false)} className="min-h-11 px-3 text-meta font-semibold text-foreground">
          Cancel
        </button>
      </div>
    </div>
  )
}
