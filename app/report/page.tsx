"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Building2, Loader2, Search } from "lucide-react"
import { AuthProvider, useAuth } from "@/lib/auth-context"
import { searchBuildingsPublic, type PublicBuilding } from "@/lib/data/incidents"
import { BrandLogo } from "@/components/brand-logo"
import { Toaster } from "@/components/ui/sonner"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/error-text"
import { ReportChooser } from "@/components/screens/report/report-chooser"
import { MunicipalReport } from "@/components/screens/report/municipal-report"
import { GuestReportScreen } from "@/components/screens/guest-report-screen"

/**
 * The public reporting entry point, linked from the landing nav.
 *
 * The whole flow lives here rather than bouncing through /login. The guest
 * session is React state in AuthProvider and is deliberately not persisted, so
 * sending someone to another route after they enter a code would drop it and
 * land them on a sign-in form they never asked for. Wrapping this page in its
 * own provider keeps code entry and the report on one route.
 *
 * No account is required for either path. Someone who watched a dog attack
 * another is usually not a resident and has nothing to sign in with.
 */
function ReportContent() {
  const { guestSession, signOut } = useAuth()
  const [view, setView] = useState<"choose" | "search" | "code" | "municipal">("choose")
  const [building, setBuilding] = useState<PublicBuilding | null>(null)

  // Derived, not stored: exiting the report clears the guest session, and this
  // returns to the chooser without a second piece of state to keep in step.
  if (guestSession) {
    return (
      <GuestReportScreen
        // Leaving the guest session drops back to this page, on the municipal form.
        onMunicipal={() => {
          setView("municipal")
          void signOut()
        }}
      />
    )
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header>
        <div className="mx-auto flex h-16 w-full max-w-xl items-center px-4">
          <Link href="/" aria-label="Pet10x home">
            <BrandLogo className="h-9" />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {view === "choose" && (
          <ReportChooser onBuilding={() => setView("search")} onMunicipal={() => setView("municipal")} />
        )}
        {view === "search" && (
          <BuildingSearchStep
            onBack={() => setView("choose")}
            onMunicipal={() => setView("municipal")}
            onPick={(b) => {
              setBuilding(b)
              setView("code")
            }}
          />
        )}
        {view === "code" && (
          <BuildingCodeStep
            building={building}
            onBack={() => setView("search")}
            onMunicipal={() => setView("municipal")}
          />
        )}
        {view === "municipal" && (
          <>
            <div className="mx-auto w-full max-w-xl px-4">
              <BackLink onClick={() => setView("choose")} />
            </div>
            <MunicipalReport onBack={() => setView("choose")} />
          </>
        )}
      </main>

      <Toaster />
    </div>
  )
}

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="mb-2 flex min-h-11 items-center gap-2 text-body text-foreground">
      <ArrowLeft className="h-5 w-5" /> Back
    </button>
  )
}

/** One line of address, from the parts a building may or may not have filled in. */
function addressLine(b: PublicBuilding): string {
  return [b.address, b.city, b.region, b.postalCode].filter(Boolean).join(", ")
}

/**
 * Find the building, then ask for its code.
 *
 * This step exists because the flow used to open on a bare code field. A
 * witness standing outside a building knows the building — its name, or the
 * street it is on — and has no idea whether it uses Pet10x or what its code
 * is. Asking for the code first is asking for the one thing they are least
 * likely to have, with no signal they are even in the right place.
 *
 * Finding it here changes what the code field means: not "prove you belong",
 * but "here is the building you just confirmed, now the code from its lobby".
 * The search returns no id and no code, so this is orientation only — the code
 * is still what authorises the report.
 */
