"use client"

import { Button } from "@/components/ui/button"
import { ChoiceChip } from "@/components/ui/choice-chip"
import { useEffect, useRef, useState } from "react"
import type { Species } from "@/lib/data"
import { COURSE_PRESETS, DURATION_PRESETS } from "@/lib/data/care-catalog"
import { toast } from "sonner"
import { Clock, Plus, Trash2, Check, Pencil, Loader2 } from "lucide-react"
import {
  useCareTasks,
  addCareTask,
  updateCareTask,
  deleteCareTask,
  setCareTaskDone,
  describeDays,
  formatTime,
  taskRunsOn,
  minutesOfDay,
  DAY_LABELS,
  type CareTaskKind,
  useCareTargets,
  type ScheduledCareTask,
} from "@/lib/data"
/* Calendar arithmetic — a date in, a date out, never displayed as an instant.
 * These two were already right (UTC-keyed on both sides is the correct idiom
 * for it); what they were not was SHARED, so the rule now comes from the one
 * module that states it. `addCalendarDays` is UTC-keyed internally for the same
 * reason these were. */
import { addCalendarDays, calendarDaysBetween } from "@/lib/dates"

const KINDS: { value: CareTaskKind; label: string }[] = [
  { value: "meal", label: "Meal" },
  { value: "medication", label: "Medication" },
  { value: "walk", label: "Walk" },
  { value: "water", label: "Water" },
  { value: "grooming", label: "Grooming" },
  { value: "other", label: "Other" },
]

interface Draft {
  id?: string
  label: string
  kind: CareTaskKind
  scheduledAt: string
  days: number[]
  remind: number
  /** 'daily' = time of day + weekdays. 'interval' = every N days. */
  recurrence: "daily" | "interval"
  intervalDays: number
  /** ISO date the interval counts from. */
  nextDueOn: string
  /** Days the course runs; null = ongoing. */
  durationDays: number | null
  dose: string
  /** Which specific food / treat / medicine this task is for. */
  targetId: string
  /** How much ticking it logs against that target. */
  logAmount: string
}

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/**
 * A genuinely blank draft.
 *
 * It opened pre-filled with kind "walk" at 17:00 — an invented routine the
 * owner had to notice and undo, and wrong for most animals: a cat does not
 * get walked, and 5pm is a number nobody chose. Anything pre-filled here
 * quietly becomes the default schedule for people who tap Save.
 *
 * Time is blank, which the field already labels as "all day".
 */
const EMPTY: Draft = {
  label: "",
  kind: "other",
  scheduledAt: "",
  days: [],
  remind: 0,
  recurrence: "daily",
  intervalDays: 30,
  nextDueOn: "",
  durationDays: null,
  dose: "",
  targetId: "",
  logAmount: "",
}

/**
 * The routine for a pet: what is scheduled, and when.
 *
 * A task is an intention that recurs; ticking it writes one row per day, so
 * editing tomorrow's plan never rewrites what was true yesterday. Overdue is
 * computed against the device clock — the same judgement the server sweep
 * makes in the owner's timezone, so the two agree.
 */
