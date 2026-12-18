"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useEffect, useRef } from "react"
import { useAuth } from "@/lib/auth-context"
import { usePets, useNotifications, useMyBuildingLink, useSelectedPet } from "@/lib/data"
import { useMyCases } from "@/lib/data/live"
import { useAiSuggestions } from "@/lib/ai/client"
import { SuggestionCard } from "@/components/ai/suggestion-card"
import { TodayCareTiles } from "@/components/screens/home/today-care-tiles"
import { TodayScheduleStrip } from "@/components/screens/home/today-schedule"
import { PetChips } from "@/components/screens/home/pet-chips"
import { MissingInfoCard } from "@/components/screens/home/missing-info-card"
import { CaseCard } from "@/components/screens/home/case-card"
import { BellButton } from "@/components/bell-button"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { Skeleton } from "@/components/ui/skeleton"
import { Building2, ChevronRight, Clock, Plus } from "lucide-react"
import Image from "next/image"
import { canOptimize } from "@/lib/image-src"

const STATUS_CONFIG = {
  home: { label: "Home", pill: "success" },
  away: { label: "Away", pill: "idle" },
  "at-vet": { label: "At Vet", pill: "info" },
  vacation: { label: "On Vacation", pill: "brand" },
} as const

/**
 * Four across, each with its own object from the brand set.
 *
 * Every tile opens a real screen; there is no "coming soon" state, because a
 * label with no destination is a claim. Building Rules opens that building's
 * actual requirements and the house rules its manager published, so no sentence
 * about any building's pet policy is written anywhere in this file.
 *
 * `needsBuilding` hides a tile for someone with no approved link, because the
 * screen it opens has nothing to show them. `phoneOnly` is Report: from `md` up
 * it is a button in the bar, and two routes to one screen would only add noise.
 */
const QUICK_ACTIONS: {
  image: string
  label: string
  screen: string
  tab?: string
  needsBuilding?: true
  phoneOnly?: true
}[] = [
  { image: "/site/desk-0.webp", label: "Building Rules", screen: "building-rules", needsBuilding: true },
  { image: "/site/desk-2.webp", label: "Pet Events", screen: "community", tab: "events" },
  { image: "/site/role2.webp", label: "Shop", screen: "shop" },
  { image: "/site/desk-3.webp", label: "Report", screen: "report", phoneOnly: true },
]

/* Keyed on notification severity — Recent Activity is the newest three rows of
   the same notifications Alerts shows, not a separate feed. */
const ALERT_DOT = {
  warning: "bg-warning",
  error: "bg-destructive",
  info: "bg-info",
  success: "bg-success",
} as const

interface HomeScreenProps {
  /* Third argument is the pet to open the tracker ON. `id` is already the care
     kind for `pet-care`, so a schedule row needs its own slot to say "Lola". */
  onNavigate?: (screen: string, id?: string, petId?: string, tab?: string) => void
}

