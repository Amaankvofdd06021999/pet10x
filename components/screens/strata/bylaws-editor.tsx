"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { updateMyBuildingRules } from "@/lib/data/manager"
import { stripFineSchedule } from "@/lib/data/fine-schedule"
import { FineScheduleEditor } from "@/components/screens/manager/fine-schedule-editor"
import { computeCompliance } from "@/lib/data/live"
import type { PetRules } from "@/lib/data/admin"
import type { PortfolioBuilding, PetComplianceInput } from "@/lib/data/portfolio"
import { AlertTriangle } from "lucide-react"
import { ToggleRow } from "@/components/ui/toggle-row"
import { Button } from "@/components/ui/button"

export const RULE_TOGGLES: { key: keyof PetRules; label: string }[] = [
  { key: "requires_registry", label: "Requires pet registration" },
  { key: "require_rabies", label: "Rabies vaccination required" },
  { key: "require_core_vaccines", label: "Core vaccines required" },
  { key: "require_license", label: "Municipal license required" },
  { key: "require_insurance", label: "Liability insurance required" },
  { key: "require_spay_neuter", label: "Spay/neuter required" },
]

const isCompliant = (p: PetComplianceInput, rules: PetRules) =>
  computeCompliance({ neutered: p.neutered, vax: p.vax, docs: p.docs }, rules).pct === 100

/** Count how many currently-compliant pets a proposed rule set would break. */
export function impactOf(pets: PetComplianceInput[], current: PetRules, proposed: PetRules) {
  let breaks = 0
  let heals = 0
  for (const p of pets) {
    const was = isCompliant(p, current)
    const now = isCompliant(p, proposed)
    if (was && !now) breaks++
    if (!was && now) heals++
  }
  return { breaks, heals, total: pets.length }
}

export function BuildingBylawsEditor({
  building,
  pets,
  onSaved,
}: {
  building: PortfolioBuilding
  pets: PetComplianceInput[]
  onSaved?: () => void
}) {
  /* The fine schedule is stripped out of everything this editor owns.
   *
   * It is three keys in the same `pet_rules` jsonb, and this component holds a
   * WHOLE-OBJECT copy in state — so without the strip, saving a schedule below
   * would leave this copy stale and `dirty` would go true over an edit nobody
   * made, lighting up "Save bylaws" for no reason. Stripping also means the
   * object this component sends never contains the schedule at all, so
   * `buildings_fine_schedule_guard` is a backstop rather than the only thing
   * keeping a toggle save from carrying prices around.
   *
   * The schedule has its own editor and its own save, below the divider. */
  const baseline = useMemo(() => stripFineSchedule(building.rules ?? {}), [building.rules])
  const [rules, setRules] = useState<PetRules>(() => stripFineSchedule(building.rules ?? {}))
  const [saving, setSaving] = useState(false)

  const dirty = JSON.stringify(rules) !== JSON.stringify(baseline)
  const impact = useMemo(() => impactOf(pets, baseline, rules), [pets, baseline, rules])

  async function save() {
    setSaving(true)
    const { error } = await updateMyBuildingRules(building.id, rules)
    setSaving(false)
    if (error) return toast.error("Couldn't save bylaws", { description: error })
    toast.success(`Bylaws updated for ${building.name}`)
    onSaved?.()
  }

  return (
    <div className="space-y-5">
      <div className="divide-y divide-border border-y border-border">
        {RULE_TOGGLES.map((r) => (
          <ToggleRow
            key={r.key}
            label={r.label}
            checked={Boolean(rules[r.key])}
            onChange={() => setRules((p) => ({ ...p, [r.key]: !p[r.key] }))}
          />
        ))}
      </div>

      {/* Impact preview — the whole point of bulk bylaw edits */}
      {dirty && (
        <div
          className="flex items-start gap-3 rounded-md border border-border p-4 text-meta text-foreground"
        >
          {impact.breaks > 0 && <AlertTriangle className="h-5 w-5 flex-shrink-0 text-warning-foreground" />}
          <span>
            {impact.breaks > 0 ? (
              <>
                Saving makes <strong className="text-foreground">{impact.breaks}</strong> currently-compliant pet
                {impact.breaks === 1 ? "" : "s"} non-compliant
                {impact.heals > 0 ? `, and brings ${impact.heals} into compliance` : ""}.
              </>
            ) : impact.heals > 0 ? (
              <>Saving brings {impact.heals} pet{impact.heals === 1 ? "" : "s"} into compliance. No pets are broken.</>
            ) : (
              <>No pet&apos;s compliance changes under these rules.</>
            )}
          </span>
        </div>
      )}

      <Button onClick={save} loading={saving} disabled={!dirty}>
        {dirty ? "Save bylaws" : "Saved"}
      </Button>

      {/* Decision 8: the schedule lives in the bylaws surface, because a manager
          asking "what does a second offence cost here" looks under Bylaws — but
          it is money, so it gets its own block, its own save and its own RPC.
          Nobody changes what a fine costs as a side effect of toggling "rabies
          required". Same component as the in-app manager's BylawsSheet uses. */}
      <FineScheduleEditor buildingId={building.id} petRules={building.rules} onSaved={onSaved} />
    </div>
  )
}