export function ScheduleTab({
  petId,
  petName,
  species,
}: {
  petId?: string
  petName?: string
  /** Decides which task kinds are offered — a fish has no walks. */
  species?: Species | null
}) {
  const { data: tasks, isLoading, refetch } = useCareTasks(petId)
  // Targets are what a task can point at — the specific kibble, chew or tablet.
  const { data: targets } = useCareTargets(petId)
  const [draft, setDraft] = useState<Draft | null>(null)
  /* The editor opens at the top of the list, and is brought into view: it
     used to open under every task, so editing the first one in a long
     routine left the form off screen. */
  const editorRef = useRef<HTMLDivElement>(null)
  const editorOpen = draft !== null
  const editingId = draft?.id
  useEffect(() => {
    if (editorOpen) editorRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [editorOpen, editingId])
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const today = new Date()
  const nowMinutes = today.getHours() * 60 + today.getMinutes()
  const todays = tasks.filter((t) => taskRunsOn(t, today))
  const doneCount = todays.filter((t) => t.doneToday).length

  const isOverdue = (t: ScheduledCareTask) => {
    if (t.doneToday || !t.scheduledAt) return false
    const due = minutesOfDay(t.scheduledAt)
    return due != null && nowMinutes > due
  }

  async function save() {
    if (!draft || !petId) return
    if (!draft.label.trim()) return toast.error("Give the task a name.")
    setSaving(true)
    const interval = draft.recurrence === "interval"
    const start = draft.nextDueOn || todayIso()
    // ends_on is derived from the duration the owner picked, because "six
    // months" is what they say and a date arithmetic is what the sweep needs.
    const ends =
      interval && draft.durationDays != null ? addCalendarDays(start, draft.durationDays) : null

    const payload = {
      label: draft.label.trim(),
      kind: draft.kind,
      // An interval task is due on a date, not at a time; keeping a time here
      // would make the sweep treat it as a daily task too.
      scheduledAt: interval ? null : draft.scheduledAt || null,
      daysOfWeek: interval ? [] : draft.days,
      remindMinutesBefore: draft.remind,
      recurrence: draft.recurrence,
      intervalDays: interval ? draft.intervalDays : null,
      nextDueOn: interval ? start : null,
      startsOn: interval ? start : null,
      endsOn: ends,
      dose: draft.dose.trim() || null,
      targetId: draft.targetId || null,
      logAmount: draft.targetId && draft.logAmount ? parseFloat(draft.logAmount) : null,
    }
    const { error } = draft.id
      ? await updateCareTask(draft.id, payload)
      : await addCareTask({ petId, ...payload })
    setSaving(false)
    if (error) return toast.error("Couldn't save", { description: error })
    // petName is already a prop of this component; it was simply not used.
    toast.success(
      draft.id
        ? `${petName ? `${petName}'s task updated` : "Task updated"}`
        : `${petName ? `Added to ${petName}'s routine` : "Added to the routine"}`,
    )
    setDraft(null)
    refetch()
  }

  async function toggle(t: ScheduledCareTask) {
    setBusyId(t.id)
    const { error } = await setCareTaskDone(t.id, !t.doneToday)
    setBusyId(null)
    if (error) return toast.error("Couldn't update", { description: error })
    refetch()
  }

  async function remove(t: ScheduledCareTask) {
    const { error } = await deleteCareTask(t.id)
    if (error) return toast.error("Couldn't remove", { description: error })
    toast(petName ? `Removed from ${petName}` : "Task removed")
    refetch()
  }

  if (!petId) {
    return <p className="py-10 text-center text-meta text-muted-foreground">Add a pet to build a schedule.</p>
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Today's progress */}
      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="text-title text-foreground">Today&apos;s routine</h2>
          <span className="text-meta text-muted-foreground">
            {doneCount}/{todays.length}{" "}
            done
          </span>
        </div>
        {todays.length > 0 && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-foreground transition-all"
              style={{ width: `${todays.length ? (doneCount / todays.length) * 100 : 0}%` }}
            />
          </div>
        )}
      </div>

      {/* Editor */}
      {draft && (
        <div ref={editorRef} className="scroll-mt-24 rounded-lg card-raised p-4">
          <p className="font-headline text-title font-semibold text-foreground">{draft.id ? "Edit task" : "New task"}</p>

          <label className="mt-4 block text-meta font-semibold text-foreground">Name</label>
          <input
            value={draft.label}
            onChange={(e) => setDraft({ ...draft, label: e.target.value })}
            placeholder="Evening walk"
            className="mt-1 w-full rounded-md border border-input bg-card px-3 py-2.5 text-body outline-none focus:border-foreground"
          />

          <label className="mt-4 block text-meta font-semibold text-foreground">Type</label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <ChoiceChip
                selected={draft.kind === k.value}
                key={k.value}
                onClick={() => setDraft({ ...draft, kind: k.value })}
              >
                {k.label}
              </ChoiceChip>
            ))}
          </div>

          {/* How it repeats. A weekday pattern cannot say "every 6 months",
              which is exactly the shape a heartworm or flea course takes, so
              the two modes are chosen explicitly rather than inferred. */}
          {/* Which item this is for.
              This is what makes "two meals of different food" expressible: the
              task points at a specific target, and ticking it advances that
              target rather than a single undifferentiated "food". */}
          {targets.length > 0 && (
            <>
              <label className="mt-4 block text-meta font-semibold text-foreground">
                For which item? <span className="font-normal">(optional)</span>
              </label>
              <select
                value={draft.targetId}
                onChange={(e) => setDraft({ ...draft, targetId: e.target.value })}
                className="mt-1 w-full rounded-md border border-input bg-card px-3 py-2.5 text-body text-foreground outline-none focus:border-foreground"
              >
                <option value="">Just a reminder — don&apos;t log anything</option>
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.targetAmount} {t.unit ?? ""} / {t.period})
                  </option>
                ))}
              </select>

              {draft.targetId && (
                <>
                  <label className="mt-4 block text-meta font-semibold text-foreground">
                    Log how much when ticked?
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.25"
                    value={draft.logAmount}
                    onChange={(e) => setDraft({ ...draft, logAmount: e.target.value })}
                    placeholder={`e.g. 1 ${targets.find((t) => t.id === draft.targetId)?.unit ?? ""}`}
                    className="mt-1 w-full rounded-md border border-input bg-card px-3 py-2.5 text-body outline-none focus:border-foreground"
                  />
                </>
              )}
            </>
          )}

          <label className="mt-4 block text-meta font-semibold text-foreground">Schedule</label>
          <div className="mt-1.5 flex rounded-full border border-border bg-background p-1">
            {([
              { id: "daily", label: "Time of day" },
              { id: "interval", label: "Every N days" },
            ] as const).map((m) => (
              <button
                key={m.id}
                onClick={() => setDraft({ ...draft, recurrence: m.id })}
                className={`flex-1 rounded-full py-2 text-meta font-semibold transition-colors ${
                  draft.recurrence === m.id ? "bg-foreground text-background" : "text-muted-foreground"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {draft.recurrence === "interval" && (
            <>
              <label className="mt-4 block text-meta font-semibold text-foreground">How often</label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {COURSE_PRESETS.map((c) => (
                  <ChoiceChip
                    selected={draft.intervalDays === c.intervalDays}
                    key={c.intervalDays}
                    onClick={() => setDraft({ ...draft, intervalDays: c.intervalDays })}
                  >
                    {c.label}
                  </ChoiceChip>
                ))}
              </div>

              <label className="mt-4 block text-meta font-semibold text-foreground">First dose</label>
              <input
                type="date"
                value={draft.nextDueOn || todayIso()}
                onChange={(e) => setDraft({ ...draft, nextDueOn: e.target.value })}
                className="mt-1 w-full rounded-md border border-input bg-card px-3 py-2.5 text-body outline-none focus:border-foreground"
              />

              <label className="mt-4 block text-meta font-semibold text-foreground">
                For how long <span className="font-normal">(the course retires itself)</span>
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {DURATION_PRESETS.map((d) => (
                  <ChoiceChip
                    selected={draft.durationDays === d.days}
                    key={d.label}
                    onClick={() => setDraft({ ...draft, durationDays: d.days })}
                  >
                    {d.label}
                  </ChoiceChip>
                ))}
              </div>

              <label className="mt-4 block text-meta font-semibold text-foreground">
                Dose <span className="font-normal">(optional)</span>
              </label>
              <input
                value={draft.dose}
                onChange={(e) => setDraft({ ...draft, dose: e.target.value })}
                placeholder="1 tablet, 0.5 ml…"
                className="mt-1 w-full rounded-md border border-input bg-card px-3 py-2.5 text-body outline-none focus:border-foreground"
              />
            </>
          )}

          {draft.recurrence === "daily" && (
            <>
          <label className="mt-4 block text-meta font-semibold text-foreground">
            Time <span className="font-normal">(leave empty for all day)</span>
          </label>
          <input
            type="time"
            value={draft.scheduledAt}
            onChange={(e) => setDraft({ ...draft, scheduledAt: e.target.value })}
            className="mt-1 w-full rounded-md border border-input bg-card px-3 py-2.5 text-body outline-none focus:border-foreground"
          />

          <label className="mt-4 block text-meta font-semibold text-foreground">
            Repeats <span className="font-normal">(none selected = every day)</span>
          </label>
          <div className="mt-1 flex gap-1.5">
            {DAY_LABELS.map((d, i) => {
              const on = draft.days.includes(i)
              return (
                <button
                  key={d}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      days: on ? draft.days.filter((x) => x !== i) : [...draft.days, i],
                    })
                  }
                  aria-pressed={on}
                  className={`h-10 flex-1 rounded-full border text-meta font-semibold transition-colors ${
                    on ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground"
                  }`}
                >
                  {d[0]}
                </button>
              )
            })}
          </div>
            </>
          )}

          <label className="mt-4 block text-meta font-semibold text-foreground">Remind me</label>
          <div className="mt-1 flex gap-1.5">
            {[0, 15, 30, 60].map((m) => (
              <ChoiceChip
                selected={draft.remind === m}
                key={m}
                onClick={() => setDraft({ ...draft, remind: m })}
                className="flex-1"
              >
                {m === 0 ? "On time" : `${m}m early`}
              </ChoiceChip>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <Button variant="secondary" onClick={() => setDraft(null)} disabled={saving} className="flex-1">
              Cancel
            </Button>
            <Button onClick={save} disabled={saving} className="flex-1">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
            </Button>
          </div>
        </div>
      )}
      {/* The plan */}
      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <Clock className="mx-auto h-7 w-7 text-muted-foreground" />
          <p className="mt-2 text-body font-semibold text-foreground">No routine yet</p>
          <p className="mt-1 text-meta text-muted-foreground">
            Add a walk, a meal or a medication with a time, and {petName ?? "your pet"}&apos;s routine will show on Home —
            with a reminder when it&apos;s due.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
          {tasks.map((t) => {
            const overdue = isOverdue(t)
            const runsToday = taskRunsOn(t, today)
            return (
              <div
                key={t.id}
                className={`flex items-center gap-3 py-3 ${!t.isActive ? "opacity-50" : ""}`}
              >
                <button
                  onClick={() => toggle(t)}
                  disabled={busyId === t.id || !runsToday}
                  aria-label={t.doneToday ? `Mark ${t.label} not done` : `Mark ${t.label} done`}
                  className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border transition-colors ${
                    t.doneToday
                      ? "border-foreground bg-foreground text-background"
                      : "border-input bg-card text-transparent"
                  } ${!runsToday ? "cursor-not-allowed" : ""}`}
                >
                  {busyId === t.id ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  ) : (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-body ${
                      t.doneToday ? "text-muted-foreground" : "text-foreground"
                    }`}
                  >
                    {t.label}
                  </p>
                  <p className="truncate text-meta text-muted-foreground">
                    {t.scheduledAt ? formatTime(t.scheduledAt) : "All day"} · {describeDays(t.daysOfWeek)}
                    {t.remindMinutesBefore > 0 ? ` · ${t.remindMinutesBefore}m before` : ""}
                    {overdue && <span className="font-semibold text-destructive">{" · overdue"}</span>}
                  </p>
                </div>

                <button
                  onClick={() =>
                    setDraft({
                      id: t.id,
                      label: t.label,
                      kind: t.kind,
                      scheduledAt: t.scheduledAt ?? "",
                      days: t.daysOfWeek,
                      remind: t.remindMinutesBefore,
                      recurrence: t.recurrence,
                      intervalDays: t.intervalDays ?? 30,
                      nextDueOn: t.nextDueOn ?? "",
                      // Recovered from the stored bounds rather than kept
                      // separately, so editing shows the course as saved.
                      durationDays:
                        t.startsOn && t.endsOn
                          ? calendarDaysBetween(t.startsOn, t.endsOn)
                          : null,
                      dose: t.dose ?? "",
                      targetId: t.targetId ?? "",
                      logAmount: t.logAmount != null ? String(t.logAmount) : "",
                    })
                  }
                  className="p-2 text-muted-foreground"
                  aria-label={`Edit ${t.label}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => remove(t)} className="p-2 text-muted-foreground" aria-label={`Remove ${t.label}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )
          })}
        </div>
      )}

      <Button onClick={() => setDraft({ ...EMPTY })} className="w-full">
        <Plus className="h-4 w-4" /> Add to routine
      </Button>

    </div>
  )
}
