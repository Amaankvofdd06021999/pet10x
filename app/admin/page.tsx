"use client"

import { useEffect, useRef, useState } from "react"
import { PortalShell } from "@/components/portal-shell"
import { AUTH_LABEL, AuthHeader, AuthShell } from "@/components/auth/auth-shell"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { NativeSelect } from "@/components/ui/select"
import { ChoiceChip } from "@/components/ui/choice-chip"
import { ToggleRow } from "@/components/ui/toggle-row"
import { StatTile } from "@/components/ui/stat-tile"
import { PasswordField } from "@/components/ui/password-field"
import { AuthProvider, useAuth } from "@/lib/auth-context"
import { PersonaSwitcher } from "@/components/persona-switcher"
import { canAccessRoute } from "@/lib/rbac"
import { Toaster } from "@/components/ui/sonner"
import { toast } from "sonner"
import { checkInviteEmail } from "@/lib/data/admin-invite"
import { inviteResultMessage } from "@/lib/data/invite-result"
import {
  useAdminBuildings,
  createBuilding,
  updateBuildingRules,
  updateBuildingDetails,
  deleteBuilding,
  setBuildingArchived,
  inviteManager,
  useAdminBusinesses,
  setBusinessTier,
  reviewBusinessVerification,
  askForVerificationInfo,
  getBusinessFootprint,
  deleteBusinessGuarded,
  useAdminManagers,
  setManagerSuspended,
  revokeManagerFromBuilding,
  useAdminMunicipalReports,
  useMunicipalities,
  setMunicipalReportStatus,
  setUserFlags,
  useAdminUsers,
  usePlatformStats,
  ADMIN_USERS_PAGE,
  type AdminBuilding,
  type AdminMunicipality,
  type AdminManager,
  type AdminBusiness,
  type AdminMunicipalReport,
  type PetRules,
} from "@/lib/data/admin"
import { BUSINESS_TIERS, awaitingReview, isTierDowngrade, tierDescription, tierLabel, type BusinessTier } from "@/lib/data/business-tier"
import { buildingSummary } from "@/lib/data/building-archive"
import {
  canDeleteBusiness,
  footprintLines,
  nameMatches,
  hasRecordsMessage,
  NAME_MISMATCH_MESSAGE,
  type BusinessFootprint,
} from "@/lib/data/business-delete"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ErrorText } from "@/components/ui/error-text"
import { LoadError } from "@/components/ui/load-error"
import { MunicipalitiesTab } from "@/components/admin/municipalities-tab"
import { ActivityTab } from "@/components/admin/activity-tab"
import { parseAdminTab, type AdminTabId } from "@/lib/admin-tab"
import { adminBadge, adminWaiting, approveGate, matchesName, rulesImpactSentence } from "@/lib/admin-overview"
import { fetchBuildingComplianceInputs } from "@/lib/admin-building-pets"
import { impactOf } from "@/components/screens/strata/bylaws-editor"
import { NeedsYou } from "@/components/ui/needs-you"
import type { NeedsYouItem } from "@/lib/needs-you"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Building2,
  Loader2,
  Store,
  BadgeCheck,
  ChevronDown,
  Lock,
  Users,
  MapPin,
  Trash2,
  AlertTriangle,
  Landmark,
  ScrollText,
  LayoutDashboard,
  UserRound,
  Search,
} from "lucide-react"
import { municipalTypeLabel } from "@/lib/data/municipal"
import { adminConfirmationMatches, personaLabels, type AdminUser } from "@/lib/data/admin-users"
import { historyStateWithout } from "@/lib/history-state"

export default function SuperAdminAccessPage() {
  return (
    <AuthProvider>
      <Gate />
      <Toaster position="top-center" />
    </AuthProvider>
  )
}

function Gate() {
  const { user, isLoading, isAuthenticated, signOut } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (!isAuthenticated) return <AdminLogin />
  if (!canAccessRoute("/admin", { role: user?.role ?? null, isSuperAdmin: user?.isSuperAdmin ?? false })) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <Lock className="h-10 w-10 text-muted-foreground" />
        <p className="text-body font-semibold text-foreground">Not authorized</p>
        <p className="max-w-xs text-meta text-muted-foreground">This account doesn&apos;t have super-admin access.</p>
        <Button variant="secondary" onClick={() => signOut()} className="mt-2">
          Sign out
        </Button>
      </div>
    )
  }
  return <Portal />
}

function AdminLogin() {
  const { signInWithPassword } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit() {
    setError(null)
    if (!email || !password) {
      setError("Enter your email and password.")
      return
    }
    setLoading(true)
    const { error: e } = await signInWithPassword(email.trim(), password)
    setLoading(false)
    if (e) setError(e)
  }

  return (
    <AuthShell>
      <AuthHeader title="Pet10x Admin" sub="Super-admin access only" />
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
          className="flex flex-col gap-5"
        >
          <div>
<label htmlFor="admin-email" className={AUTH_LABEL}>
            Email
          </label>
<Input
            id="admin-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoCapitalize="none"
          />
</div>
          <div>
<label htmlFor="admin-password" className={AUTH_LABEL}>
            Password
          </label>
<PasswordField id="admin-password" value={password} onChange={setPassword} autoComplete="current-password" />
</div>
          {error && (
            <ErrorText className="text-meta">{error}</ErrorText>
          )}
          <Button type="submit" size="lg" loading={loading} className="mt-1 w-full">
            Sign in
          </Button>
        </form>
    </AuthShell>
  )
}

const ADMIN_TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "Users", icon: UserRound },
  { id: "buildings", label: "Buildings", icon: Building2 },
  { id: "managers", label: "Managers", icon: Users },
  { id: "businesses", label: "Businesses", icon: Store },
  { id: "reports", label: "City reports", icon: Landmark },
  { id: "municipalities", label: "Municipalities", icon: MapPin },
  { id: "activity", label: "Activity", icon: ScrollText },
] as const satisfies readonly { id: AdminTabId; label: string; icon: unknown }[]
type AdminTab = AdminTabId
type BusinessFilter = "review" | "all"
type ReportFilter = "new" | "all"
/** A list read once in Portal and handed to the tabs that show it. */
type ListQuery<T> = { data: T[]; isLoading: boolean; error: string | null; refetch: () => void }