export function HomeScreen({ onNavigate }: HomeScreenProps) {
  const { user } = useAuth()
  const { data: pets, isLoading: petsLoading } = usePets()
  /* One read of the shared notification store feeds both the bell and Recent
     Activity. That block used to read `useHomeAlerts()`, a stub that returned
     [] — so it had never rendered for anybody. */
  /* No forced re-read on mount: the store's `ensure()` loads it once per
     session, and the window regaining focus refreshes it. Re-reading on every
     landing fetched the inbox a second time on each visit to Home. */
  const { data: notifications } = useNotifications()
  const alerts = notifications.slice(0, 3)
  const { data: buildingLink, isLoading: linkLoading } = useMyBuildingLink()
  // Alerts is no longer a tab (the assistant took the slot), so the unread
  // count has to surface here or it is invisible until you open the screen.
  const unreadCount = notifications.filter((n) => !n.read).length
  const suggestions = useAiSuggestions()
  const greeting = getGreeting()
  const cases = useMyCases()
  /* Which pet the GOALS are about — chosen, remembered, and shared with the
     Trackers screen. Never just the first pet in the list: that was simply the
     oldest animal, and in 71% of households it silently spoke for the others. */
  const { pet: selectedPet, select: selectPet } = useSelectedPet()
  const singlePet = pets.length === 1
  const linked = buildingLink?.status === "approved"
  const noPets = !petsLoading && pets.length === 0
  /* A zero-pet Home shows one thing to do. Calm is: pets or the link still
   * loading (never "Add your first pet" for someone who has pets, never a
   * "Link your building" flash for someone linked), or no pets at all. It keeps
   * the greeting, the pet card, any open case (a bylaw notice must be seen),
   * the building's asks when linked, and the link row when not. */
  const loadingBasics = petsLoading || linkLoading
  const calm = loadingBasics || noPets

  // Suggestions are built nightly, not on every visit. The one exception is a
  // resident who has never had a build (the server says `firstRun`): build once
  // after paint so their first Home is not held up, then re-read the cards.
  // `run()` stamps the profile, so the next visit's `firstRun` is false.
  const { firstRun, run: runSuggestions } = suggestions
  const firstBuildStarted = useRef(false)
  useEffect(() => {
    if (!firstRun || pets.length === 0 || firstBuildStarted.current) return
    const start = () => {
      firstBuildStarted.current = true
      void runSuggestions()
    }
    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(start, { timeout: 3000 })
      return () => window.cancelIdleCallback(handle)
    }
    const timer = window.setTimeout(start, 1500)
    return () => window.clearTimeout(timer)
  }, [firstRun, pets.length, runSuggestions])

  const handleSuggestionAction = (target: string | null) => {
    if (!target) return
    const [screen, id] = target.split(":")
    onNavigate?.(screen, id)
  }

  const firstName = user?.name?.split(" ")[0]
  const place = linked
    ? [buildingLink?.buildingName, buildingLink?.unit ? `Unit ${buildingLink.unit}` : null].filter(Boolean).join(", ")
    : selectedPet
      ? `${selectedPet.name} is lucky to have you.`
      : "Welcome to your pet family."

  /* One phone column, two desktop columns. `contents` dissolves the column
     wrappers on a phone so `order-*` can place the building notice between the
     two halves of the left column; from `lg` each wrapper is a real column. */
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <IOSNavBar
        wrapTitle
        title={firstName ? `${greeting}, ${firstName}` : greeting}
        subtitle={place}
        rightAction={
          <div className="flex items-center gap-2">
            {/* Reporting is something people reach for in a hurry, so it lives
                in the bar where there is room. On a phone it is the last quick
                action, and it comes back to the bar when those are hidden. */}
            <Button
              variant="secondary"
              size="sm"
              className={calm ? undefined : "hidden md:inline-flex"}
              onClick={() => onNavigate?.("report")}
            >
              Report
            </Button>
            {!petsLoading && !noPets && (
              <Button
                variant="secondary"
                size="sm"
                className="hidden md:inline-flex"
                onClick={() => onNavigate?.("add-pet")}
              >
                <Plus className="h-4 w-4" />
                Add a pet
              </Button>
            )}
            <BellButton unread={unreadCount} onClick={() => onNavigate?.("alerts")} />
          </div>
        }
      />

      <main className="ios-scroll flex-1 px-4 pb-24 pt-3">
        <CaseCard show="open" cases={cases} link={buildingLink} onNavigate={onNavigate} />

        {/* My Pets: a rail of photos on a phone, three across from md up. */}
        <section className="mb-8">
          {/* The header's Add would duplicate the card's button when there is no
              pet, and mean nothing while pets are still loading. */}
          {!petsLoading && !noPets && (
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-title text-foreground">My Pets</h2>
              <button
                className="-my-2 flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4 md:hidden"
                onClick={() => onNavigate?.("add-pet")}
              >
                Add
              </button>
            </div>
          )}

          {petsLoading ? (
            /* Shaped like the photo cards so the page does not jump when pets arrive. */
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5" role="status" aria-label="Loading your pets">
              {[0, 1].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="aspect-[5/6] w-full rounded-lg md:aspect-[4/3]" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              ))}
            </div>
          ) : noPets ? (
            <div className="overflow-hidden rounded-lg border border-border bg-card md:grid md:grid-cols-2 md:items-center">
              <div className="relative aspect-[4/3] w-full bg-card">
                <Image
                  src="/site/pet-pair.webp"
                  alt=""
                  fill
                  sizes="(min-width: 768px) 480px, 100vw"
                  className="object-contain object-bottom"
                  priority
                />
              </div>
              <div className="border-t border-border p-5 md:border-l md:border-t-0 md:p-8">
                <h2 className="text-display text-foreground">Add your first pet</h2>
                <p className="mb-5 mt-1 text-body text-muted-foreground">
                  Register a furry friend to start tracking food, medicine &amp; treats.
                </p>
                <Button onClick={() => onNavigate?.("add-pet")} className="w-full sm:w-auto sm:px-8">
                  Add your pet
                </Button>
              </div>
            </div>
          ) : (
            <div
              className={
                /* A rail of one is not a rail: a single pet owns the row. */
                singlePet
                  ? "grid md:grid-cols-3 md:gap-5"
                  : "no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0"
              }
            >
              {pets.map((pet, i) => {
                const status = STATUS_CONFIG[pet.status]
                return (
                  <button
                    key={pet.id}
                    onClick={() => onNavigate?.("pet-detail", pet.id)}
                    className={`group min-w-0 text-left ${singlePet ? "w-full" : "w-[47%] flex-shrink-0 snap-start md:w-auto"}`}
                  >
                    <span
                      className={`relative block w-full overflow-hidden rounded-lg bg-muted ${
                        singlePet ? "aspect-[4/3]" : "aspect-[5/6] md:aspect-[4/3]"
                      }`}
                    >
                      <Image
                        src={pet.image}
                        alt={pet.name}
                        fill
                        sizes={singlePet ? "(min-width: 768px) 320px, 100vw" : "(min-width: 768px) 320px, 50vw"}
                        className="object-cover transition-opacity group-hover:opacity-95"
                        priority={i === 0}
                        unoptimized={!canOptimize(pet.image)}
                      />
                    </span>
                    <span className="mt-2.5 block md:flex md:items-start md:justify-between md:gap-3">
                      <span className="block min-w-0">
                        <span className="block truncate font-headline text-title font-semibold text-foreground">
                          {pet.name}
                        </span>
                        <span className="block truncate text-meta text-muted-foreground">{pet.breed || "Pet"}</span>
                      </span>
                      <Badge variant={status.pill} className="mt-1 md:flex-shrink-0">
                        {status.label}
                      </Badge>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-12">
          <div className="contents lg:flex lg:flex-col lg:gap-8">
            {/* Today's Care: the household's schedule, then one pet's goals. */}
            {pets.length > 0 && (
              <section className="order-1 min-w-0 lg:order-none">
                {/* Schedule first, then goals. Two things live here and they
                    aggregate differently. A SCHEDULE aggregates: running a
                    morning means doing everything due at 07:30 for everyone,
                    and that one time-ordered list is where a missed dose hides.
                    A GOAL does not: "2 / 4 cans" across two cats is true when
                    one ate everything and the other ate nothing. */}
                <TodayScheduleStrip
                  pets={pets}
                  caption={
                    singlePet && selectedPet
                      ? `Log ${selectedPet.name}'s activities & meals`
                      : pets.length > 1
                        ? "Everyone's day, one pet's goals"
                        : "Log your pet's activities & meals"
                  }
                  onOpen={() => onNavigate?.("pet-care")}
                  onOpenPet={(petId) => onNavigate?.("pet-care", undefined, petId)}
                />

                {/* Goals belong to a pet you chose. With one pet the heading says
                    whose and there are no chips: a picker with one option is
                    noise, and 8 of 28 households have exactly one pet. */}
                <div className="mb-3 mt-5 flex items-center justify-between gap-3">
                  <h3 className="flex-shrink-0 text-body font-semibold text-foreground">
                    {singlePet && selectedPet ? `${selectedPet.name}'s goals` : "Goals"}
                  </h3>
                  <PetChips className="min-w-0" pets={pets} selectedId={selectedPet?.id} onSelect={selectPet} />
                </div>

                <TodayCareTiles
                  petId={selectedPet?.id}
                  species={selectedPet?.species}
                  onOpen={(kind) => onNavigate?.("pet-care", kind)}
                />
              </section>
            )}

            {!calm && (
              <section className="order-3 lg:order-none">
                <h2 className="mb-3 text-title text-foreground">Quick Actions</h2>
                <div className="grid grid-cols-4 gap-2 md:gap-4">
                  {QUICK_ACTIONS.filter((a) => !a.needsBuilding || linked).map((action) => (
                    <button
                      key={action.label}
                      onClick={() => onNavigate?.(action.screen, undefined, undefined, action.tab)}
                      className={`group flex flex-col items-center gap-2 text-center ${action.phoneOnly ? "md:hidden" : ""}`}
                    >
                      <span className="flex aspect-square w-full items-center justify-center rounded-lg border border-border bg-card transition-colors group-hover:border-foreground md:aspect-[3/2]">
                        <Image src={action.image} alt="" width={64} height={64} className="h-12 w-12 object-contain md:h-16 md:w-16" />
                      </span>
                      <span className="text-caption font-medium leading-tight text-foreground">{action.label}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="contents lg:flex lg:flex-col lg:gap-8">
            {/* Building asks (unit, address) are real asks for a linked owner
                with no pet; for an unlinked one the banner would only repeat
                the Add-pet card above. Hidden while pets load so "Link your
                building" never flashes for someone already linked. */}
            {!loadingBasics && (
              <section className="order-2 flex flex-col gap-3 empty:hidden lg:order-none">
                {linked && <MissingInfoCard onNavigate={onNavigate} />}
                {buildingLink?.status === "pending" && (
                  <div className="flex w-full items-start gap-3 rounded-lg border border-border bg-card p-4">
                    <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-foreground" />
                    <div className="min-w-0">
                      <h3 className="text-body font-semibold text-foreground">Membership pending</h3>
                      <p className="text-meta text-muted-foreground">
                        {`${buildingLink.buildingName} will review your request`}
                      </p>
                    </div>
                  </div>
                )}
                {buildingLink?.status !== "pending" && (!linked || !calm) && (
                  <button
                    onClick={() => onNavigate?.("link-building")}
                    className="flex w-full items-center gap-3 rounded-lg card-interactive p-4 text-left"
                  >
                    <Building2 className="h-5 w-5 flex-shrink-0 text-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-semibold text-foreground">
                        {linked ? buildingLink?.buildingName : "Link your building"}
                      </span>
                      <span className="block truncate text-meta text-muted-foreground">
                        {linked
                          ? `Linked${buildingLink?.unit ? ` · Unit ${buildingLink.unit}` : ""}`
                          : "Access pet-friendly amenities & rules"}
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
                  </button>
                )}
                <CaseCard show="clear" cases={cases} link={buildingLink} onNavigate={onNavigate} />
              </section>
            )}

            {/* Assistant nudges: deterministic rules, model-written wording */}
            {!calm && suggestions.data.length > 0 && (
              <section className="order-4 lg:order-none">
                <h2 className="mb-1 text-title text-foreground">
                  {suggestions.data.length === 1 ? "A thought from Pet10x" : "Thoughts from Pet10x"}
                </h2>
                <div className="divide-y divide-border">
                  {suggestions.data.slice(0, 4).map((suggestion) => (
                    <SuggestionCard
                      key={suggestion.id}
                      suggestion={suggestion}
                      onAction={handleSuggestionAction}
                      onDismiss={suggestions.dismiss}
                    />
                  ))}
                </div>
              </section>
            )}

            {!calm && alerts.length > 0 && (
              <section className="order-5 lg:order-none">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-title text-foreground">Recent Activity</h2>
                  <button
                    onClick={() => onNavigate?.("alerts")}
                    className="-my-2 flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4"
                  >
                    See All
                  </button>
                </div>
                <div className="divide-y divide-border rounded-lg border border-border bg-card px-4">
                  {alerts.map((alert) => (
                    <div key={alert.id} className="py-3.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="flex min-w-0 items-baseline gap-2 text-body text-foreground">
                          {/* A dot only where something needs a look; most
                              activity is just news. */}
                          {(alert.severity === "warning" || alert.severity === "error") && (
                            <span className={`h-2 w-2 flex-shrink-0 -translate-y-px rounded-full ${ALERT_DOT[alert.severity]}`} />
                          )}
                          <span className="min-w-0">{alert.title}</span>
                        </h3>
                        <span className="flex-shrink-0 text-caption text-muted-foreground">{alert.time}</span>
                      </div>
                      <p className="mt-0.5 text-meta text-muted-foreground">{alert.body}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 17) return "Good afternoon"
  return "Good evening"
}
