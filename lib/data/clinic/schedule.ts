"use client"

import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"
import { useLive, must, readOutcome, sentenceFor, type LiveResult, type LiveOptions } from "./use-live"
import { dayBounds } from "./time"
import { validateHours, fromDbTime, collapseHours, type HoursRow } from "./hours"
import { dbErrorMessage } from "@/lib/data/db-error"

type ApptRow = Database["public"]["Tables"]["appointments"]["Row"]
export type AppointmentStatus = Database["public"]["Enums"]["appointment_status"]

export interface AppointmentType {
  id: string
  name: string
  durationMin: number
  priceCents: number
  colour: string
  isOnlineBookable: boolean
  requiresConfirmation: boolean
  isActive: boolean
}

export interface Appointment {
  id: string
  startsAt: string
  endsAt: string
  status: AppointmentStatus
  reason: string | null
  note: string | null
  source: string
  patientId: string | null
  patientName: string
  species: string | null
  isLinked: boolean
  customerId: string | null
  customerName: string
  customerPhone: string | null
  staffId: string | null
  staffName: string
  typeId: string | null
  typeName: string
  colour: string
  arrivedAt: string | null
  behaviouralAlert: string | null
}

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  requested: "Requested",
  booked: "Booked",
  arrived: "Arrived",
  in_progress: "In room",
  ready: "Ready",
  completed: "Completed",
  no_show: "No show",
  cancelled: "Cancelled",
}

/** Which moves the console offers. The database holds the same table. */
export const NEXT_STATUS: Record<AppointmentStatus, AppointmentStatus[]> = {
  requested: ["booked", "cancelled"],
  booked: ["arrived", "no_show", "cancelled"],
  arrived: ["in_progress", "cancelled", "no_show"],
  in_progress: ["ready", "completed"],
  ready: ["completed", "in_progress"],
  completed: [],
  no_show: ["booked", "cancelled"],
  cancelled: [],
}

export const OPEN_STATUSES: AppointmentStatus[] = [
  "requested",
  "booked",
  "arrived",
  "in_progress",
  "ready",
]

const APPT_SELECT =
  "*, clinic_patients(id, name, species, pet_id, behavioural_alert), clinic_customers(id, first_name, last_name, phone), appointment_types(id, name, colour), business_staff(id, profiles!business_staff_profile_id_fkey(full_name))"

type ApptJoined = ApptRow & {
  clinic_patients: { id: string; name: string; species: string; pet_id: string | null; behavioural_alert: string | null } | null
  clinic_customers: { id: string; first_name: string; last_name: string | null; phone: string | null } | null
  appointment_types: { id: string; name: string; colour: string } | null
  business_staff: { id: string; profiles: { full_name: string | null } | null } | null
}

function mapAppointment(r: ApptJoined): Appointment {
  return {
    id: r.id,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    status: r.status,
    reason: r.reason,
    note: r.note,
    source: r.source,
    patientId: r.patient_id,
    patientName: r.clinic_patients?.name ?? "Unassigned",
    species: r.clinic_patients?.species ?? null,
    isLinked: Boolean(r.clinic_patients?.pet_id),
    customerId: r.customer_id,
    customerName: r.clinic_customers
      ? [r.clinic_customers.first_name, r.clinic_customers.last_name].filter(Boolean).join(" ")
      : "—",
    customerPhone: r.clinic_customers?.phone ?? null,
    staffId: r.staff_id,
    staffName: r.business_staff?.profiles?.full_name ?? "Unassigned",
    typeId: r.type_id,
    typeName: r.appointment_types?.name ?? r.reason ?? "Appointment",
    colour: r.appointment_types?.colour ?? "#FD9340",
    arrivedAt: r.arrived_at,
    behaviouralAlert: r.clinic_patients?.behavioural_alert ?? null,
  }
}

