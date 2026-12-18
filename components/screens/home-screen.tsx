"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useEffect, useRef } from "react"
import { toast } from "sonner"
import { useAuth } from "@/lib/auth-context"
import {
  usePets,
  useNotifications,
  useMyBuildingLink,
  useSelectedPet,
  useHouseholdCareTasks,
  markNotificationRead,
  type AppNotification,
  type PetStatus,
} from "@/lib/data"
import { useMyCases } from "@/lib/data/live"
import { resolveActionTarget } from "@/lib/navigation"
import { useAiSuggestions } from "@/lib/ai/client"
import { SuggestionCard } from "@/components/ai/suggestion-card"
import { TodayCareTiles } from "@/components/screens/home/today-care-tiles"
import { TodayScheduleStrip } from "@/components/screens/home/today-schedule"
import { PetChips } from "@/components/screens/home/pet-chips"
import { PetAvatar } from "@/components/screens/home/pet-avatar"
import { BuildingCard } from "@/components/screens/home/building-card"
import { CaseCard } from "@/components/screens/home/case-card"
import { PET_STATUS_TONE } from "@/components/screens/pet/pet-status"
import { ROUTINE_VIEW } from "@/components/screens/care/care-tracker"
import { BellButton } from "@/components/bell-button"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus } from "lucide-react"
import Image from "next/image"
import { canOptimize } from "@/lib/image-src"

