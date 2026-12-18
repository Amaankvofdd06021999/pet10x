"use client"

import { useEffect, useId, useRef, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"
import { DialogLayer, DialogTitle } from "@/components/ui/dialog"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { PersonaSwitcher } from "@/components/persona-switcher"
import { PERSONA_LABEL } from "@/lib/rbac"
import QRCode from "qrcode"
import {
  useManagerBuilding,
  useBuildingStats,
  useEmergencyTokens,
  updateMyBuilding,
  updateMyBuildingRules,
  issueEmergencyToken,
  revokeEmergencyToken,
  type PetRules,
} from "@/lib/data/manager"
import { Building2, Shield, FileText, Bell, Search, QrCode, Users, Clipboard, Loader2, X } from "lucide-react"
import { FineScheduleEditor } from "./fine-schedule-editor"
import { BuildingRulesEditor } from "./building-rules-editor"
import { useManagerBuildingRules } from "@/lib/data/building-rules-live"
import { ArchivedBuildingBanner } from "@/components/screens/manager/archived-building-banner"
import { stripFineSchedule } from "@/lib/data/fine-schedule"
import { HelpLegalSection } from "@/components/legal/help-legal-section"
import { NotificationSettingsSheet } from "@/components/notification-settings-sheet"
import { AuditLogScreen } from "./audit-log-screen"
import { ComplianceReportScreen } from "./compliance-report-screen"
import { StaffAccessScreen } from "./staff-access-screen"
import { InitialAvatar } from "@/components/initial-avatar"
import { MenuRow, MenuSection } from "@/components/ui/menu-row"
import { StatStrip, StatTile } from "@/components/ui/stat-tile"
import { ToggleRow } from "@/components/ui/toggle-row"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

const RULE_TOGGLES: { key: keyof PetRules; label: string }[] = [
  { key: "requires_registry", label: "Requires pet registration" },
  { key: "require_rabies", label: "Rabies vaccination required" },
  { key: "require_core_vaccines", label: "Core vaccines required" },
  { key: "require_license", label: "Municipal license required" },
  { key: "require_insurance", label: "Liability insurance required" },
  { key: "require_spay_neuter", label: "Spay/neuter required" },
]

type Sheet = "profile" | "bylaws" | "rules" | "qr" | "notifications" | null
/** Full screens opened from the Administration section. */
type Page = "audit" | "staff" | "compliance" | null

/* `?tab=` values the setup checklist sends (`SCREEN_TABS.settings` in
   lib/app-route.ts), and what each opens. `fines` is the bylaws sheet, which
   holds the fine schedule. The sheets render only once the building has
   resolved, so opening on mount waits for it for free. */
const OPEN_ON_ARRIVAL: Record<string, { sheet?: Sheet; page?: Page }> = {
  bylaws: { sheet: "bylaws" },
  fines: { sheet: "bylaws" },
  rules: { sheet: "rules" },
  staff: { page: "staff" },
  /* Ready for `?tab=compliance` once lib/app-route.ts accepts it; the
     dashboard opens the report itself in the meantime. */
  compliance: { page: "compliance" },
}

export function ManagerSettingsScreen({
  onNavigate,
  initialTab,
  onTabConsumed,
}: {
  onNavigate?: (screen: string) => void
  /** Called once the tab has opened its sheet, so the shell can drop it from the URL. */
  onTabConsumed?: () => void
  /** The setup checklist's target: open this sheet (or page) on arrival. */
  initialTab?: string
}) {
  const { user, signOut, activeBuildingId, viewAs } = useAuth()
  const { data: building, isLoading, refetch } = useManagerBuilding(activeBuildingId)
  const { data: stats, isLoading: statsLoading } = useBuildingStats(building?.id)
  /* Read here rather than inside the sheet so the menu row can show the real
     count without opening it. `building?.id` is undefined until the building
     resolves, and the hook queries nothing until it does. */
  const { data: houseRules } = useManagerBuildingRules(building?.id)
  const publishedRules = houseRules.filter((r) => r.isPublished).length
  const [sheet, setSheet] = useState<Sheet>(() => (initialTab ? (OPEN_ON_ARRIVAL[initialTab]?.sheet ?? null) : null))
  const [page, setPage] = useState<Page>(() => (initialTab ? (OPEN_ON_ARRIVAL[initialTab]?.page ?? null) : null))

  /* Open once, then forget: a reload of `?tab=rules` would otherwise reopen the
     sheet the manager has since closed. Waits for the building, as the sheets
     do. */
  const consumed = useRef(false)
  useEffect(() => {
    if (!initialTab || consumed.current || !building) return
    consumed.current = true
    onTabConsumed?.()
  }, [initialTab, building, onTabConsumed])

  if (building && page === "audit") {
    return <AuditLogScreen buildingId={building.id} buildingName={building.name} onBack={() => setPage(null)} />
  }
  if (building && page === "staff") {
    return <StaffAccessScreen buildingId={building.id} buildingName={building.name} onBack={() => setPage(null)} />
  }
  if (building && page === "compliance") {
    return (
      <ComplianceReportScreen
        buildingId={building.id}
        buildingName={building.name}
        rules={building.rules}
        onBack={() => setPage(null)}
      />
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar
        title="Settings"
        largeTitle={false}
      />

      <main className="ios-scroll flex-1 px-4 pb-24">
        {/* Renders itself only for accounts granted more than one persona. */}
        <PersonaSwitcher className="mb-4 w-full" />

        <section className="mb-8 flex items-center gap-4">
          <InitialAvatar name={user?.name} src={user?.avatar} size={64} tone="brand" />
          <div className="min-w-0">
            <h2 className="truncate text-heading text-foreground">{user?.name}</h2>
            <p className="truncate text-meta text-muted-foreground">
              {building?.name ?? "No building assigned"}, {PERSONA_LABEL[viewAs]}
            </p>
          </div>
        </section>

        {/* Real stats, straight from the building's own rows. */}
        <StatStrip className="mb-9">
          <StatTile label="Pets" value={statsLoading ? "…" : stats.pets} />
          <StatTile label="Compliance" value={statsLoading ? "…" : `${stats.compliancePct}%`} />
          <StatTile
            label="Violations"
            value={statsLoading ? "…" : stats.openIssues}
            tone={!statsLoading && stats.openIssues > 0 ? "bad" : "default"}
          />
        </StatStrip>

        <div className="flex flex-col gap-9">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : !building ? (
          <p className="rounded-lg card-raised px-4 py-6 text-center text-meta text-muted-foreground">
            You aren&apos;t assigned to a building yet. Ask a Pet10x admin to add you.
          </p>
        ) : building.archivedAt ? (
          // Archived: the configuration sheets are withdrawn, not left to edit
          // a building nobody can join or report to.
          <ArchivedBuildingBanner name={building.name} />
        ) : (
          <MenuSection title="Building Configuration">
            <MenuRow icon={Building2} label="Building Profile" detail={building.name} onClick={() => setSheet("profile")} />
            <MenuRow
              icon={Shield}
              label="Pet Bylaws & Policies"
              detail={`${RULE_TOGGLES.filter((r) => building.rules[r.key]).length} rules active`}
              onClick={() => setSheet("bylaws")}
            />
            {/* AD-9. Deliberately a SEPARATE row from "Pet Bylaws & Policies"
                above it: that sheet holds the six compliance toggles a machine
                checks, this one holds written notices nothing scores. A single
                row for both is how a manager ends up typing a house rule into
                a field that moves somebody's compliance percentage. */}
            <MenuRow
              icon={FileText}
              label="House Rules"
              detail={publishedRules > 0 ? `${publishedRules} published` : "None published"}
              onClick={() => setSheet("rules")}
            />
            <MenuRow icon={QrCode} label="Emergency QR Code" detail="Issue / revoke" onClick={() => setSheet("qr")} />
          </MenuSection>
        )}

        {/* Every row here acts. The unbuilt ones (Subscription & Billing,
            Security & Access, Language, Appearance, Document Templates,
            Notification Rules) were removed in Part F rather than kept as
            disabled promises; the old loop also rendered only the sections it
            named, so the Building Configuration stubs never appeared at all.
            Administration reads an archived building too — its history and
            its team do not stop existing when it is taken off Pet10x. */}
        {building && (
          <MenuSection title="Administration">
            <MenuRow icon={Search} label="Audit Log" detail="Every recorded change" onClick={() => setPage("audit")} />
            <MenuRow icon={Users} label="Staff & Access" detail="Managers" onClick={() => setPage("staff")} />
            <MenuRow
              icon={Clipboard}
              label="Compliance Report"
              detail="CSV, print"
              onClick={() => setPage("compliance")}
            />
          </MenuSection>
        )}

        <MenuSection title="Account">
          {/* Part D: email and push for this account, the same sheet the
              resident Profile opens. */}
          <MenuRow icon={Bell} label="Notifications" detail="Email, push" onClick={() => setSheet("notifications")} />
        </MenuSection>

        <HelpLegalSection title="Support" />

        <div>
          <Button variant="secondary" className="w-full sm:w-auto sm:px-10" onClick={signOut}>
            Sign Out
          </Button>
          <p className="mt-5 text-meta text-muted-foreground">Pet10x v1.0.0 &middot; Park10x Services Inc.</p>
        </div>
        </div>
      </main>

      {building && sheet === "profile" && (
        <BuildingProfileSheet
          building={building}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null)
            refetch()
          }}
        />
      )}
      {building && sheet === "bylaws" && (
        <BylawsSheet
          building={building}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null)
            refetch()
          }}
          /* The fine schedule refetches WITHOUT closing the sheet. Saving one
             block of a two-block sheet must not dismiss the other; the toggles'
             own save still closes, because that is the sheet's main action. */
          onScheduleSaved={refetch}
        />
      )}
      {building && sheet === "rules" && (
        <Sheet title="House Rules" onClose={() => setSheet(null)}>
          <p className="mb-3 text-meta text-muted-foreground">
            Written notices residents read in their account &mdash; parking, noise, waste, common areas. These are
            statements, not compliance checks: nothing here changes a resident&apos;s score.
          </p>
          <BuildingRulesEditor
            buildingId={building.id}
            buildingName={building.name}
            petRules={building.rules}
            onNavigate={onNavigate}
          />
        </Sheet>
      )}
      {building && sheet === "qr" && <EmergencyQrSheet buildingId={building.id} onClose={() => setSheet(null)} />}
      {sheet === "notifications" && <NotificationSettingsSheet onClose={() => setSheet(null)} />}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Building profile                                                    */
