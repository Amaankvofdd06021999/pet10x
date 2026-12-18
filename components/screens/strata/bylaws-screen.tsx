"use client"

import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { updateMyBuildingRules } from "@/lib/data/manager"
import { useComplianceInputs, type PetComplianceInput } from "@/lib/data/portfolio"
import type { PetRules } from "@/lib/data/admin"
import { useStrata } from "./portal-context"
import { BuildingBylawsEditor, RULE_TOGGLES, impactOf } from "./bylaws-editor"
import { BuildingRulesEditor } from "@/components/screens/manager/building-rules-editor"
import { stripFineSchedule } from "@/lib/data/fine-schedule"
import { SectionCard, Spinner, LoadError } from "./strata-ui"
import { ChevronDown, AlertTriangle, Trash2 } from "lucide-react"
import { ChoiceChip } from "@/components/ui/choice-chip"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/select"
import { Button } from "@/components/ui/button"

interface Template {
  name: string
  rules: PetRules
}
const STORE_KEY = "pet10x.strata.bylaw_templates"

export function BylawsScreen() {
  const { buildings, isLoading, error, refetch, inScope } = useStrata()
  const { data: inputs, isLoading: inputsLoading, refetch: refetchInputs } = useComplianceInputs()
  const [openId, setOpenId] = useState<string | null>(null)
  const [templates, setTemplates] = useState<Template[]>([])

  // Templates are stored client-side (they're a manager convenience, not shared state).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY)
      if (raw) setTemplates(JSON.parse(raw) as Template[])
    } catch {
      /* ignore malformed store */
    }
  }, [])
  function persist(next: Template[]) {
    setTemplates(next)
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next))
    } catch {
      /* ignore quota */
    }
  }

  const petsByBuilding = useMemo(() => {
    const m = new Map<string, PetComplianceInput[]>()
    for (const p of inputs) {
      if (!p.buildingId) continue
      const arr = m.get(p.buildingId) ?? []
      arr.push(p)
      m.set(p.buildingId, arr)
    }
    return m
  }, [inputs])

  if (isLoading || inputsLoading) return <Spinner />
  if (error) return <LoadError message={error} onRetry={refetch} />

  // The header's building picker narrows the bylaws and the buildings a
  // template can be applied to; a template can still be copied from any.
  const scopedBuildings = buildings.filter((b) => inScope(b.id))

  return (
    <div className="space-y-9">
      <SectionCard title="Per-building bylaws">
        <div className="divide-y divide-border">
          {scopedBuildings.map((b) => {
            const open = openId === b.id
            return (
              <div key={b.id}>
                <button
                  onClick={() => setOpenId(open ? null : b.id)}
                  aria-expanded={open}
                  className="flex w-full items-center gap-3 py-4 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body font-semibold text-foreground">{b.name}</p>
                    <p className="text-meta text-muted-foreground">
                      {RULE_TOGGLES.filter((r) => b.rules?.[r.key]).length} rules active · {petsByBuilding.get(b.id)?.length ?? 0} pets
                    </p>
                  </div>
                  <ChevronDown className={`h-5 w-5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
                {open && (
                  <div className="max-w-2xl pb-6">
                    <BuildingBylawsEditor
                      building={b}
                      pets={petsByBuilding.get(b.id) ?? []}
                      onSaved={() => {
                        refetch()
                        refetchInputs()
                      }}
                    />

                    {/* AD-9's two halves, in one panel and never interleaved.
                        Above: the six compliance toggles a MACHINE checks, plus
                        the fine schedule. Below: authored text nothing scores.
                        Same component the in-app manager's Settings sheet
                        mounts — building it twice is what produced the bug this
                        work started from. */}
                    <div className="mt-7 border-t border-border pt-7">
                      <h4 className="mb-1 font-headline text-title font-semibold text-foreground">House rules</h4>
                      <p className="mb-3 text-meta text-muted-foreground">
                        Written notices residents read in their account. These are statements, not compliance
                        checks &mdash; nothing here moves anybody&apos;s compliance score.
                      </p>
                      <BuildingRulesEditor buildingId={b.id} buildingName={b.name} petRules={b.rules} />
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </SectionCard>

      {/* Templates come after the per-building bylaws: most visits change one
          building, and a template is a browser-only convenience on top. */}
      <BulkApply
        buildings={scopedBuildings}
        sources={buildings}
        templates={templates}
        petsByBuilding={petsByBuilding}
        onSaveTemplate={(t) => persist([...templates.filter((x) => x.name !== t.name), t])}
        onDeleteTemplate={(name) => persist(templates.filter((x) => x.name !== name))}
        onApplied={() => {
          refetch()
          refetchInputs()
        }}
      />
    </div>
  )
}

function BulkApply({
  buildings,
  sources,
  templates,
  petsByBuilding,
  onSaveTemplate,
  onDeleteTemplate,
  onApplied,
}: {
  buildings: ReturnType<typeof useStrata>["buildings"]
  /** Where a template's rules may be copied from: every building, whatever the scope. */
  sources: ReturnType<typeof useStrata>["buildings"]
  templates: Template[]
  petsByBuilding: Map<string, PetComplianceInput[]>
  onSaveTemplate: (t: Template) => void
  onDeleteTemplate: (name: string) => void
  onApplied: () => void
}) {
  const [templateName, setTemplateName] = useState("")
  const [sourceId, setSourceId] = useState<string>("")
  const [selectedTemplate, setSelectedTemplate] = useState<string>("")
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [applying, setApplying] = useState(false)
  // Only buildings still in scope: one picked before the header's picker
  // changed must not be written to while out of sight.
  const targets = useMemo(() => new Set([...picked].filter((id) => buildings.some((b) => b.id === id))), [picked, buildings])
  const setTargets = setPicked

  const template = templates.find((t) => t.name === selectedTemplate) ?? null

  const impact = useMemo(() => {
    if (!template) return { breaks: 0, heals: 0, buildings: 0 }
    let breaks = 0
    let heals = 0
    for (const id of targets) {
      const b = buildings.find((x) => x.id === id)
      if (!b) continue
      const r = impactOf(petsByBuilding.get(id) ?? [], b.rules ?? {}, template.rules)
      breaks += r.breaks
      heals += r.heals
    }
    return { breaks, heals, buildings: targets.size }
  }, [template, targets, buildings, petsByBuilding])

  function saveTemplate() {
    const src = sources.find((b) => b.id === sourceId)
    if (!templateName.trim() || !src) return toast.error("Name the template and pick a source building.")
    /* The fine schedule never travels in a template.
     *
     * A template is a `pet_rules` SNAPSHOT in localStorage, applied later to
     * other buildings — so without this strip, "Coastline Standard 2026" saved
     * from a building with a $250 first offence would carry that price to every
     * building it is applied to. `buildings_fine_schedule_guard` refuses to let
     * it land (it restores each target's own values), but a template that
     * silently contains another building's prices should not exist in the first
     * place. Prices are per-building and are set in the block below the toggles.
     *
     * This also fixes the direction the guard exists FOR: a template saved
     * before this phase contains no fine keys at all, and applying it replaced
     * the whole object — silently deleting the target's schedule. */
    onSaveTemplate({ name: templateName.trim(), rules: stripFineSchedule(src.rules ?? {}) })
    toast.success(`Template “${templateName.trim()}” saved from ${src.name}`)
    setTemplateName("")
  }

  async function apply() {
    if (!template || targets.size === 0) return
    setApplying(true)
    const ids = [...targets]
    const results = await Promise.allSettled(ids.map((id) => updateMyBuildingRules(id, template.rules)))
    setApplying(false)
    const ok = results.filter((r) => r.status === "fulfilled" && !r.value.error).length
    const failed = ids.length - ok
    if (ok) toast.success(`Applied “${template.name}” to ${ok} building${ok === 1 ? "" : "s"}`)
    if (failed) toast.error(`${failed} building${failed === 1 ? "" : "s"} failed`)
    setTargets(new Set())
    onApplied()
  }

  return (
    <SectionCard title="Templates & bulk apply">
      {/* Save a template */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          value={templateName}
          onChange={(e) => setTemplateName(e.target.value)}
          placeholder="Template name (e.g. Coastline Standard 2026)"
          aria-label="Template name"
          className="min-w-0 flex-1"
        />
        <NativeSelect
          value={sourceId}
          onChange={(e) => setSourceId(e.target.value)}
          aria-label="Copy rules from"
          className="sm:w-60"
        >
          <option value="">Copy rules from…</option>
          {sources.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </NativeSelect>
        <Button variant="secondary" onClick={saveTemplate}>
          Save
        </Button>
      </div>

      {templates.length > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          <p className="mb-3 text-body font-semibold text-foreground">Apply a template</p>
          <div className="flex flex-wrap gap-2">
            {templates.map((t) => (
              <span
                key={t.name}
                className={`flex min-h-10 items-center gap-2 rounded-full border px-4 text-meta ${
                  selectedTemplate === t.name ? "border-foreground bg-foreground text-background" : "border-border text-foreground"
                }`}
              >
                <button onClick={() => setSelectedTemplate(selectedTemplate === t.name ? "" : t.name)} className="font-semibold">
                  {t.name}
                </button>
                <button onClick={() => onDeleteTemplate(t.name)} title="Delete template" aria-label={`Delete template ${t.name}`}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </button>
              </span>
            ))}
          </div>

          {template && (
            <div className="mt-3 space-y-3">
              <div>
                <p className="mb-2 text-meta text-muted-foreground">Apply to:</p>
                <div className="flex flex-wrap gap-2">
                  {buildings.map((b) => {
                    const on = targets.has(b.id)
                    return (
                      <ChoiceChip
                        key={b.id}
                        selected={on}
                        onClick={() =>
                          setTargets((prev) => {
                            const next = new Set(prev)
                            if (next.has(b.id)) next.delete(b.id)
                            else next.add(b.id)
                            return next
                          })
                        }
                      >
                        {b.name}
                      </ChoiceChip>
                    )
                  })}
                </div>
              </div>

              {targets.size > 0 && (
                <div
                  className="flex items-start gap-3 rounded-md border border-border p-4 text-meta"
                >
                  {impact.breaks > 0 && <AlertTriangle className="h-5 w-5 flex-shrink-0 text-warning-foreground" />}
                  <span className="text-foreground">
                    Applying to {impact.buildings} building{impact.buildings === 1 ? "" : "s"}:{" "}
                    <strong>{impact.breaks}</strong> pet{impact.breaks === 1 ? "" : "s"} become non-compliant
                    {impact.heals > 0 ? `, ${impact.heals} brought into compliance` : ""}.
                  </span>
                </div>
              )}

              <Button size="sm" onClick={apply} loading={applying} disabled={targets.size === 0}>
                Apply to {targets.size} building{targets.size === 1 ? "" : "s"}
              </Button>
            </div>
          )}
        </div>
      )}
    </SectionCard>
  )
}
