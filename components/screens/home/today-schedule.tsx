"use client"

import { useState } from "react"
import { CalendarClock, Check, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PetAvatar } from "@/components/screens/home/pet-avatar"
import {
  setCareTaskDone,
  taskRunsOn,
  groupHouseholdTasks,
  formatTime,
  type HouseholdTaskGroup,
  type Pet,
  type ScheduledCareTask,
  type ScheduledCareTaskResult,
} from "@/lib/data"

/**
 * Today's scheduled tasks, on the home screen — for the WHOLE household.
 *
 * It used to take one pet id, and Home gave it `pets[0]`, the oldest pet. 71%
 * of owners keep two or three animals, so for most of them this strip was
 * quietly showing a third or a half of the morning, with the rest — Lola's
 * thyroid tablet included — not merely unticked but absent.
 *
 * Shows only what is still outstanding: a plan you have already completed is
 * not information, and a list that never shrinks stops being read. Once
 * everything is ticked the strip collapses to a single line.
 *
 * Overdue is judged against the device clock. The server sweep makes the same
 * judgement in the owner's stored timezone, so a task that reads "overdue"
 * here is the one that raised the notification.
 *
 * EVERY COMPOSED STRING IN THIS FILE IS BUILT IN JS, NOT IN JSX. That is how
 * this project shipped "firstfine", "1 finewhose" and "Log Mochi'sactivities"
 * past a clean build five times, and the practice is right — but the reason
 * first recorded for it was wrong, and this is the corrected one (measured
 * 2026-08-23 against this repo's own toolchain; `scripts/jsx-space-drift.mjs`
 * has the bisection):
 *
 *   `{a} text`, all on ONE line, keeps its space in tsc AND in SWC. It is not
 *   true that SWC trims the whitespace around an expression. Two rules bite,
 *   and neither is that one:
 *
 *     1. JSX strips leading whitespace that spans a NEWLINE, so `{a}` ending a
 *        line and text beginning the next loses the space between them. This
 *        is ordinary JSX and is identical in tsc, SWC and Babel.
 *     2. SWC ONLY: a JSXText node containing an HTML ENTITY loses its leading
 *        whitespace even on the same line, where rule 1 does not apply and
 *        every quotable rule says it survives.
 *            `Log {name} activities & meals`    -> both keep the space
 *            `Log {name} activities &amp; meals` -> SWC drops it, tsc keeps it
 *        This one produced every defect actually observed here, because this
 *        codebase writes `&apos;` and `&amp;` in almost every sentence. `tsc
 *        --noEmit` emits the correct string, so nothing local can see it.
 *
 * A template literal is one expression and produces no JSXText node, so
 * neither rule can reach it. The mitigation was always sound; only the
 * explanation needed fixing.
 */

/** Groups shown before the strip starts counting instead of listing. */
const MAX_GROUPS = 4

/** Finished tasks that stay visible, ticked, so the day reads as progress
 *  without the list never shrinking. */
const MAX_DONE = 2