function Portal() {
  const { user, signOut } = useAuth()
  const [tab, setTab] = useState<AdminTab>("overview")

  // The tab lives in `?tab=` so a refresh or a shared link lands where it was.
  // Read after mount, never during render, so the server HTML matches.
  useEffect(() => {
    const t = parseAdminTab(new URLSearchParams(window.location.search).get("tab"))
    if (t) setTab(t)
  }, [])
  const pickTab = (t: AdminTab) => {
    setTab(t)
    const url = new URL(window.location.href)
    url.searchParams.set("tab", t)
    window.history.replaceState(historyStateWithout(window.history.state), "", url)
  }

  // The two queues that wait on an admin are read once, here, so the overview,
  // the tab badges and the tabs themselves always show the same rows.
  const businesses = useAdminBusinesses()
  const reports = useAdminMunicipalReports()
  const waiting = adminWaiting(businesses.data, reports.data)
  const [businessFilter, setBusinessFilter] = useState<BusinessFilter>("review")
  const [reportFilter, setReportFilter] = useState<ReportFilter>("all")
  const items = ADMIN_TABS.map((t) => ({
    ...t,
    badge:
      t.id === "businesses"
        ? adminBadge(waiting.businesses, businesses)
        : t.id === "reports"
          ? adminBadge(waiting.reports, reports)
          : undefined,
  }))

  return (
    <PortalShell
      area="Admin"
      items={items}
      phoneTabs={["overview", "users", "buildings", "businesses"]}
      active={tab}
      onSelect={(id) => pickTab(id as AdminTab)}
      user={{ name: user?.name ?? "Pet10x Admin", detail: user?.email, avatar: user?.avatar }}
      onSignOut={() => void signOut()}
      // The console is its own shell, so without this an admin who is also a
      // resident has no route back to their own pets.
      navFooter={<PersonaSwitcher className="mb-3 w-full" />}
      more={() => <PersonaSwitcher className="w-full" />}
      title={ADMIN_TABS.find((t) => t.id === tab)?.label}
      subtitle={tab === "overview" ? "Pet10x Admin" : undefined}
    >
        {tab === "overview" ? (
          <Overview
            businesses={businesses}
            reports={reports}
            waiting={waiting}
            onOpen={(t, filter) => {
              if (t === "businesses" && filter) setBusinessFilter(filter as BusinessFilter)
              if (t === "reports" && filter) setReportFilter(filter as ReportFilter)
              pickTab(t)
            }}
          />
        ) : tab === "users" ? (
          <UsersTab />
        ) : tab === "buildings" ? (
          <Buildings />
        ) : tab === "managers" ? (
          <Managers />
        ) : tab === "businesses" ? (
          <Businesses query={businesses} filter={businessFilter} setFilter={setBusinessFilter} />
        ) : tab === "reports" ? (
          <MunicipalReports query={reports} filter={reportFilter} setFilter={setReportFilter} />
        ) : tab === "municipalities" ? (
          <MunicipalitiesTab />
        ) : (
          <ActivityTab />
        )}
    </PortalShell>
  )
}

const RULE_TOGGLES: { key: keyof PetRules; label: string }[] = [
  { key: "requires_registry", label: "Requires pet registration" },
  { key: "require_rabies", label: "Rabies vaccination required" },
  { key: "require_core_vaccines", label: "Core vaccines required" },
  { key: "require_license", label: "Municipal license required" },
  { key: "require_insurance", label: "Liability insurance required" },
  { key: "require_spay_neuter", label: "Spay/neuter required" },
]

const EMPTY_FORM = { name: "", code: "", address: "", city: "", region: "" }

