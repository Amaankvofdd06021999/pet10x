"use client"

import { Button } from "@/components/ui/button"
import { useState } from "react"
import { toast } from "sonner"
import {
  AlertTriangle,
  Check,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  ShieldAlert,
} from "lucide-react"
import {
  MUNICIPAL_TYPES,
  resolveMunicipality,
  submitMunicipalReport,
  type MunicipalType,
  type Municipality,
} from "@/lib/data/municipal"

/**
 * Report an animal to a city.
 *
 * Three honesty constraints shape this screen:
 *
 *  1. Pet10x does not forward anything to a municipality. The confirmation
 *     says so and gives the real channel, because a person who has just
 *     watched a dog attack another needs somewhere to actually go.
 *  2. Emergencies are called out before the form, not after. If an animal or
 *     a person is being hurt right now, filling in a web form is the wrong
 *     action and the screen should say so first.
 *  3. Location is optional. An unrecognised postal code cannot be allowed to
 *     block a report — the record is still worth having.
 */
export function MunicipalReport({ onBack, signedIn }: { onBack: () => void; signedIn?: boolean }) {
  const [type, setType] = useState<MunicipalType | null>(null)
  const [description, setDescription] = useState("")
  const [postal, setPostal] = useState("")
  const [location, setLocation] = useState("")
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [geoBusy, setGeoBusy] = useState(false)
  const [anonymous, setAnonymous] = useState(!signedIn)
  const [matched, setMatched] = useState<Municipality | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState<{ reference: string; municipality: Municipality | null } | null>(null)

  /** Look up the city as soon as a full-looking postal code is typed. */
  async function checkPostal(value: string) {
    setPostal(value)
    const clean = value.replace(/\s/g, "")
    if (clean.length < 3) {
      setMatched(null)
      return
    }
    setMatched(await resolveMunicipality(clean))
  }

  function useMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Location isn't available on this device.")
      return
    }
    setGeoBusy(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGeoBusy(false)
        // Coordinates are recorded but cannot name a city without boundary
        // data, so the postal code is still what resolves the contact.
        toast.success("Location captured", { description: "Add a postal code too, so we can show who to contact." })
      },
      () => {
        setGeoBusy(false)
        toast.error("Couldn't get your location", { description: "Enter a postal code instead." })
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  async function submit() {
    if (!type) return toast.error("Pick what happened.")
    if (!description.trim()) return toast.error("Please describe what happened.")
    setSubmitting(true)
    const res = await submitMunicipalReport({
      type,
      description: description.trim(),
      postalCode: postal.trim() || null,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      location: location.trim() || null,
      anonymous,
    })
    setSubmitting(false)
    if (!res.ok) return toast.error("Couldn't file the report", { description: res.error })
    setDone({ reference: res.reference ?? "", municipality: res.municipality ?? null })
  }

  /* ── Confirmation ── */
  if (done) {
    const m = done.municipality
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success">
          <Check className="h-6 w-6 text-success-foreground" strokeWidth={2.5} />
        </span>
        <h2 className="mt-5 text-center text-display text-foreground">Report recorded</h2>
        <p className="mt-2 text-center text-body text-muted-foreground">
          Your reference is <span className="font-mono font-semibold text-foreground">{done.reference}</span>
        </p>

        {/* The part that matters. Stated before the contact, not after it. */}
        <div className="mt-6 rounded-lg border border-border bg-card p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-foreground" />
            <p className="text-meta text-foreground">
              <span className="font-semibold">Pet10x has not sent this to anyone.</span> We keep the record and
              your reference — filing officially is a separate step, below.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg card-raised p-5">
          <p className="text-title font-headline font-semibold text-foreground">
            File it with {m ? m.name : "your municipality"}
          </p>

          {m?.phone || m?.url ? (
            <div className="mt-3 flex flex-col gap-2">
              {m.phone && (
                <a
                  href={`tel:${m.phone.replace(/[^\d+]/g, "")}`}
                  className="flex min-h-12 items-center gap-3 rounded-md border border-border px-4 text-body font-semibold text-foreground hover:bg-muted"
                >
                  <Phone className="h-4 w-4 text-foreground" /> {m.phone}
                </a>
              )}
              {m.url && (
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 items-center gap-3 rounded-md border border-border px-4 text-body font-semibold text-foreground hover:bg-muted"
                >
                  <ExternalLink className="h-4 w-4 text-foreground" /> Animal control online
                </a>
              )}
            </div>
          ) : (
            /* Contacts are admin-maintained and may not be filled in yet.
               Saying "we don't have it" beats showing a number nobody checked. */
            <p className="mt-2 text-meta text-muted-foreground">
              {`We don't have animal-control contact details for ${m ? m.name : "this area"} yet.`}{" "}
              Search for your municipality&apos;s animal control or bylaw office, or call your city&apos;s main
              line.
            </p>
          )}

          <p className="mt-4 border-t border-border pt-3 text-meta text-foreground">
            If an animal or a person is in immediate danger, call <span className="font-semibold">911</span>.
          </p>
        </div>

        <Button variant="secondary" onClick={onBack} className="mt-6 w-full">
          Done
        </Button>
      </div>
    )
  }

  /* ── Form ── */
  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-6 pt-2">
      <h2 className="text-display text-foreground">Report to local municipality</h2>
      <p className="mt-2 text-body text-muted-foreground">
        For animals that hurt or endanger, anywhere — not just in a building. Noise, waste and damage inside a
        building go to the building manager instead.
      </p>
      {/* Said first, not discovered after submitting. */}
      <p className="mt-2 text-body text-foreground">
        <span className="font-semibold">Pet10x doesn&apos;t send this report to the city.</span> Add where it
        happened and we&apos;ll show you who to contact. Recording it here is optional and keeps a reference for you.
      </p>

      {/* Before the form, not after it. */}
      <div className="mt-5 flex items-start gap-4 rounded-lg border border-border bg-card p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-destructive" />
        <p className="text-meta text-foreground">
          <span className="font-semibold">Happening right now?</span> Call 911. Pet10x is not an emergency
          service and does not forward reports to authorities.
        </p>
      </div>

      <label className="mt-7 block text-meta font-semibold text-foreground">
        What happened
      </label>
      <div className="mt-2 flex flex-col gap-2">
        {MUNICIPAL_TYPES.map((t) => {
          const on = type === t.id
          return (
            <button
              key={t.id}
              onClick={() => setType(t.id)}
              aria-pressed={on}
              className={`flex items-center gap-4 rounded-lg border bg-card p-4 text-left transition-colors ${
                on ? "border-foreground ring-1 ring-inset ring-foreground" : "border-border"
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-foreground">{t.label}</span>
                <span className="block text-meta text-muted-foreground">{t.hint}</span>
              </span>
              <span
                aria-hidden="true"
                className={`h-6 w-6 flex-shrink-0 rounded-full border bg-card ${on ? "border-[7px] border-primary" : "border-input"}`}
              />
            </button>
          )
        })}
      </div>

      <label htmlFor="mr-desc" className="mt-6 block text-meta font-semibold text-foreground">
        Describe it
      </label>
      <textarea
        id="mr-desc"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={4}
        placeholder="What did the animal look like? What happened, and when?"
        className="mt-2 w-full rounded-md border border-input bg-card px-3.5 py-3 text-body focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
      />

      <label htmlFor="mr-postal" className="mt-6 block text-meta font-semibold text-foreground">
        Where
      </label>
      <div className="mt-2 flex items-center gap-2">
        <input
          id="mr-postal"
          value={postal}
          onChange={(e) => checkPostal(e.target.value.toUpperCase())}
          placeholder="Postal code, e.g. V6B 1A1"
          autoCapitalize="characters"
          className="min-w-0 flex-1 rounded-md border border-input bg-card px-3.5 py-3 text-body focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={useMyLocation}
          disabled={geoBusy}
          className="flex-shrink-0"
        >
          {geoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
          GPS
        </Button>
      </div>

      {matched && (
        <p className="mt-2 flex items-center gap-2 text-meta text-foreground">
          <MapPin className="h-3.5 w-3.5" /> {matched.name}
          {matched.region ? `, ${matched.region}` : ""}
        </p>
      )}

      {/* The real channel, as soon as we know it. Calling is the action that
          gets something done, so it is the main button; recording here is the
          extra. */}
      {(matched?.phone || matched?.url) && (
        <div className="mt-3 flex flex-col gap-2 rounded-lg card-raised p-4">
          <p className="text-meta font-semibold text-foreground">{`Animal control for ${matched.name}`}</p>
          {matched.phone && (
            <Button asChild size="lg" className="w-full">
              <a href={`tel:${matched.phone.replace(/[^\d+]/g, "")}`}>
                <Phone className="h-4 w-4" /> Call {matched.phone}
              </a>
            </Button>
          )}
          {matched.url && (
            <Button asChild variant="secondary" className="w-full">
              <a href={matched.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" /> Animal control online
              </a>
            </Button>
          )}
        </div>
      )}
      {coords && (
        <p className="mt-1.5 text-meta text-muted-foreground">
          Location captured ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}).
        </p>
      )}

      <input
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        placeholder="Street, park or intersection (optional)"
        className="mt-2 w-full rounded-md border border-input bg-card px-3.5 py-3 text-body focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
      />

      {signedIn && (
        <label className="mt-5 flex cursor-pointer items-center justify-between rounded-lg card-raised p-4">
          <span>
            <span className="block text-body font-medium text-foreground">Submit anonymously</span>
            <span className="block text-meta text-muted-foreground">Your name won&apos;t be attached</span>
          </span>
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
        </label>
      )}

      <Button
        size="lg"
        variant={matched?.phone ? "secondary" : "primary"}
        onClick={submit}
        disabled={submitting || !type || !description.trim()}
        className="mt-6 w-full"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Record report
      </Button>
      <p className="mt-3 text-center text-meta text-muted-foreground">
        We&apos;ll give you a reference and show you who to file with. Pet10x does not submit on your behalf.
      </p>
    </div>
  )
}
