"use client"

import { ErrorText } from "@/components/ui/error-text"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import Image from "next/image"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { NavBackButton } from "@/components/nav-back-button"
import { Badge } from "@/components/ui/badge"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useMyBuildingLink, requestBuildingLink, leaveBuilding } from "@/lib/data"
import { searchBuildingsPublic, type PublicBuilding } from "@/lib/data/incidents"
import { toast } from "sonner"
import { Building2, Loader2, Search } from "lucide-react"

interface LinkBuildingScreenProps {
  onBack: () => void
}

export function LinkBuildingScreen({ onBack }: LinkBuildingScreenProps) {
  // requestBuildingLink and leaveBuilding refresh the shared link themselves,
  // so this screen (and Home) re-render from the store when they return.
  const { data: link, isLoading } = useMyBuildingLink()
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [confirmingLeave, setConfirmingLeave] = useState(false)
  const [finding, setFinding] = useState(false)

  async function submit() {
    setError(null)
    if (!code.trim()) {
      setError("Enter your building code.")
      return
    }
    setLoading(true)
    const res = await requestBuildingLink(code.trim())
    setLoading(false)
    if (!res.ok) {
      setError(res.error ?? "Couldn't link to that building.")
      return
    }
    toast.success("Request sent", { description: `${res.buildingName ?? "Your building"} will review it.` })
    setCode("")
  }

  /* Runs from the confirm dialog: a refusal stays in the dialog with its reason. */
  async function leave(): Promise<{ error: string | null }> {
    const wasPending = link?.status !== "approved"
    setLoading(true)
    const { error: e } = await leaveBuilding()
    setLoading(false)
    if (e) return { error: e }
    toast(wasPending ? "Request cancelled" : "You've left the building")
    return { error: null }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar title="Building" leftAction={<NavBackButton onClick={onBack} />} />

      <main className="ios-scroll flex-1 px-4 pb-24 pt-2">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : link ? (
          <div>
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <Image
                src="/site/maple-house.webp"
                alt=""
                width={1200}
                height={600}
                sizes="(min-width: 768px) 700px, 100vw"
                className="aspect-[2/1] w-full object-cover"
              />
              <div className="p-5">
                <Badge variant={link.status === "approved" ? "success" : "warning"}>
                  {link.status === "approved" ? "Approved" : "Pending"}
                </Badge>
                <h2 className="mt-1 text-heading text-foreground">{link.buildingName}</h2>
                <p className="mt-1 text-body text-muted-foreground">
                  {link.status === "approved"
                    ? `You're a member${link.unit ? ` · Unit ${link.unit}` : ""}.`
                    : "Membership pending — your building manager will review your request."}
                </p>
                {/* Pending is not a dead end: how long, and what to do meanwhile. */}
                {link.status !== "approved" && (
                  <p className="mt-3 text-meta text-muted-foreground">
                    Usually approved within 2 days. Meanwhile, add your pets&apos; vaccine records and documents from
                    each pet&apos;s page, so your building has them the moment you&apos;re approved.
                  </p>
                )}
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => setConfirmingLeave(true)}
              loading={loading}
              className="mt-6 w-full sm:w-auto sm:px-10"
            >
              {link.status === "approved" ? "Leave building" : "Cancel request"}
            </Button>
            <p className="mt-3 text-meta text-muted-foreground">Your pets and data stay with you either way.</p>
            <ConfirmDialog
              open={confirmingLeave}
              onOpenChange={setConfirmingLeave}
              title={link.status === "approved" ? `Leave ${link.buildingName}?` : "Cancel your request?"}
              description={
                link.status === "approved"
                  ? "You'll stop seeing its rules, notices and community. To come back you'd need the building code and your manager's approval again. Your pets and data stay with you."
                  : `${link.buildingName} won't see your request any more. You can ask again with the building code. Your pets and data stay with you.`
              }
              confirmLabel={link.status === "approved" ? "Leave building" : "Cancel request"}
              cancelLabel={link.status === "approved" ? "Stay" : "Keep request"}
              tone="danger"
              onConfirm={leave}
            />
          </div>
        ) : (
          <div>
            <h2 className="text-display text-foreground">Link your building</h2>
            <p className="mt-2 text-body text-muted-foreground">
              Enter the code from your property management to join. They&apos;ll approve your request — your pets stay yours.
            </p>

            <div className="mt-6">
              <label htmlFor="building-code" className="mb-1.5 block text-meta font-semibold text-foreground">
                Building code
              </label>
              <div>
                <input
                  id="building-code"
                  type="text"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase())
                    setError(null)
                  }}
                  placeholder="e.g. MCR2026"
                  autoCapitalize="characters"
                  autoComplete="off"
                  maxLength={12}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  className="w-full rounded-md border border-input bg-card px-3.5 py-3 text-body font-semibold tracking-widest text-foreground placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                />
              </div>
              {error && <ErrorText className="mt-1.5 text-meta">{error}</ErrorText>}
              <p className="mt-2 text-meta text-muted-foreground">
                Your building manager or property management office gives out the code. It&apos;s usually on a notice
                in the lobby or in your welcome pack. If you can&apos;t find it, ask the management office.
              </p>
            </div>

            <Button onClick={submit} disabled={loading} className="mt-5 w-full">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Request to join
            </Button>

            {/* Checks the building is on Pet10x at all, before anyone goes hunting for a code. */}
            <div className="mt-6 border-t border-border pt-4">
              {finding ? (
                <FindBuilding />
              ) : (
                <button
                  type="button"
                  onClick={() => setFinding(true)}
                  className="flex min-h-11 items-center gap-2 text-meta font-semibold text-foreground underline underline-offset-4"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Find my building
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

/** One line of address, from the parts a building may or may not have filled in. */
function addressLine(b: PublicBuilding): string {
  return [b.address, b.city, b.region, b.postalCode].filter(Boolean).join(", ")
}

/**
 * Is my building on Pet10x? The same public search the report page uses. It
 * returns no code and no id, only that the building is here, so the answer
 * points to the one place a code comes from: the management office.
 */
function FindBuilding() {
  const [q, setQ] = useState("")
  const [results, setResults] = useState<PublicBuilding[]>([])
  const [searching, setSearching] = useState(false)
  const [searched, setSearched] = useState(false)

  const term = q.trim()
  const tooShort = term.length < 3

  // Debounced, as on the report page: one query per pause, not per keystroke.
  // A term too short to search clears the list in render, not here.
  useEffect(() => {
    if (tooShort) return
    let active = true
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
  }, [term, tooShort])

  return (
    <div>
      <label htmlFor="find-building" className="mb-1.5 block text-meta font-semibold text-foreground">
        Find my building
      </label>
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          id="find-building"
          type="text"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            if (e.target.value.trim().length >= 3) setSearching(true)
          }}
          placeholder="Building name, street address or postal code"
          autoComplete="off"
          autoFocus
          className="w-full rounded-md border border-input bg-card py-3 pl-11 pr-11 text-body text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
        />
        {searching && !tooShort && (
          <Loader2 className="absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </div>

      {!tooShort && results.length > 0 && (
        <>
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card px-4">
            {results.map((b, i) => (
              <li key={`${b.name}-${i}`} className="flex items-center gap-4 py-3">
                <Building2 className="h-5 w-5 flex-shrink-0 text-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-semibold text-foreground">{b.name}</span>
                  {addressLine(b) && (
                    <span className="block truncate text-meta text-muted-foreground">{addressLine(b)}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-meta text-muted-foreground">
            If yours is listed, it&apos;s on Pet10x. Ask its management office for the building code, then enter it above.
          </p>
        </>
      )}

      {!tooShort && searched && !searching && results.length === 0 && (
        <p className="mt-3 text-meta text-muted-foreground">
          No building found. It may not be on Pet10x yet, or be listed under a different name.
        </p>
      )}
    </div>
  )
}
