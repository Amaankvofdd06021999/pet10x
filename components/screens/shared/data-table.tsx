"use client"

import { useMemo, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/select"
import { ArrowUp, ArrowDown, ChevronsUpDown } from "lucide-react"

/**
 * A sortable table with a real <table>, real <th scope>, and a sort control
 * that announces itself.
 *
 * The manager's queues were card grids: fine for three cases, unreadable at
 * eighty, and impossible to sort by "who owes the most". A table is the right
 * shape for a record list, so this is the shared one — the strata screens
 * hand-roll their own <table> twice and should move onto it next.
 */

export interface Column<T> {
  key: string
  header: string
  /** Omit to make the column unsortable. */
  sortValue?: (row: T) => string | number | null
  render: (row: T) => ReactNode
  align?: "left" | "right"
  /** Tailwind width class, e.g. "w-28". */
  width?: string
  /** Hidden below `md` so the table still reads on a phone. */
  secondary?: boolean
  /**
   * Where the cell goes on a phone, where each row is stacked rather than
   * squeezed into columns: down the left (the default), down the right, or on
   * a line of its own. `hide` drops it because another cell says it there.
   */
  phone?: "end" | "full" | "hide"
}

const PHONE: Record<NonNullable<Column<unknown>["phone"]>, string> = {
  end: "max-md:col-start-2 max-md:text-right",
  full: "max-md:col-span-2 max-md:pt-2",
  hide: "max-md:hidden",
}

export type SortDir = "asc" | "desc"

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  onRowClick,
  initialSort,
  empty,
  caption,
}: {
  rows: T[]
  columns: Column<T>[]
  getRowId: (row: T) => string
  onRowClick?: (row: T) => void
  initialSort?: { key: string; dir: SortDir }
  empty: ReactNode
  caption: string
}) {
  const [sortKey, setSortKey] = useState<string | null>(initialSort?.key ?? null)
  const [dir, setDir] = useState<SortDir>(initialSort?.dir ?? "asc")

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sortKey)
    if (!col?.sortValue) return rows
    const factor = dir === "asc" ? 1 : -1
    return [...rows].sort((a, b) => {
      const av = col.sortValue?.(a)
      const bv = col.sortValue?.(b)
      if (av === bv) return 0
      if (av === null || av === undefined) return 1
      if (bv === null || bv === undefined) return -1
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * factor
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * factor
    })
  }, [rows, columns, sortKey, dir])

  function toggle(key: string) {
    if (sortKey === key) {
      setDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setDir("asc")
    }
  }

  if (rows.length === 0) return <>{empty}</>

  return (
    <div className="min-w-0">
      <div className="mb-3 flex items-center gap-2 md:hidden">
        <label className="flex items-center gap-2 text-meta text-muted-foreground">
          Sort by
          <NativeSelect value={sortKey ?? ""} onChange={(e) => setSortKey(e.target.value)} className="w-auto">
            {columns.filter((c) => c.sortValue && !c.secondary).map((c) => (
              <option key={c.key} value={c.key}>{c.header}</option>
            ))}
          </NativeSelect>
        </label>
        <Button
          size="icon"
          variant="secondary"
          onClick={() => setDir((d) => (d === "asc" ? "desc" : "asc"))}
          aria-label={dir === "asc" ? "Sorted ascending. Switch to descending" : "Sorted descending. Switch to ascending"}
        >
          {dir === "asc" ? <ArrowUp className="h-5 w-5" aria-hidden="true" /> : <ArrowDown className="h-5 w-5" aria-hidden="true" />}
        </Button>
      </div>
    <div className="overflow-x-auto md:rounded-lg md:border md:border-border md:bg-card md:px-2">
      {/* The roles are spelled out because stacking the rows on a phone
          (display: grid) makes browsers drop the ones a table gets for free. */}
      <table role="table" className="w-full border-collapse text-meta max-md:block">
        <caption className="sr-only">{caption}</caption>
        <thead className="max-md:hidden">
          <tr>
            {columns.map((c) => {
              const active = sortKey === c.key
              const Icon = !active ? ChevronsUpDown : dir === "asc" ? ArrowUp : ArrowDown
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
                  className={`border-b border-border px-3 py-3 text-caption font-medium text-muted-foreground ${
                    c.align === "right" ? "text-right" : "text-left"
                  } ${c.width ?? ""} ${c.secondary ? "hidden md:table-cell" : ""}`}
                >
                  {c.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggle(c.key)}
                      className={`inline-flex items-center gap-1 hover:text-foreground ${
                        active ? "text-foreground" : ""
                      }`}
                    >
                      {c.header}
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      <span className="sr-only">
                        {active ? `sorted ${dir === "asc" ? "ascending" : "descending"}` : "sort by this column"}
                      </span>
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-md:block max-md:border-t max-md:border-border">
          {sorted.map((row) => (
            <tr
              role="row"
              key={getRowId(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onKeyDown={
                onRowClick
                  ? (e) => {
                      if (e.key === "Enter") onRowClick(row)
                    }
                  : undefined
              }
              className={`border-b border-border md:last:border-b-0 max-md:grid max-md:grid-flow-row-dense max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-4 max-md:gap-y-0.5 max-md:py-4 ${
                onRowClick ? "cursor-pointer transition-colors hover:bg-muted focus-visible:bg-muted" : ""
              }`}
            >
              {columns.map((c) => (
                <td
                  role="cell"
                  key={c.key}
                  className={`align-middle max-md:col-start-1 md:px-3 md:py-3.5 ${c.phone ? PHONE[c.phone] : ""} ${c.align === "right" ? "text-right tabular-nums" : ""} ${
                    c.secondary ? "hidden md:table-cell" : ""
                  }`}
                >
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </div>
  )
}