function BuildingSearchStep({
  onBack,
  onMunicipal,
  onPick,
}: {
  onBack: () => void
  onMunicipal: () => void
  onPick: (b: PublicBuilding) => void
}) {
  const [q, setQ] = useState("")
  const [results, setResults] = useState<PublicBuilding[]>([])
  const [searching, setSearching] = useState(false)
  const [searched, setSearched] = useState(false)

  // Debounced: typing an address fires a query per keystroke otherwise, and
  // the server caps results anyway so the extra round trips buy nothing.
  useEffect(() => {
    const term = q.trim()
    if (term.length < 3) {
      setResults([])
      setSearched(false)
      return
    }
    let active = true
    setSearching(true)
    const t = setTimeout(() => {
      void searchBuildingsPublic(term).then((rows) => {
        if (!active) return
        setResults(rows)
        setSearching(false)
        setSearched(true)
      })
    }, 300)
    return () => {
      active = false
      clearTimeout(t)
    }
  }, [q])

  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-8">
      <BackLink onClick={onBack} />
      <h1 className="text-display text-foreground">
        Which building?
      </h1>
      <p className="mt-2 text-body text-muted-foreground">
        Search by building name, street address or postal code. No account needed.
      </p>

      <div className="mt-7">
        <label
          htmlFor="building-search"
          className="mb-1.5 block text-meta font-semibold text-foreground"
        >
          Building name or address
        </label>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <input
            id="building-search"
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="e.g. Maple Court, or 1450 Cambie"
            autoComplete="off"
            autoFocus
            className="w-full rounded-md border border-input bg-card py-3.5 pl-11 pr-11 text-body text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
          />
          {searching && (
            <Loader2 className="absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
      </div>

      {results.length > 0 && (
        <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-card px-4">
          {results.map((b, i) => (
            <li key={`${b.name}-${i}`}>
              <button
                onClick={() => onPick(b)}
                className="flex w-full items-center gap-4 py-3.5 text-left"
              >
                <Building2 className="h-5 w-5 flex-shrink-0 text-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-semibold text-foreground">{b.name}</span>
                  {addressLine(b) && (
                    <span className="block truncate text-meta text-muted-foreground">{addressLine(b)}</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {searched && !searching && results.length === 0 && (
        <div className="mt-4 rounded-lg border border-border bg-card p-4 text-center">
          <p className="text-meta font-medium text-foreground">No building found</p>
          <p className="mt-1 text-meta text-muted-foreground">
            It may not be on Pet10x yet, or be listed under a different name. You can{" "}
            <button onClick={onMunicipal} className="font-semibold text-foreground underline underline-offset-2">
              report to your local municipality
            </button>{" "}
            instead.
          </p>
        </div>
      )}

      {q.trim().length < 3 && (
        <p className="mt-5 text-meta text-muted-foreground">
          Already have the building code?{" "}
          <button
            onClick={() => onPick({ name: "", address: null, city: null, region: null, postalCode: null })}
            className="font-semibold text-foreground underline underline-offset-2"
          >
            Enter it directly
          </button>
        </p>
      )}
    </div>
  )
}

/**
 * Building code entry.
 *
 * On success the guest session appears and the parent swaps to the report
 * screen — the same one the app has always used, which takes the code and
 * shows the building's pets as photos without ever exposing a unit number.
 */
function BuildingCodeStep({
  building,
  onBack,
  onMunicipal,
}: {
  building: PublicBuilding | null
  onBack: () => void
  onMunicipal: () => void
}) {
  const { signInGuest } = useAuth()
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (!code.trim()) {
      setError("Enter your building code.")
      return
    }
    setError(null)
    setBusy(true)
    const err = await signInGuest(code)
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-8">
      <BackLink onClick={onBack} />
      <h1 className="text-display text-foreground">
        Enter the building code
      </h1>
      <p className="mt-2 text-body text-muted-foreground">
        No account needed. Your property management shares this code — it&apos;s usually on a notice in the
        lobby or in your building&apos;s welcome pack.
      </p>

      {/* What was just picked. The search returns no code, so the reporter can
          be looking at the right building and still be stuck here — saying
          which one is the difference between "wrong code" and "wrong place". */}
      {building?.name && (
        <div className="mt-5 flex items-center gap-3 rounded-lg card-raised p-3.5">
          <Building2 className="h-5 w-5 flex-shrink-0 text-foreground" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-semibold text-foreground">{building.name}</p>
            {addressLine(building) && (
              <p className="truncate text-meta text-muted-foreground">{addressLine(building)}</p>
            )}
          </div>
          <Button variant="quiet" size="sm" onClick={onBack} className="flex-shrink-0">
            Change
          </Button>
        </div>
      )}

      <div className="mt-7">
        <label htmlFor="report-code" className="mb-1.5 block text-meta font-semibold text-foreground">
          Building code
        </label>
        <div className="relative">
          <input
            id="report-code"
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase())
              setError(null)
            }}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="e.g. MCR2026"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={12}
            autoFocus
            className="w-full rounded-md border border-input bg-card px-3.5 py-3 text-body font-semibold tracking-widest text-foreground placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
          />
        </div>
        {error && <ErrorText className="mt-2 text-meta">{error}</ErrorText>}
      </div>

      <Button size="lg" onClick={submit} loading={busy} className="mt-5 w-full">
        Continue
      </Button>

      {/* The public search carries no contact details for a building, so the
          honest pointer is the office itself rather than a manager's name. */}
      <p className="mt-5 text-meta text-muted-foreground">
        Don&apos;t have the code? Ask your building&apos;s management office for the code. You can still{" "}
        {/* Goes to the municipal form, not back to the chooser — the sentence
            offers a destination, so the link should be one. */}
        <button onClick={onMunicipal} className="font-semibold text-foreground underline underline-offset-2">
          report to your local municipality
        </button>
        .
      </p>
    </div>
  )
}

export default function ReportPage() {
  return (
    <AuthProvider>
      <ReportContent />
    </AuthProvider>
  )
}
