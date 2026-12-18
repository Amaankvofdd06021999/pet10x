"use client"

import { ErrorText } from "@/components/ui/error-text"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import Image from "next/image"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { NavBackButton } from "@/components/nav-back-button"
import { Badge } from "@/components/ui/badge"
import { useMyBuildingLink, requestBuildingLink, leaveBuilding } from "@/lib/data"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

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

  async function leave() {
    setLoading(true)
    const { error: e } = await leaveBuilding()
    setLoading(false)
    if (e) return toast.error("Couldn't leave", { description: e })
    toast("You've left the building")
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
              </div>
            </div>
            <Button variant="secondary" onClick={leave} loading={loading} className="mt-6 w-full sm:w-auto sm:px-10">
              {link.status === "approved" ? "Leave building" : "Cancel request"}
            </Button>
            <p className="mt-3 text-meta text-muted-foreground">Your pets and data stay with you either way.</p>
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
            </div>

            <Button onClick={submit} disabled={loading} className="mt-5 w-full">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Request to join
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