function Buildings() {
  const { data: buildings, isLoading, error, refetch } = useAdminBuildings()
  const municipalities = useMunicipalities()
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [rules, setRules] = useState<PetRules>({ requires_registry: true })
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState("")
  const shown = buildings.filter((b) => matchesName(search, b.name))

  async function create() {
    if (!form.name.trim() || !form.code.trim()) {
      toast.error("Name and code are required.")
      return
    }
    setSaving(true)
    const { error: err } = await createBuilding({ ...form, rules })
    setSaving(false)
    if (err) return toast.error("Couldn't create", { description: err })
    toast.success("Building created")
    setForm(EMPTY_FORM)
    setRules({ requires_registry: true })
    setCreating(false)
    refetch()
  }

  return (
    <div>
      <Button variant={creating ? "secondary" : "primary"} onClick={() => setCreating((v) => !v)} className="mb-6">
        {creating ? "Close" : "Create building"}
      </Button>

      {creating && (
        <div className="mb-8 flex max-w-2xl flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-6">
          <AdminInput placeholder="Building name" value={form.name} onChange={(v) => setForm((p) => ({ ...p, name: v }))} />
          <AdminInput
            label="Building code"
            placeholder="Building code (e.g. MCR2026)"
            value={form.code}
            onChange={(v) => setForm((p) => ({ ...p, code: v.toUpperCase() }))}
          />
          <AdminInput placeholder="Address" value={form.address} onChange={(v) => setForm((p) => ({ ...p, address: v }))} />
          <div className="grid grid-cols-2 gap-4">
            <AdminInput placeholder="City" value={form.city} onChange={(v) => setForm((p) => ({ ...p, city: v }))} />
            <AdminInput label="Region" placeholder="Region (e.g. BC)" value={form.region} onChange={(v) => setForm((p) => ({ ...p, region: v }))} />
          </div>
          <div>
            <p className="mt-2 font-headline text-title font-semibold text-foreground">Pet rules</p>
            <div className="divide-y divide-border">
              {RULE_TOGGLES.map((r) => (
                <ToggleRow key={r.key} label={r.label} checked={!!rules[r.key]} onChange={() => setRules((p) => ({ ...p, [r.key]: !p[r.key] }))} />
              ))}
            </div>
          </div>
          <Button onClick={create} loading={saving} className="sm:self-start">
            Create building
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={refetch} />
      ) : buildings.length === 0 ? (
        <p className="py-8 text-center text-meta text-muted-foreground">No buildings yet.</p>
      ) : (
        <>
          <SearchField value={search} onChange={setSearch} placeholder="Search buildings by name" />
          {shown.length === 0 ? (
            <p className="py-8 text-center text-meta text-muted-foreground">No building matches “{search.trim()}”.</p>
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border bg-card">
              {shown.map((b) => (
                <BuildingCard key={b.id} building={b} municipalities={municipalities} onChange={refetch} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function BuildingCard({
  building,
  municipalities,
  onChange,
}: {
  building: AdminBuilding
  municipalities: AdminMunicipality[]
  onChange: () => void
}) {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [rules, setRules] = useState<PetRules>(building.rules)
  const [editing, setEditing] = useState(false)
  const [details, setDetails] = useState({
    name: building.name,
    code: building.code,
    address: building.address ?? "",
    city: building.city ?? "",
    region: building.region ?? "",
    municipalityId: building.municipalityId ?? "",
  })
  const municipalityName = municipalities.find((m) => m.id === building.municipalityId)?.name
  const [busy, setBusy] = useState(false)

  async function invite() {
    const checked = checkInviteEmail(email)
    if (!checked.ok) {
      toast.error(checked.error)
      return
    }
    setBusy(true)
    const res = await inviteManager({
      buildingId: building.id,
      buildingName: building.name,
      email: checked.email,
      fullName: name.trim() || undefined,
    })
    setBusy(false)
    // The route and client already turn raw errors into the "Couldn't invite" line.
    if (res.error) return toast.error(res.error)

    const msg = inviteResultMessage({
      email: checked.email,
      building: building.name,
      existingAccount: res.existingAccount === true,
      emailSent: res.emailSent === true,
      inviteUrl: res.inviteUrl,
      emailFailed: res.emailFailed,
      noun: "manager",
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

  // "Save rules" changes every resident's compliance in the building at once,
  // so it asks first, with the same impact preview the strata bylaw editor
  // shows. A failure stays in the dialog.
  async function saveRules(): Promise<{ error: string | null }> {
    setBusy(true)
    const { error } = await updateBuildingRules(building.id, rules)
    setBusy(false)
    if (error) return { error }
    toast.success("Rules updated")
    onChange()
    return { error: null }
  }

  const [preview, setPreview] = useState<
    { state: "loading" } | { state: "error"; message: string } | { state: "ready"; sentence: string }
  >({ state: "loading" })
  const previewRequest = useRef(0)
  async function loadPreview() {
    const ticket = ++previewRequest.current
    setPreview({ state: "loading" })
    const { data, error } = await fetchBuildingComplianceInputs(building.id)
    if (ticket !== previewRequest.current) return
    setPreview(
      data
        ? { state: "ready", sentence: rulesImpactSentence(impactOf(data, building.rules, rules)) }
        : { state: "error", message: error ?? "Couldn't load this building's pets." },
    )
  }

  async function saveDetails() {
    if (!details.name.trim() || !details.code.trim()) {
      toast.error("Name and code are required.")
      return
    }
    setBusy(true)
    const { error } = await updateBuildingDetails(building.id, {
      ...details,
      municipalityId: details.municipalityId || null,
    })
    setBusy(false)
    if (error) return toast.error("Couldn't save", { description: error })
    toast.success("Building updated")
    setEditing(false)
    onChange()
  }

  // One dialog at a time: which question is being asked of this building.
  const [asking, setAsking] = useState<"delete" | "archive" | "restore" | "rules" | null>(null)
  const summary = building.counts ? buildingSummary(building.counts) : null

  async function remove(): Promise<{ error: string | null }> {
    const { error } = await deleteBuilding(building.id)
    if (error) return { error }
    toast.success("Building deleted")
    onChange()
    return { error: null }
  }

  async function archive(archived: boolean): Promise<{ error: string | null }> {
    const { error } = await setBuildingArchived(building.id, archived)
    if (error) return { error }
    toast.success(archived ? "Building archived" : "Building restored")
    onChange()
    return { error: null }
  }

  return (
    <div>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 truncate text-body font-semibold">
            <span className="truncate">{building.name}</span>
            {building.archivedAt && (
              <Badge className="flex-shrink-0">Archived</Badge>
            )}
          </p>
          <p className="text-meta text-muted-foreground">
            {building.code}
            {building.city ? ` · ${building.city}` : ""}
            {building.region ? `, ${building.region}` : ""}
          </p>
        </div>
        <ChevronDown className={`h-5 w-5 flex-shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="max-w-2xl px-4 pb-6 sm:px-5">
          <div className="mb-1 flex items-center justify-between border-t border-border pt-4">
            <p className="text-body font-semibold text-foreground">Building details</p>
            <Button variant="quiet" size="sm" onClick={() => setEditing((v) => !v)}>
              {editing ? "Cancel" : "Edit"}
            </Button>
          </div>
          {editing ? (
            <div className="flex flex-col gap-4">
              <AdminInput placeholder="Building name" value={details.name} onChange={(v) => setDetails((p) => ({ ...p, name: v }))} />
              <AdminInput
                placeholder="Building code"
                value={details.code}
                onChange={(v) => setDetails((p) => ({ ...p, code: v.toUpperCase() }))}
              />
              <AdminInput placeholder="Address" value={details.address} onChange={(v) => setDetails((p) => ({ ...p, address: v }))} />
              <div className="grid grid-cols-2 gap-4">
                <AdminInput placeholder="City" value={details.city} onChange={(v) => setDetails((p) => ({ ...p, city: v }))} />
                <AdminInput placeholder="Region" value={details.region} onChange={(v) => setDetails((p) => ({ ...p, region: v }))} />
              </div>
              {/* Decides which city's report summary its managers see. Only an
                  admin can set it — a manager who could would read any city's. */}
              <label className="flex flex-col gap-1.5 text-meta font-semibold text-foreground">
                Municipality (for city reports)
                <NativeSelect
                  value={details.municipalityId}
                  onChange={(e) => setDetails((p) => ({ ...p, municipalityId: e.target.value }))}
                >
                  <option value="">Not set — managers see no city reports</option>
                  {municipalities.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                      {m.region ? `, ${m.region}` : ""}
                    </option>
                  ))}
                </NativeSelect>
              </label>
              <Button size="sm" onClick={saveDetails} disabled={busy} className="mt-1">
                Save details
              </Button>
            </div>
          ) : (
            <p className="text-meta text-muted-foreground">
              {building.address || "No address"}
              {building.city ? ` · ${building.city}` : ""}
              {building.region ? `, ${building.region}` : ""}
              {` · City reports: ${municipalityName ?? "no municipality set"}`}
            </p>
          )}

          <p className="mb-3 mt-6 border-t border-border pt-6 text-body font-semibold text-foreground">Invite a manager</p>
          <div className="flex flex-col gap-4">
            <AdminInput placeholder="Manager name (optional)" value={name} onChange={setName} />
            <div className="flex items-end gap-2">
              <AdminInput label="Manager email" placeholder="manager@email.com" value={email} onChange={setEmail} />
              <Button onClick={invite} loading={busy}>
                Invite
              </Button>
            </div>
          </div>
          <p className="mt-6 border-t border-border pt-6 text-body font-semibold text-foreground">Pet rules</p>
          <div>
            <div className="divide-y divide-border">
              {RULE_TOGGLES.map((r) => (
                <ToggleRow key={r.key} label={r.label} checked={!!rules[r.key]} onChange={() => setRules((p) => ({ ...p, [r.key]: !p[r.key] }))} />
              ))}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setAsking("rules")
                void loadPreview()
              }}
              disabled={busy}
              className="mt-3"
            >
              Save rules
            </Button>
          </div>

          {/* Archive is the answer for any building with history; Delete exists
              only for one nobody has used — a used one would be refused by
              its foreign keys, and those rows are other people's records. */}
          <div className="mt-6 border-t border-border pt-4" />
          {summary && <p className="text-meta text-muted-foreground">{summary}</p>}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setAsking(building.archivedAt ? "restore" : "archive")}
            disabled={busy}
            className="mr-2 mt-3"
          >
            {building.archivedAt ? (
              "Restore building"
            ) : (
              "Archive building"
            )}
          </Button>
          {(building.historyFailed || building.activityFailed) && (
            <ErrorText className="mt-2 text-meta">
              Couldn&apos;t load this building&apos;s history
              {building.historyFailed ? ", so Delete isn't offered" : ", so residents and cases are left out"}. Reload to try again.
            </ErrorText>
          )}
          {!building.hasHistory && (
            <Button variant="secondary" size="sm" onClick={() => setAsking("delete")} disabled={busy} className="mt-3 text-destructive">
              Delete building
            </Button>
          )}
        </div>
      )}
      {asking === "rules" && (
        <ConfirmDialog
          open
          onOpenChange={(o) => {
            if (!o) setAsking(null)
          }}
          title={`Save pet rules for ${building.name}?`}
          description={
            preview.state === "loading" ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Checking what this changes for its pets…
              </span>
            ) : preview.state === "error" ? (
              <span className="flex flex-col items-start gap-1.5">
                <span>{preview.message} The preview is missing, but you can still save.</span>
                <Button variant="secondary" size="sm" onClick={() => void loadPreview()}>
                  Try again
                </Button>
              </span>
            ) : (
              <span className="flex flex-col gap-2">
                <span className="font-semibold text-foreground">{preview.sentence}</span>
                <span>Pets in this building are checked against the new rules straight away.</span>
              </span>
            )
          }
          confirmLabel="Save rules"
          confirmDisabled={preview.state === "loading"}
          onConfirm={saveRules}
        />
      )}
      {asking && asking !== "rules" && (
        <ConfirmDialog
          open
          onOpenChange={(o) => {
            if (!o) setAsking(null)
          }}
          title={
            asking === "delete" ? `Delete ${building.name}?` : asking === "archive" ? `Archive ${building.name}?` : `Restore ${building.name}?`
          }
          description={
            asking === "delete" ? (
              "Nothing references it — no units, residents, managers, pets or records — so only the building itself is removed. This can't be undone."
            ) : asking === "archive" ? (
              <span className="flex flex-col gap-2">
                {summary && <span className="font-semibold text-foreground">It holds {summary}.</span>}
                <span>
                  Residents will no longer be able to join it or file reports with its code, and it disappears from search and from the strata portfolio.
                  Its managers see it marked archived and can no longer change its settings. Its residents, pets, cases and fines are kept, and you can
                  restore it.
                </span>
              </span>
            ) : (
              "Its code works again for joining and reporting."
            )
          }
          confirmLabel={asking === "delete" ? "Delete building" : asking === "archive" ? "Archive building" : "Restore building"}
          tone={asking === "restore" ? "default" : "danger"}
          onConfirm={() => (asking === "delete" ? remove() : archive(asking === "archive"))}
        />
      )}
    </div>
  )
}

function Managers() {
  const [city, setCity] = useState("")
  const [region, setRegion] = useState("")
  // Fetch the whole roster and filter here — options stay stable, so picking a
  // city doesn't collapse the list of cities you can switch to.
  const { data: allManagers, isLoading, error, refetch } = useAdminManagers()
  const [busy, setBusy] = useState<string | null>(null)

  const cityOptions = Array.from(new Set(allManagers.map((m) => m.building.city).filter((c): c is string => !!c))).sort()
  const regionOptions = Array.from(new Set(allManagers.map((m) => m.building.region).filter((r): r is string => !!r))).sort()

  const managers = allManagers
    .filter((m) => (city ? m.building.city === city : true))
    .filter((m) => (region ? m.building.region === region : true))

  // Suspending takes the whole account, not just this row's building, so it
  // asks first; unsuspending restores access and needs no question.
  const [suspending, setSuspending] = useState<AdminManager | null>(null)
  const [revoking, setRevoking] = useState<AdminManager | null>(null)

  async function setSuspended(m: AdminManager): Promise<{ error: string | null }> {
    setBusy(m.linkId)
    const { error: err } = await setManagerSuspended(m.id, !m.isSuspended)
    setBusy(null)
    if (err) return { error: err }
    toast.success(m.isSuspended ? "Manager access restored" : "Manager suspended", {
      description: m.isSuspended ? `${m.name} can sign in again.` : `${m.name} is locked out of every building and dashboard.`,
    })
    refetch()
    return { error: null }
  }

  async function revoke(m: AdminManager): Promise<{ error: string | null }> {
    setBusy(m.linkId)
    const { error: err } = await revokeManagerFromBuilding(m.linkId)
    setBusy(null)
    if (err) return { error: err }
    toast.success("Manager removed from building")
    refetch()
    return { error: null }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="text-meta font-semibold text-foreground">
          Filter by location
        </div>
        <NativeSelect
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="sm:w-48"
        >
          <option value="">All cities</option>
          {cityOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="sm:w-48"
        >
          <option value="">All regions</option>
          {regionOptions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </NativeSelect>
        {(city || region) && (
          <Button
            variant="quiet"
            size="sm"
            onClick={() => {
              setCity("")
              setRegion("")
            }}
          >
            Clear
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={refetch} />
      ) : managers.length === 0 ? (
        <p className="py-8 text-center text-meta text-muted-foreground">
          {allManagers.length === 0 ? "No managers yet — invite one from a building." : "No managers match this filter."}
        </p>
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {managers.map((m) => (
            <div key={m.linkId} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2">
                  <p className="truncate text-body font-semibold">{m.name}</p>
                  {m.isPrimary && (
                    <Badge>Primary</Badge>
                  )}
                  {m.isSuspended && (
                    <Badge variant="danger">Suspended</Badge>
                  )}
                </div>
                <p className="truncate text-meta text-muted-foreground">{m.email}</p>
                <p className="truncate text-meta text-muted-foreground">
                  {m.building.name} · {m.building.code}
                  {m.building.city ? ` · ${m.building.city}` : ""}
                  {m.building.region ? `, ${m.building.region}` : ""}
                </p>
              </div>
              <div className="flex flex-shrink-0 items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (m.isSuspended) {
                      void setSuspended(m).then((r) => r.error && toast.error("Action failed", { description: r.error }))
                    } else setSuspending(m)
                  }}
                  loading={busy === m.linkId}
                >
                  {m.isSuspended ? "Unsuspend" : "Suspend"}
                </Button>
                <Button
                  variant="quiet"
                  size="icon-sm"
                  onClick={() => setRevoking(m)}
                  disabled={busy === m.linkId}
                  title="Remove from this building"
                  aria-label="Remove from this building"
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
      {suspending && (
        <ConfirmDialog
          open
          onOpenChange={(o) => {
            if (!o) setSuspending(null)
          }}
          title={`Suspend ${suspending.name}?`}
          description="They are signed out of every building, business and console — every building they manage, not only this one. You can unsuspend them later."
          confirmLabel="Suspend"
          tone="danger"
          onConfirm={() => setSuspended(suspending)}
        />
      )}
      {revoking && (
        <ConfirmDialog
          open
          onOpenChange={(o) => {
            if (!o) setRevoking(null)
          }}
          title={`Remove ${revoking.name} from ${revoking.building.name}?`}
          description="Their account stays active."
          confirmLabel="Remove from building"
          tone="danger"
          onConfirm={() => revoke(revoking)}
        />
      )}
    </div>
  )
}

/**
 * Businesses and clinics, by tier. The select sets the tier through
 * admin_set_business_tier; an open verification request (a clinic's "Request
 * verification") is approved — tier verified — or rejected with a note the
 * clinic sees on its banner. "Awaiting review" is the queue: open requests and
 * businesses nobody has listed yet.
 */
function Businesses({
  query,
  filter,
  setFilter,
}: {
  query: ListQuery<AdminBusiness>
  filter: BusinessFilter
  setFilter: (f: BusinessFilter) => void
}) {
  const { data: businesses, isLoading, error, refetch } = query
  const [busy, setBusy] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  // The card decides whether a note is owed (a downgrade) and what to show on
  // failure; this only writes and reports.
  async function changeTier(b: AdminBusiness, tier: BusinessTier, note?: string): Promise<{ error: string | null }> {
    if (tier === b.tier) return { error: null }
    setBusy(b.id)
    const { error: err } = await setBusinessTier(b.id, tier, note)
    setBusy(null)
    if (err) return { error: err }
    toast.success(`${b.name} is now ${tierLabel(tier)}`)
    refetch()
    return { error: null }
  }

  // Does not toast a failure: each caller shows it where the admin is looking
  // (the Approve dialog's own error line, or a toast for Reject), so it is
  // said once.
  async function review(b: AdminBusiness, approve: boolean, note?: string): Promise<{ error: string | null }> {
    if (!b.openRequest) return { error: "There is no open request to decide." }
    setBusy(b.id)
    const { error: err } = await reviewBusinessVerification(b.openRequest.id, approve, note)
    setBusy(null)
    if (err) return { error: err }
    toast.success(approve ? `${b.name} is verified` : "Request rejected")
    refetch()
    return { error: null }
  }

  async function askForInfo(b: AdminBusiness, note: string | null): Promise<{ error: string | null }> {
    if (!b.openRequest) return { error: "There is no open request to ask about." }
    const { error: err } = await askForVerificationInfo(b.openRequest.id, note ?? "")
    if (err) return { error: err }
    toast.success(`Asked ${b.name} for more information`)
    refetch()
    return { error: null }
  }

  // Delete asks admin_business_footprint what the business holds before
  // offering anything, and admin_delete_business decides (20261015000002):
  // the name typed, no clinic records, no open bookings. No counts, no Delete.
  const [deleting, setDeleting] = useState<AdminBusiness | null>(null)
  const [footprint, setFootprint] = useState<
    { state: "loading" } | { state: "error"; message: string } | { state: "ready"; data: BusinessFootprint }
  >({ state: "loading" })

  // Only the latest request may answer: closing one dialog and opening another
  // must not show the first business's counts under the second's name.
  const footprintRequest = useRef(0)
  async function loadFootprint(id: string) {
    const ticket = ++footprintRequest.current
    setFootprint({ state: "loading" })
    const { data, error: err } = await getBusinessFootprint(id)
    if (ticket !== footprintRequest.current) return
    setFootprint(data ? { state: "ready", data } : { state: "error", message: err ?? "Couldn't load what this business holds." })
  }

  function startDelete(b: AdminBusiness) {
    setDeleting(b)
    void loadFootprint(b.id)
  }

  async function confirmDelete(b: AdminBusiness, typed: string | null): Promise<{ error: string | null }> {
    // The database checks the name too; this saves a round trip for a typo.
    if (!nameMatches(typed ?? "", b.name)) return { error: NAME_MISMATCH_MESSAGE }
    const { error: err, footprint: latest } = await deleteBusinessGuarded(b.id, typed ?? "", b.tier)
    if (err) {
      // has_records carries the counts as they are now — show those.
      if (latest) setFootprint({ state: "ready", data: latest })
      return { error: err }
    }
    toast.success(`${b.name} deleted`)
    refetch()
    return { error: null }
  }

  async function registerInstead(b: AdminBusiness) {
    setDeleting(null)
    setBusy(b.id)
    // No note: admin_set_business_tier appends it to the owner's notification,
    // and the owner has no reason to learn a delete was considered.
    const { error: err } = await setBusinessTier(b.id, "registered")
    setBusy(null)
    if (err) return toast.error("Couldn't change the tier", { description: err })
    toast.success(`${b.name} is now Registered`)
    refetch()
  }

  if (isLoading)
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  if (error) return <LoadError message={error} onRetry={refetch} />
  if (businesses.length === 0) return <p className="py-8 text-center text-meta text-muted-foreground">No businesses yet.</p>

  const waiting = businesses.filter((b) => awaitingReview({ tier: b.tier, openRequest: b.openRequest !== null }))
  const shown = (filter === "review" ? waiting : businesses).filter((b) => matchesName(search, b.name))

  return (
    <div>
      <SearchField value={search} onChange={setSearch} placeholder="Search businesses by name" />
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            ["review", `Awaiting review (${waiting.length})`],
            ["all", `All (${businesses.length})`],
          ] as const
        ).map(([id, label]) => (
          <ChoiceChip key={id} selected={filter === id} onClick={() => setFilter(id)}>
            {label}
          </ChoiceChip>
        ))}
      </div>
      {shown.length === 0 && (
        <p className="py-8 text-center text-meta text-muted-foreground">
          {search.trim() ? `No business matches “${search.trim()}”.` : "Nothing is waiting for review."}
        </p>
      )}
      {shown.length > 0 && (
      <div className="divide-y divide-border rounded-lg border border-border bg-card">
      {shown.map((b) => (
        <BusinessCard
          key={b.id}
          business={b}
          busy={busy === b.id}
          onTier={(t, note) => changeTier(b, t, note)}
          onReview={(approve, note) => review(b, approve, note)}
          onAsk={(note) => askForInfo(b, note)}
          onRemove={() => startDelete(b)}
        />
      ))}
      </div>
      )}
      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleting(null)
          }}
          title={`Delete ${deleting.name}?`}
          description={
            <DeleteFootprint footprint={footprint} tier={deleting.tier} onRetry={() => loadFootprint(deleting.id)} />
          }
          confirmLabel="Delete business"
          tone="danger"
          confirmDisabled={footprint.state !== "ready" || !canDeleteBusiness(footprint.data)}
          reason={{
            label: `Type ${deleting.name} to confirm`,
            required: true,
            placeholder: deleting.name,
            requiredMessage: "Type the business's name to confirm.",
          }}
          secondaryAction={
            deleting.tier === "registered"
              ? undefined
              : { label: "Set tier to Registered instead", onClick: () => void registerInstead(deleting) }
          }
          onConfirm={(typed) => confirmDelete(deleting, typed)}
        />
      )}
    </div>
  )
}

/**
 * What the business holds, inside the delete confirmation. Loading and failure
 * are said plainly — Delete stays disabled until the counts are in.
 */
function DeleteFootprint({
  footprint,
  tier,
  onRetry,
}: {
  footprint: { state: "loading" } | { state: "error"; message: string } | { state: "ready"; data: BusinessFootprint }
  tier: BusinessTier
  onRetry: () => void
}) {
  if (footprint.state === "loading") {
    return (
      <span className="flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin" /> Checking what this business holds…
      </span>
    )
  }
  if (footprint.state === "error") {
    return (
      <span className="flex flex-col items-start gap-1.5">
        <span>{footprint.message}</span>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </span>
    )
  }
  const fp = footprint.data
  return (
    <span className="flex flex-col gap-2">
      <span>Deleting removes the business and everything it holds. This can&apos;t be undone. It holds:</span>
      <span className="flex flex-col">
        {footprintLines(fp).map((line) => (
          <span key={line}>· {line}</span>
        ))}
      </span>
      {/* A span, not ErrorText: this sits inside the dialog's description <p>. */}
      {!canDeleteBusiness(fp) && (
        <span role="alert" className="flex items-start gap-1.5 font-semibold text-foreground">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-destructive" aria-hidden="true" />
          {hasRecordsMessage(tier)}
        </span>
      )}
    </span>
  )
}

function BusinessCard({
  business: b,
  busy,
  onTier,
  onReview,
  onAsk,
  onRemove,
}: {
  business: AdminBusiness
  busy: boolean
  onTier: (tier: BusinessTier, note?: string) => Promise<{ error: string | null }>
  onReview: (approve: boolean, note?: string) => Promise<{ error: string | null }>
  onAsk: (note: string | null) => Promise<{ error: string | null }>
  onRemove: () => void
}) {
  const [rejecting, setRejecting] = useState(false)
  const [approving, setApproving] = useState(false)
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState("")
  // The select only stages a choice; "Apply" writes it, and a downgrade asks
  // for the note the business will see first.
  const [staged, setStaged] = useState<BusinessTier>(b.tier)
  const [downgrading, setDowngrading] = useState(false)
  useEffect(() => {
    setStaged(b.tier)
  }, [b.tier])
  const req = b.openRequest
  // Verified unlocks shared medical records, so it needs something to verify.
  const hasLicence = Boolean(req?.licenceNumber?.trim())
  // Nothing uploads a verification document yet (lib/data/clinic/verification.ts:
  // no storage bucket admits one, so document_path stays null), and there is
  // no signed-URL path to open one with. So there is no "View document" here:
  // Approve asks first instead, saying there is nothing to look at. When a
  // bucket and a signer exist, set `viewable` and Approve waits for the open.
  const gate = approveGate({ attached: Boolean(req?.documentPath), viewable: false, opened: false })

  return (
    <div className="px-4 py-5 sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-body font-semibold">
            {b.name}
            {b.isVerified && <BadgeCheck className="h-4 w-4 flex-shrink-0 text-success" aria-label="Verified" />}
          </p>
          <p className="text-meta text-muted-foreground">{b.category}</p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1.5">
          {busy && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          <label className="sr-only" htmlFor={`tier-${b.id}`}>
            Tier for {b.name}
          </label>
          <NativeSelect
            id={`tier-${b.id}`}
            value={staged}
            disabled={busy}
            onChange={(e) => setStaged(e.target.value as BusinessTier)}
            className="w-36"
          >
            {BUSINESS_TIERS.map((t) => (
              <option key={t} value={t}>
                {tierLabel(t)}
              </option>
            ))}
          </NativeSelect>
          {staged !== b.tier && (
            <Button
              size="sm"
              onClick={async () => {
                if (isTierDowngrade(b.tier, staged)) return setDowngrading(true)
                const { error: err } = await onTier(staged)
                if (err) toast.error("Couldn't change the tier", { description: err })
              }}
              disabled={busy}
            >
              Apply
            </Button>
          )}
          {/* Delete sits behind More, away from Apply and the verify buttons.
              Not modal, so the delete dialog it opens takes focus cleanly. */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild disabled={busy}>
              <Button variant="secondary" size="sm" aria-label={`More actions for ${b.name}`}>
                More <ChevronDown aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onSelect={onRemove} aria-label={`Delete ${b.name}…`}>
                <Trash2 aria-hidden="true" /> Delete…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <p className="mt-2 text-meta text-muted-foreground">{tierDescription(b.tier)}</p>

      {b.openRequest && (
        <div className="mt-4 border-t border-border pt-4">
          <p className="flex items-center gap-2 text-body font-semibold text-foreground">
            <span aria-hidden="true" className="size-2 flex-shrink-0 rounded-full bg-warning" />
            Verification requested{" "}
            {new Date(b.openRequest.createdAt).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" })}
          </p>
          {b.openRequest.status === "needs_info" && (
            <p className="mt-0.5 text-meta text-muted-foreground">
              Waiting on the business. You asked: {b.openRequest.note}
            </p>
          )}
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-meta">
            <RequestFact label="Licence number" value={b.openRequest.licenceNumber} />
            <RequestFact label="Issuing body" value={b.openRequest.issuingBody} />
            <RequestFact label="Contact" value={b.openRequest.contactName} />
            <RequestFact label="Phone" value={b.openRequest.contactPhone} />
            <RequestFact
              label="Document"
              value={b.openRequest.documentPath ? "Attached — can't be opened here yet" : null}
              empty="None uploaded"
            />
            <RequestFact label="Owner" value={b.owner?.name ?? null} empty="Not available" />
            <RequestFact label="Owner email" value={b.owner?.email || null} empty="Not available" />
          </dl>
          {rejecting ? (
            <div className="mt-4 flex flex-col gap-3">
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={2000}
                placeholder="Why not? The business sees this."
              />
              <div className="flex gap-1.5">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={async () => {
                    const { error: err } = await onReview(false, note)
                    if (err) return toast.error("Couldn't record the decision", { description: err })
                    setRejecting(false)
                    setNote("")
                  }}
                  disabled={busy || !note.trim()}
                >
                  Reject request
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setRejecting(false)} disabled={busy}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={() => setApproving(true)}
                disabled={busy || !hasLicence || gate === "open-first"}
                aria-describedby={!hasLicence || gate === "open-first" ? `need-licence-${b.id}` : undefined}
              >
                Approve — verify
              </Button>
              {b.openRequest.status !== "needs_info" && (
                <Button variant="secondary" size="sm" onClick={() => setAsking(true)} disabled={busy}>
                  Ask for info
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={() => setRejecting(true)} disabled={busy}>
                Reject
              </Button>
            </div>
          )}
          {!rejecting && (!hasLicence || gate === "open-first") && (
            <p id={`need-licence-${b.id}`} className="mt-1 text-meta text-muted-foreground">
              {!hasLicence ? "Needs a licence number" : "Open the licence first"}
            </p>
          )}
        </div>
      )}
      {approving && (
        <ConfirmDialog
          open
          onOpenChange={setApproving}
          title={`Verify ${b.name}?`}
          description={
            gate === "ready" ? (
              "Verified clinics can receive shared medical records and emergency access."
            ) : (
              <span className="flex flex-col gap-2">
                <span className="flex items-start gap-1.5 font-semibold text-foreground">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-warning-foreground" aria-hidden="true" />
                  {gate === "confirm-unopenable" ? "The licence document can't be opened here" : "No licence uploaded"}
                </span>
                <span>
                  Check licence {req?.licenceNumber ?? ""}
                  {req?.issuingBody ? ` with ${req.issuingBody}` : " with the issuing body"} before you verify.
                </span>
                <span>Verified clinics can receive shared medical records and emergency access.</span>
              </span>
            )
          }
          confirmLabel="Verify"
          onConfirm={() => onReview(true)}
        />
      )}
      {downgrading && (
        <ConfirmDialog
          open
          onOpenChange={(o) => {
            setDowngrading(o)
            // Cancelled: the select goes back to the real tier rather than
            // sitting on a choice that was never applied.
            if (!o) setStaged(b.tier)
          }}
          title={`Change ${b.name} from ${tierLabel(b.tier)} to ${tierLabel(staged)}?`}
          description={`Moving down takes away what ${tierLabel(b.tier)} unlocks. The business owner is told, with your note.`}
          confirmLabel="Change tier"
          tone="danger"
          reason={{ label: "Note (the business sees this)", required: true, placeholder: "Why is the tier changing?" }}
          onConfirm={(reason) => onTier(staged, reason ?? undefined)}
        />
      )}
      {asking && (
        <ConfirmDialog
          open
          onOpenChange={setAsking}
          title={`Ask ${b.name} for more information?`}
          description="They see your question on their verification banner."
          confirmLabel="Send question"
          reason={{
            label: "What do you need from them?",
            required: true,
            placeholder: "For example, the licence number on your certificate",
            requiredMessage: "Add your question — the clinic will see it.",
          }}
          onConfirm={onAsk}
        />
      )}
    </div>
  )
}

function RequestFact({ label, value, empty = "Not given" }: { label: string; value: string | null; empty?: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={value ? "break-words font-medium text-foreground" : "text-muted-foreground"}>{value || empty}</dd>
    </>
  )
}

/**
 * City reports. Pet10x files nothing with any city; this is where an admin
 * records that a report has been looked at (acknowledged) or is finished with
 * (closed). Forward only — a closed report is not reopened from here. Building
 * managers see these read-only, without the reporter; so does this list.
 */
function MunicipalReports({
  query,
  filter,
  setFilter,
}: {
  query: ListQuery<AdminMunicipalReport>
  filter: ReportFilter
  setFilter: (f: ReportFilter) => void
}) {
  const { data: reports, isLoading, error, refetch } = query
  const [busy, setBusy] = useState<string | null>(null)
  // Closing is forward only — a closed report isn't reopened from here — so it asks first.
  const [closing, setClosing] = useState<string | null>(null)

  async function move(id: string, status: "acknowledged" | "closed"): Promise<{ error: string | null }> {
    setBusy(id)
    const { error: err } = await setMunicipalReportStatus(id, status)
    setBusy(null)
    if (err) return { error: err }
    toast.success(status === "acknowledged" ? "Report acknowledged" : "Report closed")
    refetch()
    return { error: null }
  }

  async function acknowledge(id: string) {
    const { error: err } = await move(id, "acknowledged")
    if (err) toast.error("Couldn't update the report", { description: err })
  }

  if (isLoading)
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  if (error) return <LoadError message={error} onRetry={refetch} />
  if (reports.length === 0) return <p className="py-8 text-center text-meta text-muted-foreground">No city reports yet.</p>

  const fresh = reports.filter((r) => r.status === "submitted")
  const shown = filter === "new" ? fresh : reports

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            ["new", `New (${fresh.length})`],
            ["all", `All (${reports.length})`],
          ] as const
        ).map(([id, label]) => (
          <ChoiceChip key={id} selected={filter === id} onClick={() => setFilter(id)}>
            {label}
          </ChoiceChip>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="py-8 text-center text-meta text-muted-foreground">No new city reports.</p>
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {shown.map((r) => (
            <div key={r.id} className="px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-x-3">
                <span className="text-body font-semibold text-foreground">{municipalTypeLabel(r.type)}</span>
                <span className="text-meta text-muted-foreground">
                  {new Date(r.createdAt).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" })}
                  {r.municipality ? ` · ${r.municipality}` : " · No city matched"}
                  {r.reference ? ` · ${r.reference}` : ""}
                </span>
                <Badge className="ml-auto capitalize">{r.status}</Badge>
              </div>
              <p className="mt-1.5 line-clamp-3 text-meta text-foreground">{r.description}</p>
              {r.location && <p className="mt-1 text-meta text-muted-foreground">{r.location}</p>}
              {r.status !== "closed" && (
                <div className="mt-3 flex gap-2">
                  {r.status === "submitted" && (
                    <Button variant="secondary" size="sm" onClick={() => void acknowledge(r.id)} disabled={busy === r.id}>
                      Acknowledge
                    </Button>
                  )}
                  <Button variant="secondary" size="sm" onClick={() => setClosing(r.id)} disabled={busy === r.id}>
                    Close
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {closing && (
        <ConfirmDialog
          open
          onOpenChange={(o) => {
            if (!o) setClosing(null)
          }}
          title="Close this city report?"
          description="It is marked finished with. A closed report isn't reopened from here."
          confirmLabel="Close report"
          onConfirm={() => move(closing, "closed")}
        />
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

/**
 * The overview leads with what waits on an admin — businesses to review and
 * city reports nobody has looked at — each opening its tab already filtered.
 * The platform figures follow; those with a tab of their own open it.
 */
function Overview({
  businesses,
  reports,
  waiting,
  onOpen,
}: {
  businesses: ListQuery<AdminBusiness>
  reports: ListQuery<AdminMunicipalReport>
  waiting: { businesses: number; reports: number }
  onOpen: (tab: AdminTab, filter?: BusinessFilter | ReportFilter) => void
}) {
  const { data: stats, isLoading, error, refetch } = usePlatformStats()

  const needs: NeedsYouItem[] = []
  if (businesses.error) {
    needs.push({
      id: "businesses-error",
      label: "Couldn't load businesses awaiting review",
      action: { label: "Try again", onClick: businesses.refetch },
    })
  } else if (waiting.businesses > 0) {
    const open = () => onOpen("businesses", "review")
    needs.push({
      id: "businesses",
      label: "Businesses awaiting review",
      detail: `${waiting.businesses} waiting — verification requests and new businesses`,
      state: "needs-review",
      action: { label: "Review", onClick: open },
      onOpen: open,
    })
  }
  if (reports.error) {
    needs.push({
      id: "reports-error",
      label: "Couldn't load city reports",
      action: { label: "Try again", onClick: reports.refetch },
    })
  } else if (waiting.reports > 0) {
    const open = () => onOpen("reports", "new")
    needs.push({
      id: "reports",
      label: "New city reports",
      detail: `${waiting.reports} not yet acknowledged`,
      state: "needs-review",
      action: { label: "Open", onClick: open },
      onOpen: open,
    })
  }

  return (
    <div className="space-y-9">
      <NeedsYou items={needs} loading={businesses.isLoading || reports.isLoading} />
      {isLoading && !stats ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : error || !stats ? (
        <LoadError message={error ?? "Couldn't load platform statistics."} onRetry={refetch} />
      ) : (
        <PlatformTiles stats={stats} onOpen={onOpen} />
      )}
    </div>
  )
}

function PlatformTiles({
  stats,
  onOpen,
}: {
  stats: NonNullable<ReturnType<typeof usePlatformStats>["data"]>
  onOpen: (tab: AdminTab, filter?: BusinessFilter | ReportFilter) => void
}) {
  // Only a figure with a tab of its own links through; the rest have nowhere
  // honest to go yet, so they stay plain.
  const tiles: { label: string; value: number; sub?: string; open?: () => void }[] = [
    { label: "Users", value: stats.users, open: () => onOpen("users") },
    { label: "Pets", value: stats.pets, sub: "active" },
    { label: "Buildings", value: stats.buildingsActive, sub: `${stats.buildingsArchived} archived`, open: () => onOpen("buildings") },
    {
      label: "Businesses",
      value: stats.businessesByTier.registered + stats.businessesByTier.listed + stats.businessesByTier.verified,
      sub: `${stats.businessesByTier.verified} verified · ${stats.businessesByTier.listed} listed · ${stats.businessesByTier.registered} registered`,
      open: () => onOpen("businesses", "all"),
    },
    { label: "Open violations", value: stats.openViolations },
    { label: "Incidents", value: stats.incidents30d, sub: "last 30 days" },
    { label: "Bookings", value: stats.bookings30d, sub: "last 30 days" },
    { label: "AI conversations", value: stats.aiConversations30d, sub: "started, last 30 days" },
  ]
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
      {tiles.map((t) => (
        <StatTile key={t.label} label={t.label} value={t.value.toLocaleString("en-CA")} hint={t.sub} onClick={t.open} />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

function UsersTab() {
  const { user: me } = useAuth()
  const [typed, setTyped] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(0)
  // The search runs in the database; wait for the typing to settle.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(typed)
      setPage(0)
    }, 300)
    return () => clearTimeout(t)
  }, [typed])
  const { data: users, total, isLoading, error, refetch } = useAdminUsers(query, page)
  const pages = Math.max(1, Math.ceil(total / ADMIN_USERS_PAGE))

  return (
    <div>
      <div className="mb-6 flex h-12 items-center gap-3 rounded-full border border-input bg-card px-4 focus-within:border-foreground">
        <Search className="h-5 w-5 flex-shrink-0 text-foreground" />
        <input
          type="search"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Search by name or email"
          autoCapitalize="none"
          aria-label="Search users by name or email"
          className="w-full min-w-0 bg-transparent text-body text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
      </div>

      {isLoading && users.length === 0 ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={refetch} />
      ) : users.length === 0 ? (
        <p className="py-8 text-center text-meta text-muted-foreground">
          {query.trim() ? `No account matches “${query.trim()}”.` : "No accounts yet."}
        </p>
      ) : (
        <>
          <p className="mb-2 text-meta text-muted-foreground">
            {total.toLocaleString("en-CA")} account{total === 1 ? "" : "s"}
            {query.trim() ? ` matching “${query.trim()}”` : ""}
          </p>
          <div className="divide-y divide-border rounded-lg border border-border bg-card">
            {users.map((u) => (
              <UserCard key={u.id} user={u} isMe={u.id === me?.id} onChange={refetch} />
            ))}
          </div>
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <Button variant="secondary" size="sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>
                Previous
              </Button>
              <span className="text-meta text-muted-foreground">
                Page {page + 1} of {pages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
                disabled={page >= pages - 1}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function UserCard({ user, isMe, onChange }: { user: AdminUser; isMe: boolean; onChange: () => void }) {
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState("")
  const labels = personaLabels(user)

  const [suspending, setSuspending] = useState(false)

  async function toggleSuspend(): Promise<{ error: string | null }> {
    setBusy(true)
    const { error } = await setUserFlags(user.id, { suspended: !user.isSuspended })
    setBusy(false)
    if (error) return { error }
    toast.success(user.isSuspended ? `${user.name} can sign in again` : `${user.name} is suspended`)
    onChange()
    return { error: null }
  }

  async function toggleAdmin() {
    setBusy(true)
    const { error } = await setUserFlags(user.id, { superAdmin: !user.isSuperAdmin })
    setBusy(false)
    if (error) return toast.error("Couldn't change admin access", { description: error })
    toast.success(user.isSuperAdmin ? `${user.name} is no longer an admin` : `${user.name} is now an admin`)
    setConfirming(false)
    setTyped("")
    onChange()
  }

  return (
    <div className="px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-body font-semibold text-foreground">
            {user.name} {isMe && <span className="text-caption font-normal text-muted-foreground">(you)</span>}
          </p>
          <p className="truncate text-meta text-muted-foreground">{user.email || "No email"}</p>
        </div>
        <span className="text-meta text-muted-foreground">
          Joined {new Date(user.joinedAt).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" })}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {user.isSuspended && (
          <Badge variant="danger">Suspended</Badge>
        )}
        {labels.length === 0 ? (
          <Badge>No role yet</Badge>
        ) : (
          labels.map((l) => (
            <Badge key={l}>{l}</Badge>
          ))
        )}
      </div>
      {/* Your own row has no buttons: the database refuses an admin suspending
          or demoting themselves, so a button for it could only fail. */}
      {!isMe && (
        <div className="mt-3 flex flex-wrap gap-2 sm:-mt-9 sm:justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (!user.isSuspended) return setSuspending(true)
              void toggleSuspend().then((r) => r.error && toast.error("Couldn't change access", { description: r.error }))
            }}
            disabled={busy}
          >
            {user.isSuspended ? "Unsuspend" : "Suspend"}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setConfirming((v) => !v)} disabled={busy}>
            {user.isSuperAdmin ? "Remove admin" : "Make admin"}
          </Button>
        </div>
      )}
      {suspending && (
        <ConfirmDialog
          open
          onOpenChange={setSuspending}
          title={`Suspend ${user.name}?`}
          description="They are signed out of every building, business and console. You can unsuspend them later."
          confirmLabel="Suspend"
          tone="danger"
          onConfirm={toggleSuspend}
        />
      )}
      {!isMe && confirming && (
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-meta text-muted-foreground">
            {user.isSuperAdmin
              ? "They lose this console and every admin power at once."
              : "An admin can read and change every building, business and account on Pet10x."}{" "}
            Type <strong className="text-foreground">{user.email || "their email"}</strong> to confirm.
          </p>
          <div className="mt-3 flex gap-2">
            <AdminInput bare placeholder={user.email} value={typed} onChange={setTyped} />
            <Button
              onClick={toggleAdmin}
              loading={busy}
              disabled={!adminConfirmationMatches(typed, user.email)}
              className="flex-shrink-0"
            >
              Confirm
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function AdminInput({
  label,
  placeholder,
  value,
  onChange,
  bare = false,
}: {
  /** Shown above the field; the placeholder's words when there is no other. */
  label?: string
  placeholder: string
  value: string
  onChange: (v: string) => void
  /** No visible label: the sentence above already says what to type. */
  bare?: boolean
}) {
  if (bare) {
    return <Input aria-label={placeholder} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
  }
  return (
    <label className="block w-full min-w-0">
      <span className={AUTH_LABEL}>{label ?? placeholder}</span>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={label ? placeholder : undefined} />
    </label>
  )
}

/** A name search over a list already loaded, in the Users tab's search field style. */
function SearchField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="mb-6 flex h-12 items-center gap-3 rounded-full border border-input bg-card px-4 focus-within:border-foreground">
      <Search className="h-5 w-5 flex-shrink-0 text-foreground" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-w-0 bg-transparent text-body text-foreground placeholder:text-muted-foreground focus:outline-none"
      />
    </div>
  )
}