/* ------------------------------------------------------------------ */

function BuildingProfileSheet({
  building,
  onClose,
  onSaved,
}: {
  building: NonNullable<ReturnType<typeof useManagerBuilding>["data"]>
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    name: building.name,
    address: building.address ?? "",
    city: building.city ?? "",
    region: building.region ?? "",
    postalCode: building.postalCode ?? "",
    totalUnits: building.totalUnits ? String(building.totalUnits) : "",
    buildingCode: building.code,
  })
  const [busy, setBusy] = useState(false)
  const codeChanged = form.buildingCode.trim().toUpperCase() !== building.code.toUpperCase()

  async function save() {
    if (!form.name.trim()) return toast.error("Building name can't be empty.")
    setBusy(true)
    const { error } = await updateMyBuilding(building.id, {
      name: form.name.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      region: form.region.trim(),
      postalCode: form.postalCode.trim(),
      totalUnits: form.totalUnits ? Number(form.totalUnits) : null,
      buildingCode: codeChanged ? form.buildingCode : undefined,
    })
    setBusy(false)
    if (error) return toast.error("Couldn't save", { description: error })
    toast.success(codeChanged ? `Code is now ${form.buildingCode.trim().toUpperCase()}` : "Building profile updated")
    onSaved()
  }

  return (
    <Sheet title="Building Profile" onClose={onClose} busy={busy}>
      <Field label="Building name" value={form.name} onChange={(v) => setForm((p) => ({ ...p, name: v }))} />

      {/* Address is the resident-facing one too: a linked resident's profile
          reads it from here rather than storing a copy, so correcting it
          corrects theirs. Worth saying, or it looks like admin-only trivia. */}
      <Field label="Address" value={form.address} onChange={(v) => setForm((p) => ({ ...p, address: v }))} />
      <div className="grid grid-cols-2 gap-2">
        <Field label="City" value={form.city} onChange={(v) => setForm((p) => ({ ...p, city: v }))} />
        <Field label="Region" value={form.region} onChange={(v) => setForm((p) => ({ ...p, region: v }))} />
      </div>
      <Field
        label="Postal code"
        value={form.postalCode}
        onChange={(v) => setForm((p) => ({ ...p, postalCode: v }))}
      />
      <p className="-mt-1 mb-3 text-meta text-muted-foreground">
        Residents linked to this building see this as their home address — they don&apos;t retype it. The postal
        code also lets Pet10x recognise residents who sign up without a code.
      </p>

      {/* The join code, editable. It was labelled "admin only" while the RLS
          policy already let a manager write it — the restriction was in the
          copy, not in the database. */}
      <Field
        label="Building / signup code"
        value={form.buildingCode}
        onChange={(v) => setForm((p) => ({ ...p, buildingCode: v.toUpperCase().replace(/[^A-Z0-9]/g, "") }))}
      />
      <p className="-mt-1 mb-3 text-meta text-muted-foreground">
        4–12 letters and numbers. Residents enter this to join.
        {codeChanged && (
          <span className="mt-1 block font-semibold text-foreground">
            Changing it stops <span className="font-mono">{building.code}</span> working immediately. Anyone
            part-way through joining with the old code will need the new one. Residents already linked are
            unaffected.
          </span>
        )}
      </p>
      <Field
        label="Total units"
        value={form.totalUnits}
        onChange={(v) => setForm((p) => ({ ...p, totalUnits: v.replace(/\D/g, "") }))}
      />
      <SheetButton onClick={save} busy={busy} label="Save changes" />
    </Sheet>
  )
}

