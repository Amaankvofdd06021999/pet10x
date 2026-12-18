"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useCallback, useState } from "react"
import { BusinessImage } from "@/components/business-image"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { useNearbyBusinesses, useMyLocation, captureDeviceLocation } from "@/lib/data/business"
import { toast } from "sonner"
import { SERVICE_CHIPS, matchesServiceChip, type ServiceChip } from "@/lib/service-chips"
import { Search, Star, MapPin, Navigation, Loader2, Store, CalendarCheck, Check } from "lucide-react"

export function ServicesScreen({ onNavigate }: { onNavigate?: (screen: string, id?: string) => void }) {
  const { origin, isLoading: locLoading, permission, refetch: refetchLoc } = useMyLocation()
  const { data: businesses, isLoading, refetch } = useNearbyBusinesses(origin ? { lat: origin.lat, lng: origin.lng } : null)
  const [search, setSearch] = useState("")
  const [gps, setGps] = useState(false)
  const [maxKm, setMaxKm] = useState<number | null>(null)
  const [onlyServing, setOnlyServing] = useState(false)
  const [chip, setChip] = useState<ServiceChip>("all")

  const matchesSearch = (b: (typeof businesses)[number]) =>
    search === "" ||
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.category.toLowerCase().includes(search.toLowerCase()) ||
    (b.city ?? "").toLowerCase().includes(search.toLowerCase()) ||
    b.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()))

  const filtered = businesses.filter((b) => {
    if (!matchesSearch(b)) return false
    if (!matchesServiceChip(chip, b)) return false
    // Unknown distance is never hidden — we just can't prove it's far away.
    if (maxKm != null && b.distanceKm != null && b.distanceKm > maxKm) return false
    if (onlyServing && b.servesMe === false) return false
    return true
  })
  const hiddenByFilters =
    businesses.filter((b) => matchesSearch(b) && matchesServiceChip(chip, b)).length - filtered.length

  /**
   * Only ever asked for by a tap — "Use my location", "Update", or a distance.
   * It used to fire on open, so the page greeted people with a browser prompt
   * before they had said what they were looking for. Declining still leaves
   * every business listed, just without distances. Returns whether a fix came.
   */
  const requestLocation = useCallback(async () => {
    setGps(true)
    const { origin: fix, error } = await captureDeviceLocation()
    setGps(false)
    if (!fix) {
      toast.error("Couldn't get your location", { description: error ?? undefined })
      // Re-read the permission so a fresh denial flips the card's copy from
      // "turn on location" to "it's blocked, here's how to unblock it".
      refetchLoc()
      return false
    }
    if (error) toast.error("Located, but couldn't save it", { description: error })
    else toast.success("Location updated")
    refetchLoc()
    refetch()
    return true
  }, [refetchLoc, refetch])

  /* A distance means "near me", so picking one with no location yet is the
     moment to ask for it. */
  const pickDistance = async (km: number | null) => {
    if (km !== null && !origin) {
      const ok = await requestLocation()
      if (!ok) return
    }
    setMaxKm(km)
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar
        title="Services"
        largeTitle={false}
        rightAction={
          <Button variant="secondary" size="sm" onClick={() => onNavigate?.("my-bookings")}>
            <CalendarCheck className="h-3.5 w-3.5" /> My bookings
          </Button>
        }
      />

      <main className="ios-scroll flex-1 pb-24">
        {/* One pill holds the two questions this page asks: what, and near
            where. Location is the device's own; we never guess from a building. */}
        <div className="px-4 pb-4 pt-1">
          <div className="flex min-h-15 items-center gap-3 rounded-full border border-input bg-card pl-5 pr-2 focus-within:border-foreground">
            <Search className="h-5 w-5 flex-shrink-0 text-foreground" />
            <div className="min-w-0 flex-1 py-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search services…"
                aria-label="Search services"
                className="w-full bg-transparent text-body font-semibold text-foreground outline-none placeholder:text-foreground"
              />
              {(origin || locLoading) && (
                <p className="truncate text-caption text-muted-foreground">{origin ? origin.label : "Locating…"}</p>
              )}
            </div>
            {origin && (
              <button
                onClick={() => void requestLocation()}
                disabled={gps}
                className="flex h-11 flex-shrink-0 items-center gap-1.5 rounded-full border border-border px-4 text-meta font-semibold text-foreground transition-colors hover:bg-muted"
              >
                {gps ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
                Update
              </button>
            )}
          </div>
        </div>

        {/* What kind of service, one tap. Filters by the business's type. */}
        <div role="group" aria-label="Type of service" className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-4">
          {SERVICE_CHIPS.map((c) => {
            const on = chip === c.id
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setChip(c.id)}
                className={`inline-flex min-h-11 flex-shrink-0 items-center rounded-full border px-4 text-meta font-semibold transition-colors ${
                  on ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground hover:border-foreground"
                }`}
              >
                {c.label}
              </button>
            )
          })}
        </div>

        {!origin && !locLoading && (
          <div className="mx-4 mb-5 flex items-start gap-3 rounded-lg border border-border bg-card p-4">
            <MapPin className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" />
            <div className="min-w-0 flex-1">
              <p className="text-body font-semibold text-foreground">See what&apos;s near you</p>
              <p className="text-meta text-muted-foreground">
                {permission === "denied"
                  ? "Location is blocked for this site. Enable it in your browser settings, then tap below."
                  : "Turn on location to sort services by distance and see who covers your area."}
              </p>
              <button
                onClick={() => void requestLocation()}
                disabled={gps}
                className="-mb-2 flex min-h-11 items-center gap-2 text-meta font-semibold text-foreground underline underline-offset-4"
              >
                {gps && <Loader2 className="h-4 w-4 animate-spin" />}
                Use my location
              </button>
            </div>
          </div>
        )}

        {/* Distance filters — only meaningful once we know where the resident is.
            Two different kinds of control live here: distance is pick-one, and
            "Serves my area" is an independent on/off. They used to render as
            identical chips in one row, so a lit distance chip plus a lit toggle
            read as a filter letting you choose two. They are now visually and
            semantically distinct — a segmented control and a switch-style pill. */}
        {/* Shown before a location exists too: picking a distance is how
            "near me" is asked for. "Serves my area" needs a location to mean
            anything, so it waits for one. */}
        {!locLoading && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pb-5">
            <div
              role="radiogroup"
              aria-label="Maximum distance"
              className="inline-flex flex-shrink-0 items-center rounded-full border border-border bg-card p-1"
            >
              {([null, 2, 5, 10, 25] as const).map((km) => {
                const active = maxKm === km
                return (
                  <button
                    key={km ?? "any"}
                    role="radio"
                    aria-checked={active}
                    onClick={() => void pickDistance(km)}
                    disabled={gps}
                    className={`whitespace-nowrap rounded-full px-3 py-1.5 text-meta font-semibold transition-colors ${
                      active
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {km == null ? "Any" : `${km} km`}
                  </button>
                )
              })}
            </div>

            {origin && (
            <button
              aria-pressed={onlyServing}
              onClick={() => setOnlyServing((v) => !v)}
              className={`inline-flex min-h-11 flex-shrink-0 items-center gap-1.5 rounded-full border px-4 text-meta font-semibold transition-colors ${
                onlyServing
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-foreground hover:border-foreground"
              }`}
            >
              <Check className={`h-3.5 w-3.5 transition-opacity ${onlyServing ? "opacity-100" : "opacity-30"}`} />
              Serves my area
            </button>
            )}
          </div>
        )}

        <section className="px-4">
          <h2 className="mb-3 text-title font-semibold text-foreground">{origin ? "Near you" : "Pet services"}</h2>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-8 text-center">
              <Store className="mx-auto h-7 w-7 text-muted-foreground" />
              {hiddenByFilters > 0 ? (
                <>
                  <p className="mt-2 text-body font-semibold text-foreground">Nothing within that range</p>
                  <p className="mt-1 text-caption text-muted-foreground">
                    {hiddenByFilters} business{hiddenByFilters === 1 ? " is" : "es are"} further away or outside their
                    service area.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setMaxKm(null)
                      setOnlyServing(false)
                      setChip("all")
                    }}
                    className="mt-3"
                  >
                    Clear filters
                  </Button>
                </>
              ) : chip !== "all" ? (
                <>
                  <p className="mt-2 text-body font-semibold text-foreground">
                    {`No ${SERVICE_CHIPS.find((c) => c.id === chip)?.label.toLowerCase() ?? "matching"} services yet`}
                  </p>
                  <Button variant="secondary" size="sm" onClick={() => setChip("all")} className="mt-3">
                    Show all services
                  </Button>
                </>
              ) : (
                <>
                  <p className="mt-2 text-body font-semibold text-foreground">No services yet</p>
                  <p className="mt-1 text-caption text-muted-foreground">
                    Verified pet businesses near you will appear here.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-8">
              {filtered.map((b, i) => {
                const distance =
                  b.distanceKm == null
                    ? null
                    : b.distanceKm < 1
                      ? `${Math.round(b.distanceKm * 1000)} m`
                      : `${b.distanceKm.toFixed(1)} km`
                return (
                  /* With a picture the listing leads with it. Without one, a
                     phone gets a compact row: a screen of large drawings would
                     be a lot of scrolling for no information. */
                  <button
                    key={b.id}
                    onClick={() => onNavigate?.("business-detail", b.id)}
                    className={`min-w-0 text-left ${
                      b.logoUrl ? "block" : "grid grid-cols-[96px_minmax(0,1fr)] items-center gap-4 sm:block"
                    }`}
                  >
                    <BusinessImage
                      src={b.logoUrl}
                      category={b.category}
                      sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
                      priority={i === 0}
                      className={b.logoUrl ? "aspect-[4/3] w-full" : "aspect-square w-full sm:aspect-[4/3]"}
                    />
                    <span className={`block ${b.logoUrl ? "mt-3" : "sm:mt-3"}`}>
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-body font-semibold text-foreground">{b.name}</span>
                        {b.ratingCount > 0 && (
                          <span className="flex flex-shrink-0 items-center gap-1 text-meta text-foreground">
                            <Star className="h-3.5 w-3.5 translate-y-px fill-current" aria-hidden="true" />
                            {`${b.ratingAvg.toFixed(1)} (${b.ratingCount})`}
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-meta text-muted-foreground">
                        {[b.category, distance ? `${distance} away` : null, b.priceRange].filter(Boolean).join(" · ")}
                      </span>
                      {(b.address || b.city) && (
                        <span className="block truncate text-meta text-muted-foreground">
                          {[b.address, b.city].filter(Boolean).join(", ")}
                        </span>
                      )}
                      <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Badge variant={b.openNow ? "success" : "neutral"} dot className={b.openNow ? "" : "gap-1.5 bg-transparent px-0"}>
                          {b.openNow ? "Open" : "Closed"}
                        </Badge>
                        {b.servesMe === true && <span className="text-caption text-muted-foreground">Serves your area</span>}
                        {b.servesMe === false && (
                          <span className="text-caption text-muted-foreground">Outside their service area</span>
                        )}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