export function TodayScheduleStrip({
  pets,
  schedule,
  caption,
  onOpen,
  onOpenPet,
  setupName,
  onSetUp,
}: {
  pets: Pet[]
  /** The household's routine, read once by Home: Home also needs to know
   *  whether there is one, to decide how big the pet photos are. */
  schedule: ScheduledCareTaskResult
  /** The line under the heading; Home knows whose day this is. */
  caption?: string
  /** Open the trackers, from the heading's count. */
  onOpen?: () => void
  /** Open this pet's tracker. Given only the LABEL is a hit target for it —
   *  a tick that also navigated would throw you off Home every time you fed
   *  the dog. */
  onOpenPet?: (petId: string) => void
  /** Whose routine the empty state offers to set up. */
  setupName?: string
  /** Open the Routine view, from the empty state's button. */
  onSetUp?: () => void
}) {
  const { data: tasks, isLoading, error, refetch } = schedule
  const [busyId, setBusyId] = useState<string | null>(null)

  const now = new Date()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const todays = tasks.filter((t) => taskRunsOn(t, now))
  const multiPet = pets.length > 1

  const byId = new Map(pets.map((p) => [p.id, p]))

  const outstanding = todays.filter((t) => !t.doneToday)
  const done = todays.filter((t) => t.doneToday)
  const hasTasks = !isLoading && todays.length > 0

  /* The heading is here and not on Home because only this component knows
     whether there is a schedule to count. */
  const header = (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-title text-foreground">Today&apos;s Care</h2>
        {caption && <p className="truncate text-meta text-muted-foreground">{caption}</p>}
      </div>
      <button
        onClick={onOpen}
        className="-my-2 flex min-h-11 flex-shrink-0 items-center text-meta font-semibold text-foreground underline underline-offset-4"
      >
        {hasTasks ? `${done.length} of ${todays.length} done` : "Open care"}
      </button>
    </div>
  )

  /* No routine at all: one card that says what a routine is and sets one up.
     It used to be the heading's "Open trackers" link over three "Not yet"
     tiles — nothing that said a routine was possible. A routine that exists
     but has nothing today, or a read that failed, is not this case. */
  if (!isLoading && !error && tasks.length === 0) {
    return (
      <>
        {header}
        <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
          <CalendarClock className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h3 className="text-body font-semibold text-foreground">{`Set up ${setupName ?? "your pet"}'s routine`}</h3>
            <p className="text-meta text-muted-foreground">Meals, walks and meds, with reminders</p>
            {onSetUp && (
              <Button size="sm" onClick={onSetUp} className="mt-3">
                Set up routine
              </Button>
            )}
          </div>
        </div>
      </>
    )
  }

  if (!hasTasks) return header

  async function toggle(t: ScheduledCareTask) {
    setBusyId(t.id)
    const { error } = await setCareTaskDone(t.id, true)
    setBusyId(null)
    if (error) return toast.error("Couldn't update", { description: error })
    // A tick is a claim about ONE animal, so the confirmation says which — in
    // a household where that is a question worth answering.
    const pet = byId.get(t.petId)
    toast.success(multiPet && pet ? `${t.label} done · ${pet.name}` : `${t.label} done`)
    refetch()
  }

  if (outstanding.length === 0) {
    // Counts the household, but does not list it: naming three pets here is
    // the one place a wall of names buys nothing.
    return (
      <>
        {header}
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3.5">
          <DoneMark />
          <span className="text-body text-foreground">
            {`All ${todays.length} scheduled ${todays.length === 1 ? "task" : "tasks"} done today`}
          </span>
        </div>
      </>
    )
  }

  const groups = groupHouseholdTasks(outstanding, pets.map((p) => p.id), nowMinutes)
  const shown = groups.slice(0, MAX_GROUPS)
  // The overflow line keeps counting TASKS, as it always has — "+2 more"
  // meaning two things left to do, not two headers left to read.
  const remaining = outstanding.length - shown.reduce((n, g) => n + g.tasks.length, 0)

  /* A plain function, not a nested component: declaring one inside the render
     body gives it a new type on every render, so React unmounts and remounts
     the button and the tick loses focus mid-interaction. */
  const renderTick = (task: ScheduledCareTask) => {
    const pet = byId.get(task.petId)
    return (
      <button
        onClick={() => toggle(task)}
        disabled={busyId === task.id}
        /* Named per pet even in a one-pet home. Without it a screen reader in
           Isabella's household hears "Mark Breakfast done" three times with no
           way to tell them apart — a defect this fix would have CREATED. */
        aria-label={pet ? `Mark ${task.label} done for ${pet.name}` : `Mark ${task.label} done`}
        className="-m-2.5 flex h-11 w-11 flex-shrink-0 items-center justify-center"
      >
        {busyId === task.id ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <span className="h-6 w-6 rounded-full border border-input bg-card transition-colors hover:border-foreground" />
        )}
      </button>
    )
  }

  return (
    <>
      {header}
      <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
        {done.slice(-MAX_DONE).map((t) => {
          const pet = byId.get(t.petId)
          const when = t.scheduledAt ? formatTime(t.scheduledAt) : "All day"
          return (
            <div key={t.id} className="flex items-center gap-3 py-3">
              <DoneMark />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body text-muted-foreground">{t.label}</span>
                <span className="block truncate text-caption text-muted-foreground">
                  {multiPet && pet ? `${pet.name}, ${when}` : when}
                </span>
              </span>
              <span className="sr-only">Done</span>
            </div>
          )
        })}
        {shown.map((group) => (
          <div key={group.key}>
            {!multiPet || group.tasks.length === 1 ? (
              group.tasks.map((t) => (
                <SingleRow
                  key={t.id}
                  task={t}
                  pet={multiPet ? byId.get(t.petId) : undefined}
                  /* The row shows no name in a one-pet home, but the control
                     still knows whose tracker it opens. */
                  petName={byId.get(t.petId)?.name}
                  overdue={group.overdue}
                  tick={renderTick(t)}
                  onOpenPet={onOpenPet}
                />
              ))
            ) : (
              <GroupRows group={group} byId={byId} renderTick={renderTick} onOpenPet={onOpenPet} />
            )}
          </div>
        ))}
        {remaining > 0 && (
          <p className="py-3 text-caption text-muted-foreground">{`+${remaining} more in the routine`}</p>
        )}
      </div>
    </>
  )
}