/* ------------------------------------------------------------------ */
/* Bylaws                                                              */
/* ------------------------------------------------------------------ */

function BylawsSheet({
  building,
  onClose,
  onSaved,
  onScheduleSaved,
}: {
  building: NonNullable<ReturnType<typeof useManagerBuilding>["data"]>
  onClose: () => void
  onSaved: () => void
  onScheduleSaved: () => void
}) {
  /* Stripped, for the same reason bylaws-editor.tsx strips it: this component
     holds a WHOLE-OBJECT copy of `pet_rules` in state and saves it back, so
     without this a schedule saved in the block below would be overwritten by a
     stale copy on the next "Publish bylaws". `buildings_fine_schedule_guard`
     restores it either way, but the object this sheet sends should not contain
     prices it does not own. */
  const [rules, setRules] = useState<PetRules>(() => stripFineSchedule(building.rules))
  const [busy, setBusy] = useState(false)
  // Publishing changes every resident's score, so it asks first.
  const [confirming, setConfirming] = useState(false)

  /** Runs from the confirm. A refusal stays in the dialog, beside the question. */
  async function save(): Promise<{ error: string | null }> {
    setBusy(true)
    const { error } = await updateMyBuildingRules(building.id, rules)
    setBusy(false)
    if (error) return { error }
    toast.success("Bylaws updated", { description: "Residents see the new rules immediately." })
    onSaved()
    return { error: null }
  }

  return (
    <Sheet title="Pet Bylaws & Policies" onClose={onClose} busy={busy}>
      <p className="mb-3 text-meta text-muted-foreground">
        These drive every compliance check in the app. Turning one on immediately affects each resident&apos;s score.
      </p>

      <div className="mb-6">
        <p className="mb-1 text-title font-headline font-semibold text-foreground">Enforcement</p>
        <ToggleRow
          label="Allow a fine without a warning"
          detail={
            rules.allow_direct_fine
              ? "A manager may fine a new case straight away."
              : "A case must carry a warning before it can carry a fine."
          }
          checked={Boolean(rules.allow_direct_fine)}
          onChange={() => setRules((p) => ({ ...p, allow_direct_fine: !p.allow_direct_fine }))}
        />
      </div>

      <div className="mb-6 flex flex-col divide-y divide-border border-y border-border">
        {RULE_TOGGLES.map((r) => (
          <ToggleRow
            key={r.key}
            label={r.label}
            checked={Boolean(rules[r.key])}
            onChange={() => setRules((p) => ({ ...p, [r.key]: !p[r.key] }))}
          />
        ))}
      </div>

      <Field
        label="Max weight (kg)"
        value={rules.max_weight_kg != null ? String(rules.max_weight_kg) : ""}
        onChange={(v) => setRules((p) => ({ ...p, max_weight_kg: v ? Number(v.replace(/\D/g, "")) : null }))}
      />
      <div className="mb-3">
        <label htmlFor="bylaw-notes" className="mb-1 block text-meta font-semibold text-foreground">
          Notes / bylaw reference
        </label>
        <Textarea
          id="bylaw-notes"
          value={rules.notes ?? ""}
          onChange={(e) => setRules((p) => ({ ...p, notes: e.target.value }))}
          rows={4}
        />
      </div>

      <SheetButton onClick={() => setConfirming(true)} busy={busy} label="Publish bylaws" />

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Publish these bylaws?"
        description="These drive every compliance check in the app. Turning one on immediately affects each resident's score."
        confirmLabel="Publish bylaws"
        onConfirm={save}
      />

      {/* Decision 8: same component the strata portal mounts, below its own
          divider with its own save. It calls manager_set_fine_schedule, never
          updateMyBuildingRules — what a fine costs does not change as a side
          effect of toggling "rabies required". */}
      <FineScheduleEditor buildingId={building.id} petRules={building.rules} onSaved={onScheduleSaved} />
    </Sheet>
  )
}

