"use client"

import { use, useCallback, useEffect, useState } from "react"
import {
  AlertTriangle,
  Dog,
  Cat,
  PawPrint,
  Phone,
  Clock,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  Ban,
  WifiOff,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  fetchEmergencyDirectory,
  isCaution,
  likelyHomeCount,
  orderFloorsForResponders,
  type EmergencyDirectory,
  type EmergencyPet,
} from "@/lib/data/emergency"
import { nextEmergencyState, type EmergencyViewState } from "@/lib/data/emergency-state"

/** How often to re-check the token, so a revoked link dies while it's open. */
const RECHECK_MS = 60_000

export default function EmergencyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params)

  const [view, setView] = useState<EmergencyViewState<EmergencyDirectory>>({
    data: null,
    stale: false,
    denied: false,
    lastOk: null,
  })
  // False until the first check settles, so "Couldn't connect" never flashes before it.
  const [checked, setChecked] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [remaining, setRemaining] = useState(0)
  // Null until the responder touches a floor: until then the caution floors are the open ones.
  const [openFloors, setOpenFloors] = useState<Set<number> | null>(null)
  const [disclaimerOpen, setDisclaimerOpen] = useState(false)

  const load = useCallback(async () => {
    const res = await fetchEmergencyDirectory(code)
    setView((prev) => nextEmergencyState(prev, res, Date.now()))
    if (res.kind === "valid") {
      setRemaining(Math.max(0, Math.floor((new Date(res.data.expiresAt).getTime() - Date.now()) / 1000)))
    }
    setChecked(true)
  }, [code])

  useEffect(() => {
    void load()
  }, [load])

  const { data, stale, denied, lastOk } = view
  const hasData = data !== null

  // The countdown is derived from the token's real expires_at, not a fixed
  // client-side 4-hour timer. Re-validating on an interval means a manager who
  // revokes the token cuts off a session that's already open.
  useEffect(() => {
    if (!hasData) return
    const tick = setInterval(() => {
      setRemaining((s) => {
        if (s <= 1) {
          setView({ data: null, stale: false, denied: true, lastOk: null })
          return 0
        }
        return s - 1
      })
    }, 1000)
    const recheck = setInterval(() => void load(), RECHECK_MS)
    return () => {
      clearInterval(tick)
      clearInterval(recheck)
    }
  }, [hasData, load])

  async function retry() {
    setRetrying(true)
    await load()
    setRetrying(false)
  }

  if (!checked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (denied) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center">
            <Ban className="h-6 w-6 text-destructive" />
          </span>
          <h1 className="mt-4 text-heading text-foreground">Access ended</h1>
          <p className="mt-2 text-meta text-muted-foreground">
            This emergency link has expired or been revoked. Scan the placard again, or contact building management for
            a new one.
          </p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center">
            <WifiOff className="h-6 w-6 text-foreground" />
          </span>
          <h1 className="mt-4 text-heading text-foreground">Couldn&apos;t connect</h1>
          <p className="mt-2 text-meta text-muted-foreground">
            Check your signal and try again. This link may still be good.
          </p>
          <Button onClick={() => void retry()} loading={retrying} className="mt-5 px-6">
            Retry
          </Button>
        </div>
      </div>
    )
  }

  const hh = Math.floor(remaining / 3600)
  const mm = Math.floor((remaining % 3600) / 60)
  const ss = remaining % 60
  const clock = `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`
  const urgent = remaining < 15 * 60

  const floors = orderFloorsForResponders(data.floors)
  const allPets = floors.flatMap((f) => f.units.flatMap((u) => u.pets))
  const homeCount = likelyHomeCount(allPets)
  const cautionCount = allPets.filter((p) => isCaution(p.notes)).length
  const cautionFloors = floors.filter((f) => f.units.some((u) => u.pets.some((p) => isCaution(p.notes))))
  const open = openFloors ?? new Set(cautionFloors.map((f) => f.floor))
  const allOpen = floors.length > 0 && floors.every((f) => open.has(f.floor))

  function toggleFloor(n: number) {
    const next = new Set(open)
    if (next.has(n)) next.delete(n)
    else next.add(n)
    setOpenFloors(next)
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 pt-safe backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 flex-shrink-0 text-destructive" />
              <p className="truncate text-body font-semibold text-destructive">Emergency pet info</p>
            </div>
          </div>
          <div
            className={`flex flex-shrink-0 items-center gap-2 rounded-full border bg-card px-3 py-1.5 ${
              urgent ? "border-destructive" : "border-border"
            }`}
          >
            <Clock className={`h-4 w-4 ${urgent ? "text-destructive" : "text-muted-foreground"}`} />
            <span
              className="text-meta font-semibold tabular-nums text-foreground"
            >
              {clock}
            </span>
          </div>
        </div>
      </header>

      {stale && lastOk !== null && (
        <div role="status" className="mx-auto mt-4 flex w-[calc(100%-2rem)] max-w-2xl items-center justify-between gap-3 rounded-lg border border-border bg-card py-2 pl-4 pr-1">
          <p className="text-meta text-foreground">
            Couldn&apos;t refresh. Showing data from {new Date(lastOk).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.
          </p>
          <button
            onClick={() => void retry()}
            disabled={retrying}
            className="min-h-11 flex-shrink-0 rounded-md px-3 text-meta font-semibold text-foreground underline disabled:opacity-60"
          >
            Retry
          </button>
        </div>
      )}

      <main className="mx-auto w-full max-w-2xl px-4 pb-10">
        <section className="mb-5 mt-6">
          <h1 className="text-display text-foreground">{data.building.name}</h1>
          {data.building.address && (
            <p className="mt-1 text-body text-muted-foreground">{data.building.address}</p>
          )}
        </section>

        <section className="mb-3">
          <p className="text-title text-foreground">
            &asymp; {homeCount} pet{homeCount !== 1 ? "s" : ""} likely home &middot;{" "}
            <span className={cautionCount > 0 ? "text-destructive" : undefined}>
              {cautionCount} need{cautionCount === 1 ? "s" : ""} caution
            </span>
          </p>
        </section>

        <section className="mb-4">
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border">
            <Tally value={data.totals.total} label="Total pets" />
            <Tally value={data.totals.dogs} label="Dogs" />
            <Tally value={data.totals.cats} label="Cats" />
          </div>
        </section>

        <section className="mb-6">
          <div className="flex gap-3 rounded-lg border border-border bg-card p-4">
            <Info className="h-5 w-5 flex-shrink-0 text-destructive" />
            <p className="text-meta text-foreground">
              Supplementary information only.
              {disclaimerOpen ? (
                <>
                  {" "}
                  Not a life-safety system. Pet presence is based on last known status and may not reflect reality.
                  Always follow standard fire and rescue protocols.
                </>
              ) : (
                <>
                  {" "}
                  <button
                    type="button"
                    onClick={() => setDisclaimerOpen(true)}
                    aria-expanded={false}
                    className="-my-3 inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4"
                  >
                    More
                  </button>
                </>
              )}
            </p>
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-title text-foreground">Floor-by-floor pet presence</h2>
            {floors.length > 0 && (
              <button
                type="button"
                onClick={() => setOpenFloors(allOpen ? new Set() : new Set(floors.map((f) => f.floor)))}
                className="min-h-11 flex-shrink-0 rounded-md px-2 text-meta font-semibold text-foreground underline underline-offset-4"
              >
                {allOpen ? "Collapse all" : "Expand all"}
              </button>
            )}
          </div>

          {floors.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-8 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                <PawPrint className="h-6 w-6 text-muted-foreground" />
              </span>
              <h3 className="mt-4 text-body font-semibold text-foreground">No pets registered</h3>
              <p className="mx-auto mt-1 max-w-[22rem] text-meta text-muted-foreground">
                No pets are on record for this building yet.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {floors.map((floor) => {
                const pets = floor.units.flatMap((u) => u.pets)
                const isOpen = open.has(floor.floor)
                const hasCaution = pets.some((p) => isCaution(p.notes))

                return (
                  <div key={floor.floor}>
                    <button
                      onClick={() => toggleFloor(floor.floor)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-3 px-4 py-4 text-left active:bg-muted"
                    >
                      <span className="flex-1">
                        <span className="block text-body font-semibold text-foreground">Floor {floor.floor}</span>
                        <span className="block text-meta text-muted-foreground">
                          {pets.length} pet{pets.length !== 1 ? "s" : ""} &middot; {floor.units.length} unit
                          {floor.units.length !== 1 ? "s" : ""}
                        </span>
                      </span>
                      {hasCaution && (
                        <Badge variant="danger" dot className="text-caption">CAUTION</Badge>
                      )}
                      {isOpen ? (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-2">
                        {floor.units.map((unit) => (
                          <div key={unit.unit} className="border-t border-border pt-3">
                            <p className="text-meta font-semibold text-muted-foreground">UNIT {unit.unit}</p>
                            {unit.pets.map((pet) => (
                              <PetRow key={`${unit.unit}-${pet.name}`} pet={pet} />
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <p className="mt-6 text-center text-caption text-muted-foreground">
          Pet10x Emergency Access &middot; Park10x Services Inc.
        </p>
      </main>
    </div>
  )
}

function Tally({ value, label }: { value: number; label: string }) {
  return (
    <div className="bg-card px-4 py-3.5">
      <p className="text-caption text-muted-foreground">{label}</p>
      <p className="mt-1 font-headline text-heading font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  )
}

function PetRow({ pet }: { pet: EmergencyPet }) {
  const caution = isCaution(pet.notes)
  const Icon = pet.species === "dog" ? Dog : pet.species === "cat" ? Cat : PawPrint

  return (
    <div className={`py-3 ${caution ? "border-l-4 border-destructive pl-3" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Icon className="h-5 w-5 text-foreground" />
        <span className="text-body font-semibold text-foreground">{pet.name}</span>
        {caution && <Badge variant="danger">CAUTION</Badge>}
        {/* Presence, per the pet's own status — an away pet may not be in the unit. */}
        {!pet.present && (
          <Badge>
            {pet.status === "at_vet" ? "AT VET" : pet.status === "vacation" ? "AWAY" : "NOT HOME"}
          </Badge>
        )}
      </div>

      {pet.notes && (
        <p className={`mt-1 text-meta ${caution ? "text-foreground" : "text-muted-foreground"}`}>
          {pet.notes}
        </p>
      )}

      {pet.emergency && (
        <a
          href={`tel:${pet.emergency}`}
          className="mt-1 inline-flex min-h-11 items-center gap-2 text-meta font-semibold text-foreground underline underline-offset-4"
        >
          <Phone className="h-4 w-4" />
          {pet.emergency}
        </a>
      )}
    </div>
  )
}