export function useAppointmentTypes(businessId: string | null): LiveResult<AppointmentType[]> {
  return useLive<AppointmentType[]>(
    "appointment types",
    [],
    async (db) => {
      const rows = must(
        await db
          .from("appointment_types")
          .select("*")
          .eq("business_id", businessId as string)
          .order("sort_order"),
      ) as Array<Database["public"]["Tables"]["appointment_types"]["Row"]>
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        durationMin: r.duration_min,
        priceCents: r.price_cents,
        colour: r.colour,
        isOnlineBookable: r.is_online_bookable,
        requiresConfirmation: r.requires_confirmation,
        isActive: r.is_active,
      }))
    },
    [businessId],
    Boolean(businessId),
  )
}

/** One day of the book, in the practice's own timezone. */
export function useDayAppointments(
  businessId: string | null,
  dateISO: string,
  tz: string,
): LiveResult<Appointment[]> {
  return useLive<Appointment[]>(
    "the day's appointments",
    [],
    async (db) => {
      const { from, to } = dayBounds(dateISO, tz)
      const rows = must(
        await db
          .from("appointments")
          .select(APPT_SELECT)
          .eq("business_id", businessId as string)
          .gte("starts_at", from)
          .lt("starts_at", to)
          .order("starts_at"),
      ) as ApptJoined[]
      return rows.map(mapAppointment)
    },
    [businessId, dateISO, tz],
    Boolean(businessId),
  )
}

/** Everything still open, whatever day it sits on — drives the Today board. */
export function useOpenAppointments(
  businessId: string | null,
  tz: string,
  options?: LiveOptions,
): LiveResult<Appointment[]> {
  return useLive<Appointment[]>(
    "open appointments",
    [],
    async (db) => {
      const { from, to } = dayBounds(new Date().toISOString().slice(0, 10), tz)
      const rows = must(
        await db
          .from("appointments")
          .select(APPT_SELECT)
          .eq("business_id", businessId as string)
          .in("status", OPEN_STATUSES)
          .gte("starts_at", new Date(Date.parse(from) - 3 * 86400_000).toISOString())
          .lt("starts_at", to)
          .order("starts_at"),
      ) as ApptJoined[]
      return rows.map(mapAppointment)
    },
    [businessId, tz],
    Boolean(businessId),
    options,
  )
}

/**
 * The two numbers on the navigation: who is in the waiting room (Today's
 * badge, the same window the board reads) and how many emergencies are on
 * their way (Emergency's). Head-only counts, refreshed with the board.
 */
export function useConsoleCounts(
  businessId: string | null,
  tz: string,
  options?: LiveOptions,
): LiveResult<{ waiting: number | null; inbound: number | null }> {
  return useLive<{ waiting: number | null; inbound: number | null }>(
    "the waiting room count",
    { waiting: null, inbound: null },
    async (db) => {
      const { from, to } = dayBounds(new Date().toISOString().slice(0, 10), tz)
      const [waiting, inbound] = await Promise.all([
        db
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("business_id", businessId as string)
          .eq("status", "arrived")
          .gte("starts_at", new Date(Date.parse(from) - 3 * 86400_000).toISOString())
          .lt("starts_at", to),
        db
          .from("emergency_arrivals")
          .select("id", { count: "exact", head: true })
          .eq("business_id", businessId as string)
          .eq("status", "incoming"),
      ])
      // A count that failed is unknown, not zero: the badge stays off.
      return {
        waiting: waiting.error ? null : waiting.count,
        inbound: inbound.error ? null : inbound.count,
      }
    },
    [businessId, tz],
    Boolean(businessId),
    options,
  )
}

export function usePatientAppointments(patientId: string | null): LiveResult<Appointment[]> {
  return useLive<Appointment[]>(
    "this patient's appointments",
    [],
    async (db) => {
      const rows = must(
        await db
          .from("appointments")
          .select(APPT_SELECT)
          .eq("patient_id", patientId as string)
          .order("starts_at", { ascending: false })
          .limit(50),
      ) as ApptJoined[]
      return rows.map(mapAppointment)
    },
    [patientId],
    Boolean(patientId),
  )
}

