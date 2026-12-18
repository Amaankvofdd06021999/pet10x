"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Search } from "lucide-react"
import type { ClinicMembership } from "@/lib/data/clinic/context"
import { useClinicCustomers, matchingPatients, searchTerm } from "@/lib/data/clinic/customers"
import { PatientPanel } from "./patient-panel"
import { LinkedBadge } from "./linked-badge"
import { Input } from "@/components/ui/input"
import { Modal } from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"

const MAX_RESULTS = 8

/**
 * "Find patient" in the console's header, on every screen: type a pet's name,
 * a chip, or the owner's name or phone, and pick the chart. One step from
 * anywhere, where it used to be Customers → the owner → the animal.
 */
export function FindPatient({
  clinic,
  onOpenInvoice,
}: {
  clinic: ClinicMembership
  onOpenInvoice?: (invoiceId: string) => void
}) {
  const [text, setText] = useState("")
  const [term, setTerm] = useState("")
  const [open, setOpen] = useState(false)
  const [patientId, setPatientId] = useState<string | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  // Wait for a pause in typing before asking the database.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(searchTerm(text).length >= 2 ? text : ""), 250)
    return () => clearTimeout(timer)
  }, [text])

  const customers = useClinicCustomers(term ? clinic.businessId : null, term)
  const matches = term ? matchingPatients(customers.data, term).slice(0, MAX_RESULTS) : []
  const showList = open && term !== ""

  function choose(id: string) {
    setPatientId(id)
    setOpen(false)
    setText("")
    setTerm("")
  }

  return (
    <>
      <div
        ref={boxRef}
        className="relative w-full min-w-0 sm:w-64"
        onBlur={(e) => {
          if (!boxRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false)
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false)
        }}
      >
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <label htmlFor={`${listId}-input`} className="sr-only">
          Find patient
        </label>
        <Input
          id={`${listId}-input`}
          type="search"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Find patient"
          autoComplete="off"
          aria-controls={showList ? listId : undefined}
          aria-expanded={showList}
          className="h-11 pl-9"
        />
        {showList && (
          <div
            id={listId}
            className="absolute right-0 z-40 mt-1 w-full min-w-72 overflow-hidden rounded-lg border border-border bg-card shadow-float"
          >
            {customers.isLoading ? (
              <div className="p-3">
                <Spinner />
              </div>
            ) : customers.error ? (
              <p className="px-4 py-3 text-meta text-muted-foreground">{customers.error}</p>
            ) : matches.length === 0 ? (
              <p className="px-4 py-3 text-meta text-muted-foreground">
                No patient matches. Try the pet&apos;s name, a chip, or the owner&apos;s phone.
              </p>
            ) : (
              <ul className="max-h-80 divide-y divide-border overflow-y-auto">
                {matches.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => choose(p.id)}
                      className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2.5 text-left outline-none hover:bg-muted focus-visible:bg-muted"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-meta font-semibold text-foreground">
                          {p.name}
                          {p.isDeceased ? " (deceased)" : ""}
                        </span>
                        <span className="block truncate text-caption text-muted-foreground">
                          {[p.customerName, p.customerPhone, p.microchip ? `chip ${p.microchip}` : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <LinkedBadge linked={p.isLinked} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <Modal open={patientId !== null} onClose={() => setPatientId(null)} title="Patient" wide>
        {patientId && (
          <PatientPanel
            patientId={patientId}
            clinic={clinic}
            staffId={clinic.staffId}
            onOpenInvoice={
              onOpenInvoice
                ? (id) => {
                    // Billing takes over the screen, so the chart steps aside.
                    setPatientId(null)
                    onOpenInvoice(id)
                  }
                : undefined
            }
          />
        )}
      </Modal>
    </>
  )
}