/* ------------------------------------------------------------------ */
/* Emergency QR                                                        */
/* ------------------------------------------------------------------ */

function EmergencyQrSheet({ buildingId, onClose }: { buildingId: string; onClose: () => void }) {
  const { data: tokens, isLoading, refetch } = useEmergencyTokens(buildingId)
  const [busy, setBusy] = useState(false)
  const [qr, setQr] = useState<string | null>(null)

  const active = tokens.find((t) => t.isActive)
  const url = active ? `${window.location.origin}/emergency/${active.token}` : null

  useEffect(() => {
    if (!url) {
      setQr(null)
      return
    }
    QRCode.toDataURL(url, { width: 320, margin: 1 })
      .then(setQr)
      .catch(() => setQr(null))
  }, [url])

  async function issue() {
    setBusy(true)
    const { error } = await issueEmergencyToken(buildingId)
    setBusy(false)
    if (error) return toast.error("Couldn't issue token", { description: error })
    toast.success("Emergency access issued", { description: "Valid for 4 hours." })
    refetch()
  }

  async function revoke(id: string) {
    setBusy(true)
    const { error } = await revokeEmergencyToken(id)
    setBusy(false)
    if (error) return toast.error("Couldn't revoke", { description: error })
    toast.success("Access revoked")
    refetch()
  }

  return (
    <Sheet title="Emergency QR Code" onClose={onClose} busy={busy}>
      <p className="mb-3 text-meta text-muted-foreground">
        Issues a time-boxed, read-only link to this building&apos;s pet directory for first responders. Expires after 4
        hours and can be revoked at any time. Supplementary information only — not a life-safety system.
      </p>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : active && url ? (
        <div className="flex flex-col items-center gap-3">
          {qr && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={qr} alt="Emergency access QR code" className="h-48 w-48 rounded-lg border border-border" />
          )}
          <p className="text-meta text-muted-foreground">
            Expires {new Date(active.expiresAt).toLocaleString()}
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              void navigator.clipboard.writeText(url)
              toast.success("Link copied")
            }}
          >
            Copy link
          </Button>
          <Button variant="secondary" onClick={() => revoke(active.id)} disabled={busy}>
            Revoke access
          </Button>
        </div>
      ) : (
        <SheetButton onClick={issue} busy={busy} label="Issue 4-hour access" />
      )}
    </Sheet>
  )
}

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

