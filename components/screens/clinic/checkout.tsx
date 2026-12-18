"use client"

import { useState, type ReactNode } from "react"
import { toast } from "sonner"
import type { ClinicMembership } from "@/lib/data/clinic/context"
import { capabilities } from "@/lib/data/clinic/context"
import { setAppointmentStatus, openVisitForAppointment, type Appointment } from "@/lib/data/clinic/schedule"
import { checkoutCompletes } from "@/lib/data/clinic/billing"
import { PatientPanel, type BillOpened } from "./patient-panel"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/dialog"

/**
 * "Check out" opens the appointment's visit (creating it if this is the
 * first time — clinic_open_visit) on the patient's chart, where its services
 * are added and "Create invoice" bills them. The appointment completes when
 * an invoice is created for this visit (checkoutCompletes), or when
 * reception checks out without one; anything else just opens Billing.
 *
 * Today's Ready column and the calendar's Completed both come through here,
 * so finishing a visit never skips billing.
 */
export function useCheckout({
  clinic,
  onOpenInvoice,
  onChanged,
}: {
  clinic: ClinicMembership
  /** Billing, with this bill open. */
  onOpenInvoice?: (invoiceId: string) => void
  /** The appointment moved on: refetch the board. */
  onChanged: () => void
}): { start: (a: Appointment) => Promise<void>; opening: string | null; modal: ReactNode } {
  const [checkout, setCheckout] = useState<{ appt: Appointment; visitId: string } | null>(null)
  const [opening, setOpening] = useState<string | null>(null)
  const [finishing, setFinishing] = useState(false)
  const caps = capabilities(clinic.role, clinic.tier, clinic.isOwner)

  async function start(a: Appointment) {
    setOpening(a.id)
    const res = await openVisitForAppointment(a.id)
    setOpening(null)
    if (res.error || !res.visitId) {
      toast.error(res.error ?? "Couldn't open the visit. Try again.")
      return
    }
    setCheckout({ appt: a, visitId: res.visitId })
  }

  /** A visit card in the check-out chart created or opened a bill. */
  function billFromCheckout(invoiceId: string, info: BillOpened) {
    const c = checkout
    if (c && checkoutCompletes({ checkoutVisitId: c.visitId, ...info })) return void finish(invoiceId)
    setCheckout(null)
    onOpenInvoice?.(invoiceId)
  }

  async function finish(invoiceId: string | null) {
    const c = checkout
    if (!c) return
    setFinishing(true)
    const res = await setAppointmentStatus(c.appt.id, "completed")
    setFinishing(false)
    if (res.error) {
      // The invoice (if any) exists either way; say what didn't happen.
      toast.error(`${c.appt.patientName} is still on the board: ${res.error}`)
    } else {
      toast.success(`${c.appt.patientName} checked out`)
    }
    setCheckout(null)
    onChanged()
    if (invoiceId) onOpenInvoice?.(invoiceId)
  }

  const modal = (
    <Modal
      open={checkout !== null}
      onClose={() => setCheckout(null)}
      title={checkout ? `Check out ${checkout.appt.patientName}` : "Check out"}
      description="Add what you did to the visit, then create the invoice."
      wide
      footer={
        <>
          <Button variant="secondary" onClick={() => setCheckout(null)}>Not yet</Button>
          <Button variant="quiet" loading={finishing} onClick={() => void finish(null)}>
            Check out without an invoice
          </Button>
        </>
      }
    >
      {checkout &&
        (checkout.appt.patientId ? (
          <PatientPanel
            patientId={checkout.appt.patientId}
            clinic={clinic}
            staffId={clinic.staffId}
            initialTab="visits"
            focusVisitId={checkout.visitId}
            onOpenInvoice={caps.takePayment && onOpenInvoice ? billFromCheckout : undefined}
          />
        ) : (
          <p className="text-meta text-muted-foreground">
            This appointment has no patient on it, so there is no chart to bill from.
          </p>
        ))}
    </Modal>
  )

  return { start, opening, modal }
}
