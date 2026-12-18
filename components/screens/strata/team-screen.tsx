"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { useAuth } from "@/lib/auth-context"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { inviteResultMessage } from "@/lib/data/invite-result"
import { usePortfolioTeam, inviteCoManager, removeCoManager, type CoManager } from "@/lib/data/portfolio"
import { useStrata } from "./portal-context"
import { SectionCard, Spinner, LoadError } from "./strata-ui"
import { NotificationSettingsSheet } from "@/components/notification-settings-sheet"
import { UserMinus } from "lucide-react"
import { InitialAvatar } from "@/components/initial-avatar"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function TeamScreen() {
  const { user } = useAuth()
  const { buildings, inScope } = useStrata()
  const { data: team, isLoading, error, refetch } = usePortfolioTeam(buildings.map((b) => b.id))
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  const byBuilding = useMemo(() => {
    const m = new Map<string, CoManager[]>()
    for (const t of team) {
      const arr = m.get(t.buildingId) ?? []
      arr.push(t)
      m.set(t.buildingId, arr)
    }
    return m
  }, [team])

  if (isLoading) return <Spinner />
  if (error) return <LoadError message={error} onRetry={refetch} />

  return (
    <div className="space-y-9">
      {/* Part D's sheet, for this account: new incidents and link requests
          reach a manager by email and push, and this is where they choose. */}
      <SectionCard
        title="Your notifications"
        action={
          <Button variant="secondary" onClick={() => setNotificationsOpen(true)}>
            Email &amp; push
          </Button>
        }
      >
        <p className="text-meta text-muted-foreground">
          Choose whether building alerts — new incidents, link requests, decisions — also reach you by email or as a
          push notification on this device.
        </p>
      </SectionCard>
      {notificationsOpen && <NotificationSettingsSheet onClose={() => setNotificationsOpen(false)} />}
      <p className="text-meta text-muted-foreground">
        Managers per building. As a <strong className="text-foreground">primary</strong> manager you can invite a
        co-manager or remove one — scoped to that building only.
      </p>
      {/* The header's building picker narrows this tab like the others. */}
      {buildings.filter((b) => inScope(b.id)).map((b) => (
        <BuildingTeam
          key={b.id}
          buildingId={b.id}
          buildingName={b.name}
          isPrimary={b.isPrimary}
          members={byBuilding.get(b.id) ?? []}
          myId={user?.id ?? ""}
          onChange={refetch}
        />
      ))}
    </div>
  )
}

/** One building's managers, with invite / remove for its primary manager. Also
    manager Settings › Staff & Access, for the active building. */
export function BuildingTeam({
  buildingId,
  buildingName,
  isPrimary,
  members,
  myId,
  onChange,
}: {
  buildingId: string
  buildingName: string
  isPrimary: boolean
  members: CoManager[]
  myId: string
  onChange: () => void
}) {
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const [pendingRemove, setPendingRemove] = useState<CoManager | null>(null)

  async function invite() {
    if (!email.trim()) return toast.error("Enter the manager's email.")
    setBusy(true)
    const res = await inviteCoManager({ buildingId, buildingName, email: email.trim(), fullName: name.trim() || undefined })
    setBusy(false)
    if (res.error) return toast.error("Invite failed", { description: res.error })
    const msg = inviteResultMessage({
      email: email.trim(),
      building: buildingName,
      existingAccount: res.existingAccount === true,
      emailSent: res.emailSent === true,
      inviteUrl: res.inviteUrl,
      emailFailed: res.emailFailed,
    })
    const url = msg.inviteUrl
    toast.success(msg.title, {
      description: msg.description,
      ...(url
        ? { duration: 15000, action: { label: "Copy link", onClick: () => void navigator.clipboard.writeText(url) } }
        : {}),
    })
    setEmail("")
    setName("")
    onChange()
  }

  async function remove(m: CoManager): Promise<{ error: string | null }> {
    setRemoving(m.linkId)
    const { error } = await removeCoManager(m.linkId)
    setRemoving(null)
    if (error) return { error }
    toast.success("Manager removed from building")
    onChange()
    return { error: null }
  }

  return (
    <SectionCard
      title={
        <span className="flex flex-wrap items-center gap-x-3">
          {buildingName}
          {isPrimary && <Badge variant="info" className="font-sans">You&apos;re primary</Badge>}
        </span>
      }
    >
      <div className="divide-y divide-border">
        {members.map((m) => {
          const isSelf = m.profileId === myId
          const canRemove = isPrimary && !isSelf && members.length > 1
          return (
            <div key={m.linkId} className="flex items-center gap-3 py-4">
              <InitialAvatar name={m.name} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-body font-semibold text-foreground">{m.name}</p>
                  {m.isPrimary && (
                    <Badge>Primary</Badge>
                  )}
                  {isSelf && <span className="text-caption text-muted-foreground">(you)</span>}
                </div>
                <p className="truncate text-meta text-muted-foreground">{m.email}</p>
              </div>
              {canRemove ? (
                <Button
                  variant="quiet"
                  size="icon-sm"
                  onClick={() => setPendingRemove(m)}
                  loading={removing === m.linkId}
                  aria-label={`Remove ${m.name} from this building`}
                >
                  {removing !== m.linkId && <UserMinus className="text-destructive" />}
                </Button>
              ) : null}
            </div>
          )
        })}
        {members.length === 0 && (
          <p className="py-2 text-center text-caption text-muted-foreground">No managers on record.</p>
        )}
      </div>

      {isPrimary ? (
        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (optional)"
            aria-label="Name"
            className="min-w-0 flex-1"
          />
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="co-manager@email.com"
            aria-label="Email"
            autoCapitalize="none"
            className="min-w-0 flex-1"
          />
          <Button onClick={invite} loading={busy}>
            Invite
          </Button>
        </div>
      ) : (
        <p className="flex items-center gap-2 border-t border-border pt-4 text-meta text-muted-foreground">
          Only a primary manager of this building can change its team.
        </p>
      )}
      <ConfirmDialog
        open={pendingRemove !== null}
        onOpenChange={(o) => !o && setPendingRemove(null)}
        title="Remove from building?"
        description={`${pendingRemove?.name ?? "They"} will no longer manage ${buildingName}. Their account stays active.`}
        confirmLabel="Remove from building"
        tone="danger"
        onConfirm={async () => (pendingRemove ? remove(pendingRemove) : { error: null })}
      />
    </SectionCard>
  )
}