/* The colours come from PET_STATUS_TONE, shared with the pet's own page. */
const STATUS_LABEL: Record<PetStatus, string> = {
  home: "Home",
  away: "Away",
  "at-vet": "At Vet",
  vacation: "On Vacation",
}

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
   * the building's asks, and the link row when not linked. */
  const loadingBasics = petsLoading || linkLoading
  const calm = loadingBasics || noPets

  /* The household's routine, read here rather than in the strip: whether
     there is one also decides how big the pet photos are. */
  const schedule = useHouseholdCareTasks(pets.map((p) => p.id))
  const bigPhoto = singlePet && !schedule.isLoading && !schedule.error && schedule.data.length === 0

  /* A Recent Activity row opens what it is about, as its Alerts row would,
     and opening it is reading it. */
  const openActivity = (alert: AppNotification) => {
    if (!alert.read) {
      void markNotificationRead(alert.id).then(({ error }) => {
        if (error) toast.error(error)
      })
    }
    const route = resolveActionTarget(alert.actionTarget, "resident")
    if (route) onNavigate?.(route.screen, route.id, undefined, route.tab)
    else onNavigate?.("alerts")
  }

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
        {/* 1. What the building says you owe, when you owe it. */}
        <CaseCard show="open" cases={cases} link={buildingLink} onNavigate={onNavigate} />

        {/* No pets yet: the one thing to do, before anything else. */}
        {noPets && (
          <section className="mb-8">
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
          </section>
        )}

        {/* The daily loop comes first: Today's Care, whose pets, their daily
            goals. Then the building, the assistant's thoughts, recent
            activity, and last the shortcuts that repeat other routes. One
            phone column, two desktop columns: `contents` dissolves the column
            wrappers on a phone so `order-*` can interleave them. */}
        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-12">
          <div className="contents lg:flex lg:flex-col lg:gap-8">
            {/* 2. Today's Care: the household's routine. Schedule and goals
                aggregate differently. A SCHEDULE aggregates: running a
                morning means doing everything due at 07:30 for everyone, and
                that one time-ordered list is where a missed dose hides. A
                GOAL does not: "2 / 4 cans" across two cats is true when one
                ate everything and the other ate nothing — so goals come
                after the pets, for one pet you chose. */}
            {pets.length > 0 && (
              <section className="order-1 min-w-0 lg:order-none">
                <TodayScheduleStrip
                  pets={pets}
                  schedule={schedule}
                  caption={
                    singlePet && selectedPet
                      ? `Log ${selectedPet.name}'s activities & meals`
                      : pets.length > 1
                        ? "Everyone's day, one pet's goals"
                        : "Log your pet's activities & meals"
                  }
                  onOpen={() => onNavigate?.("pet-care")}
                  onOpenPet={(petId) => onNavigate?.("pet-care", undefined, petId)}
                  setupName={selectedPet?.name}
                  onSetUp={() => onNavigate?.("pet-care", ROUTINE_VIEW, selectedPet?.id)}
                />
              </section>
            )}

            {/* 3. My Pets: a rail of faces. The big photo is kept for the one
                case where it is the whole page — one pet and no routine yet.
                At 270px tall it used to push Today's Care half way down. */}
            {!noPets && (
              <section className="order-2 min-w-0 lg:order-none">
                {/* The header's Add would mean nothing while pets are still loading. */}
                {!petsLoading && (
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
                  /* Shaped like the rail so the page does not jump when pets arrive. */
                  <div className="flex gap-4" role="status" aria-label="Loading your pets">
                    {[0, 1].map((i) => (
                      <div key={i} className="flex w-[88px] flex-col items-center gap-2">
                        <Skeleton className="h-[72px] w-[72px] rounded-full" />
                        <Skeleton className="h-4 w-2/3" />
                      </div>
                    ))}
                  </div>
                ) : bigPhoto ? (
                  <div className="grid md:grid-cols-3 md:gap-5">
                    {pets.map((pet) => (
                      <button
                        key={pet.id}
                        onClick={() => onNavigate?.("pet-detail", pet.id)}
                        className="group w-full min-w-0 text-left"
                      >
                        <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
                          <Image
                            src={pet.image}
                            alt={pet.name}
                            fill
                            sizes="(min-width: 768px) 320px, 100vw"
                            className="object-cover transition-opacity group-hover:opacity-95"
                            priority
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
                          <Badge variant={PET_STATUS_TONE[pet.status]} className="mt-1 md:flex-shrink-0">
                            {STATUS_LABEL[pet.status]}
                          </Badge>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4">
                    {pets.map((pet) => (
                      <button
                        key={pet.id}
                        onClick={() => onNavigate?.("pet-detail", pet.id)}
                        className="flex w-[88px] flex-shrink-0 flex-col items-center gap-1 text-center"
                      >
                        <PetAvatar pet={pet} size={72} />
                        <span className="mt-1 block w-full truncate text-meta font-semibold text-foreground">{pet.name}</span>
                        <span className="block w-full truncate text-caption text-muted-foreground">{pet.breed || "Pet"}</span>
                        <Badge variant={PET_STATUS_TONE[pet.status]}>{STATUS_LABEL[pet.status]}</Badge>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 4. Daily goals belong to a pet you chose. With one pet the
                heading says whose and there are no chips: a picker with one
                option is noise, and 8 of 28 households have exactly one pet. */}
            {pets.length > 0 && (
              <section className="order-3 min-w-0 lg:order-none">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="flex-shrink-0 text-title text-foreground">
                    {singlePet && selectedPet ? `${selectedPet.name}'s daily goals` : "Daily goals"}
                  </h2>
                  <PetChips className="min-w-0" pets={pets} selectedId={selectedPet?.id} onSelect={selectPet} />
                </div>

                <TodayCareTiles
                  petId={selectedPet?.id}
                  species={selectedPet?.species}
                  onOpen={(kind) => onNavigate?.("pet-care", kind)}
                />
              </section>
            )}

            {/* 8. Quick Actions last: every one of them is reachable from
                somewhere else, and the daily loop should come first. */}
            {!calm && (
              <section className="order-8 lg:order-none">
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
            {/* 5. The building, as one card. Hidden while pets or the link
                load, so "Link your building" never flashes for someone
                already linked. */}
            {!loadingBasics && (
              <BuildingCard
                className="order-4 lg:order-none"
                link={buildingLink}
                calm={calm}
                cases={cases}
                pet={selectedPet ? { id: selectedPet.id, name: selectedPet.name } : undefined}
                onNavigate={onNavigate}
              />
            )}

            {/* 6. Assistant nudges: deterministic rules, model-written wording */}
            {!calm && suggestions.data.length > 0 && (
              <section className="order-5 lg:order-none">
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

            {/* 7. Recent Activity: each row opens what it is about, or Alerts
                when it is not about anywhere this viewer can go. */}
            {!calm && alerts.length > 0 && (
              <section className="order-6 lg:order-none">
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
                    <button
                      key={alert.id}
                      onClick={() => openActivity(alert)}
                      className="block w-full py-3.5 text-left"
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="flex min-w-0 items-baseline gap-2 text-body text-foreground">
                          {/* A dot only where something needs a look; most
                              activity is just news. */}
                          {(alert.severity === "warning" || alert.severity === "error") && (
                            <span className={`h-2 w-2 flex-shrink-0 -translate-y-px rounded-full ${ALERT_DOT[alert.severity]}`} />
                          )}
                          <span className="min-w-0">{alert.title}</span>
                        </span>
                        <span className="flex-shrink-0 text-caption text-muted-foreground">{alert.time}</span>
                      </span>
                      <span className="mt-0.5 block text-meta text-muted-foreground">{alert.body}</span>
                    </button>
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