export interface NewAppointmentInput {
  businessId: string
  patientId: string
  customerId: string | null
  typeId: string
  staffId: string | null
  locationId: string | null
  startsAt: string
  durationMin: number
  reason?: string
  note?: string
  source?: string
}

export async function createAppointment(input: NewAppointmentInput): Promise<{ error: string | null }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const start = new Date(input.startsAt)
  if (Number.isNaN(start.getTime())) return { error: "That start time is not valid." }
  const end = new Date(start.getTime() + input.durationMin * 60_000)

  // The database has no overlap constraint, so the console checks before it
  // writes. A clash is still possible under a race; that is why the clash is a
  // warning here and never silent corruption.
  if (input.staffId) {
    const { data: clash } = await db
      .from("appointments")
      .select("id")
      .eq("staff_id", input.staffId)
      .in("status", OPEN_STATUSES)
      .lt("starts_at", end.toISOString())
      .gt("ends_at", start.toISOString())
      .limit(1)
    if (clash && clash.length > 0) {
      return { error: "That clinician already has an appointment overlapping this time." }
    }
  }

  const { error } = await db.from("appointments").insert({
    business_id: input.businessId,
    patient_id: input.patientId,
    customer_id: input.customerId,
    type_id: input.typeId,
    staff_id: input.staffId,
    location_id: input.locationId,
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
    reason: input.reason ?? null,
    note: input.note ?? null,
    source: input.source ?? "staff",
    status: "booked",
  })
  return { error: error ? dbErrorMessage(error, "Couldn't book the appointment. Try again.") : null }
}

export async function setAppointmentStatus(
  appointmentId: string,
  status: AppointmentStatus,
  note?: string,
): Promise<{ error: string | null }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const { data, error } = await db.rpc("clinic_set_appointment_status", {
    p_appointment: appointmentId,
    p_status: status,
    p_note: note ?? undefined,
  })
  // A transport failure's text is for developers; say what to do instead.
  if (error) return { error: "Couldn't update the appointment. Try again." }
  const out = readOutcome(data)
  return { error: out.ok ? null : sentenceFor(out.error) }
}

export async function rescheduleAppointment(
  appointmentId: string,
  startsAt: string,
  durationMin: number,
): Promise<{ error: string | null }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const start = new Date(startsAt)
  const end = new Date(start.getTime() + durationMin * 60_000)
  const { error } = await db
    .from("appointments")
    .update({ starts_at: start.toISOString(), ends_at: end.toISOString() })
    .eq("id", appointmentId)
  return { error: error ? dbErrorMessage(error, "Couldn't reschedule the appointment. Try again.") : null }
}

export async function openVisitForAppointment(
  appointmentId: string,
): Promise<{ error: string | null; visitId?: string }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const { data, error } = await db.rpc("clinic_open_visit", { p_appointment: appointmentId })
  if (error) return { error: dbErrorMessage(error, "Couldn't open the visit. Try again.") }
  return { error: null, visitId: data as string }
}

export interface Slot {
  startsAt: string
  endsAt: string
  staffId: string
  staffName: string
}

export function useAvailableSlots(
  businessId: string | null,
  typeId: string | null,
  dateISO: string,
): LiveResult<Slot[]> {
  return useLive<Slot[]>(
    "available times",
    [],
    async (db) => {
      const { data, error } = await db.rpc("clinic_available_slots", {
        p_business: businessId as string,
        p_type: typeId as string,
        p_date: dateISO,
      })
      if (error) throw new Error(dbErrorMessage(error, "Couldn't load available times. Try again."))
      const raw = (Array.isArray(data) ? data : []) as Array<Record<string, string>>
      return raw.map((s) => ({
        startsAt: s.starts_at,
        endsAt: s.ends_at,
        staffId: s.staff_id,
        staffName: s.staff_name,
      }))
    },
    [businessId, typeId, dateISO],
    Boolean(businessId && typeId),
  )
}