/**
 * Mounted only while open (the `sheet` state, which `initialTab` may set on
 * arrival). Escape, a tap outside and X all close it — except while `busy`,
 * so a save in flight is never abandoned with the sheet gone. A ConfirmDialog
 * opened from inside (the fine schedule's) portals later and sits on top.
 */
function Sheet({
  title,
  onClose,
  busy = false,
  children,
}: {
  title: string
  onClose: () => void
  busy?: boolean
  children: React.ReactNode
}) {
  return (
    <DialogLayer
      open
      onOpenChange={(next) => {
        if (!next && !busy) onClose()
      }}
      overlayClassName="flex items-end justify-center bg-black/50 sm:items-center"
      className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-lg bg-card p-5 sm:rounded-lg"
    >
        <div className="mb-4 flex items-center justify-between">
          <DialogTitle className="text-title font-semibold leading-normal text-foreground">{title}</DialogTitle>
          <Button variant="quiet" size="icon-sm" onClick={onClose} disabled={busy} aria-label="Close">
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
        {children}
    </DialogLayer>
  )
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId()
  return (
    <div className="mb-3">
      <label htmlFor={id} className="mb-1 block text-meta font-semibold text-foreground">{label}</label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function SheetButton({ onClick, busy, label }: { onClick: () => void; busy: boolean; label: string }) {
  return (
    <Button className="mt-1 w-full" size="lg" onClick={onClick} loading={busy}>
      {label}
    </Button>
  )
}