function DoneMark() {
  return (
    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-foreground text-background">
      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
    </span>
  )
}

/** When it is due, and in words when that has passed. */
function DueLine({ time, overdue, name }: { time: string; overdue: boolean; name?: string }) {
  const text = [name, time].filter(Boolean).join(", ")
  return (
    <span className="block truncate text-caption text-muted-foreground">
      {text}
      {overdue && <span className="font-semibold text-destructive">{" · Overdue"}</span>}
    </span>
  )
}

/**
 * A task no other pet shares — and every task in a single-pet household.
 *
 * With `pet` undefined this is byte-for-byte the row this strip has always
 * rendered: clock, label, time, tick. 8 of 28 households see only this, and it
 * is the regression risk in the whole phase.
 */
function SingleRow({
  task,
  pet,
  petName,
  overdue,
  tick,
  onOpenPet,
}: {
  task: ScheduledCareTask
  /** Set only when the row should SHOW the pet — i.e. a multi-pet household. */
  pet?: Pet
  /** Always set when the pet is known, shown or not. */
  petName?: string
  overdue: boolean
  tick: React.ReactNode
  onOpenPet?: (petId: string) => void
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      {tick}
      <RowLabel text={task.label} petId={task.petId} petName={petName} onOpenPet={onOpenPet}>
        <DueLine
          name={pet?.name}
          time={task.scheduledAt ? formatTime(task.scheduledAt) : "All day"}
          overdue={overdue}
        />
      </RowLabel>
      {pet && <PetAvatar pet={pet} size={32} />}
    </div>
  )
}

/**
 * Two or more pets due the same thing at the same moment.
 *
 * The label is written once as a header and each animal gets its own row, so
 * the whole content of a row is the part that differs. Prefixing every row
 * with its pet instead would repeat the label — the part that is identical —
 * and bury the name.
 *
 * The tick stays one write per row. Collapsing a group into a single tick that
 * marks every pet was considered and rejected: setCareTaskDone also writes a
 * care_entries row when the task links a target, so a two-pet tick is two
 * multi-statement writes, and a half-failure leaves the screen unable to say
 * which cat was fed.
 */
function GroupRows({
  group,
  byId,
  renderTick,
  onOpenPet,
}: {
  group: HouseholdTaskGroup
  byId: Map<string, Pet>
  renderTick: (task: ScheduledCareTask) => React.ReactNode
  onOpenPet?: (petId: string) => void
}) {
  const time = group.scheduledAt ? formatTime(group.scheduledAt) : "All day"
  return (
    <>
      <div className="pb-1 pt-3">
        <span className="block truncate text-body text-foreground">{group.label}</span>
        <DueLine time={time} overdue={group.overdue} />
      </div>
      {group.tasks.map((task) => {
        const pet = byId.get(task.petId)
        return (
          <div key={task.id} className="flex items-center gap-3 py-2 last:pb-3">
            {renderTick(task)}
            <RowLabel
              text={pet?.name ?? task.label}
              petId={task.petId}
              petName={pet?.name}
              onOpenPet={onOpenPet}
            />
            {pet && <PetAvatar pet={pet} size={32} />}
          </div>
        )
      })}
    </>
  )
}

/**
 * The part of a row you can tap to open that pet.
 *
 * Deliberately a SEPARATE hit target from the tick beside it. Marking
 * Breakfast done and going to look at Lola's chart are different intentions,
 * and a row where either tap navigated would throw you off Home every morning.
 *
 * Falls back to plain text when there is nowhere to go, so a control that
 * cannot act never exists.
 */
function RowLabel({
  text,
  petId,
  petName,
  onOpenPet,
  children,
}: {
  text: string
  petId: string
  petName?: string
  onOpenPet?: (petId: string) => void
  /** The second line, inside the same hit target. */
  children?: React.ReactNode
}) {
  const className = "min-w-0 flex-1 text-left"
  const label = <span className="block truncate text-body text-foreground">{text}</span>
  if (!onOpenPet)
    return (
      <span className={className}>
        {label}
        {children}
      </span>
    )
  return (
    <button
      onClick={() => onOpenPet(petId)}
      aria-label={petName ? `Open ${petName}'s tracker` : `Open ${text} in the tracker`}
      className={className}
    >
      {label}
      {children}
    </button>
  )
}