/* --------------------------- services and hours --------------------------- */

/**
 * Add or edit an appointment type. Never deletes: a type past appointments
 * point at is switched off (is_active false), which also takes it off the
 * public booking page (appt_types_public_read). The values arrive already
 * checked by validateAppointmentType; appointment_types_staff
 * (20260901000002) lets any staff member of the practice write here.
 */
export async function saveAppointmentType(input: {
  id?: string
  businessId: string
  name: string
  durationMin: number
  priceCents: number
  isOnlineBookable: boolean
  isActive: boolean
  sortOrder?: number
}): Promise<{ error: string | null }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const payload = {
    business_id: input.businessId,
    name: input.name,
    duration_min: input.durationMin,
    price_cents: input.priceCents,
    is_online_bookable: input.isOnlineBookable,
    is_active: input.isActive,
  }
  const { error } = input.id
    ? await db.from("appointment_types").update(payload).eq("id", input.id)
    : await db.from("appointment_types").insert({ ...payload, sort_order: input.sortOrder ?? 0 })
  return { error: error ? dbErrorMessage(error, "Couldn't save the appointment type. Try again.") : null }
}

/** Every clinician's weekly sessions, keyed by business_staff id. */
export function useStaffHours(businessId: string | null): LiveResult<Record<string, HoursRow[]>> {
  return useLive<Record<string, HoursRow[]>>(
    "staff hours",
    {},
    async (db) => {
      const rows = must(
        await db
          .from("staff_availability")
          .select("staff_id, weekday, start_time, end_time")
          .eq("business_id", businessId as string),
      ) as Array<{ staff_id: string; weekday: number; start_time: string; end_time: string }>
      const by: Record<string, HoursRow[]> = {}
      for (const r of rows) {
        ;(by[r.staff_id] ??= []).push({ weekday: r.weekday, start: fromDbTime(r.start_time), end: fromDbTime(r.end_time) })
      }
      for (const id of Object.keys(by)) by[id] = collapseHours(by[id])
      return by
    },
    [businessId],
    Boolean(businessId),
  )
}

/**
 * Replace one clinician's weekly hours. The new rows are inserted FIRST
 * (location_id null — every location), and only then are the old rows deleted
 * by id. Two calls, not a transaction: if the delete fails the clinician has
 * both sets for a while — duplicates, which collapseHours merges for display —
 * but never zero hours. Dated rows (valid_from/valid_to) are replaced too;
 * nothing in the console writes them.
 */
export async function replaceStaffHours(
  businessId: string,
  staffId: string,
  rows: HoursRow[],
): Promise<{ error: string | null }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const checked = validateHours(rows)
  if (!checked.ok) return { error: checked.error }
  const { data: old, error: readErr } = await db
    .from("staff_availability")
    .select("id")
    .eq("business_id", businessId)
    .eq("staff_id", staffId)
  if (readErr) return { error: dbErrorMessage(readErr, "Couldn't save the hours. Try again.") }
  if (rows.length > 0) {
    const { error: insErr } = await db.from("staff_availability").insert(
      rows.map((r) => ({
        business_id: businessId,
        staff_id: staffId,
        location_id: null,
        weekday: r.weekday,
        start_time: r.start,
        end_time: r.end,
      })),
    )
    if (insErr) return { error: dbErrorMessage(insErr, "Couldn't save the hours. Try again.") }
  }
  const oldIds = (old ?? []).map((r) => r.id)
  if (oldIds.length === 0) return { error: null }
  const { error: delErr } = await db.from("staff_availability").delete().in("id", oldIds)
  if (delErr) {
    console.error("[db] removing replaced staff hours", delErr)
    return { error: "The new hours are saved, but the old ones couldn't be removed, so both apply for now. Save again." }
  }
  return { error: null }
}
