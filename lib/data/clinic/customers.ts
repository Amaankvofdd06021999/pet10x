"use client"

import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"
import { useLive, must, readOutcome, sentenceFor, type LiveResult } from "./use-live"
import { dbErrorMessage } from "@/lib/data/db-error"

type CustomerRow = Database["public"]["Tables"]["clinic_customers"]["Row"]
type PatientRow = Database["public"]["Tables"]["clinic_patients"]["Row"]

export interface ClinicCustomer {
  id: string
  firstName: string
  lastName: string | null
  fullName: string
  email: string | null
  phone: string | null
  city: string | null
  alertNote: string | null
  serviceReminders: boolean
  isLinked: boolean
  profileId: string | null
  patientCount: number
  patients: ClinicPatientSummary[]
}

export interface ClinicPatientSummary {
  id: string
  name: string
  species: string
  breed: string | null
  dob: string | null
  isDeceased: boolean
  isLinked: boolean
  /** The owner's Pet10x pet, when linked: what an emergency record opens by. */
  petId?: string | null
  microchip?: string | null
}

export interface ClinicPatient extends ClinicPatientSummary {
  customerId: string
  customerName: string
  customerPhone: string | null
  petId: string | null
  sex: string | null
  colour: string | null
  microchip: string | null
  weightGrams: number | null
  neutered: boolean | null
  allergies: string | null
  conditions: string | null
  medicationsNotes: string | null
  behaviouralAlert: string | null
  notes: string | null
}

function fullName(r: { first_name: string; last_name: string | null }): string {
  return [r.first_name, r.last_name].filter(Boolean).join(" ")
}

/* ------------------------------- search -------------------------------- */

/**
 * What a search may contain: letters, digits, spaces and the punctuation
 * names, emails and phone numbers use. Anything else is dropped before it
 * reaches the PostgREST filter, where a comma or a bracket would break it.
 */
export function searchTerm(raw: string): string {
  return raw
    .replace(/[^\p{L}\p{N} @.+'_-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function digitsOf(value: string): string {
  return value.replace(/\D/g, "")
}

/** A phone typed with seven or more digits, matched however it was stored. */
function phonePattern(term: string): string | null {
  if (!/^[\d\s+().-]+$/.test(term)) return null
  const digits = digitsOf(term)
  return digits.length >= 7 ? `%${digits.split("").join("%")}%` : null
}

/** The customers filter: owner name, phone, email, or an owner of a matching pet. */
export function customerSearchFilter(term: string, petOwnerIds: string[]): string {
  const safe = searchTerm(term)
  const phone = phonePattern(safe)
  const parts = [
    `first_name.ilike.%${safe}%`,
    `last_name.ilike.%${safe}%`,
    `phone.ilike.${phone ?? `%${safe}%`}`,
    `email.ilike.%${safe}%`,
  ]
  // "Jane Whitfield" is a first name and a last name, never one column.
  const words = safe.split(" ")
  if (!phone && words.length > 1) {
    parts.push(`and(first_name.ilike.%${words[0]}%,last_name.ilike.%${words.slice(1).join(" ")}%)`)
  }
  if (petOwnerIds.length > 0) parts.push(`id.in.(${petOwnerIds.join(",")})`)
  return parts.join(",")
}

/** The patients filter that finds the owners above: pet name or microchip. */
export function patientSearchFilter(term: string): string {
  const safe = searchTerm(term)
  return `name.ilike.%${safe}%,microchip.ilike.%${safe}%`
}

export interface PatientMatch extends ClinicPatientSummary {
  customerId: string
  customerName: string
  customerPhone: string | null
}

/**
 * The animals a search points at. A match on the owner brings the whole
 * household; a match on a pet's name or chip brings just that animal.
 */
export function matchingPatients(customers: ClinicCustomer[], raw: string): PatientMatch[] {
  const term = searchTerm(raw).toLowerCase()
  if (!term) return []
  const digits = digitsOf(term)
  const phoneLike = phonePattern(term) !== null
  const has = (value: string | null | undefined) => Boolean(value && value.toLowerCase().includes(term))
  const out: PatientMatch[] = []
  for (const c of customers) {
    const ownerMatch =
      has(c.firstName) || has(c.lastName) || has(c.fullName) || has(c.email) || has(c.phone) ||
      (phoneLike && c.phone !== null && digitsOf(c.phone).includes(digits))
    for (const p of c.patients) {
      if (ownerMatch || has(p.name) || has(p.microchip)) {
        out.push({ ...p, customerId: c.id, customerName: c.fullName, customerPhone: c.phone })
      }
    }
  }
  return out
}

/**
 * Search tolerates what reception hears on the phone: the owner's name, phone
 * or email, or the pet's name or microchip.
 */
export function useClinicCustomers(businessId: string | null, search: string): LiveResult<ClinicCustomer[]> {
  return useLive<ClinicCustomer[]>(
    "customers",
    [],
    async (db) => {
      let q = db
        .from("clinic_customers")
        .select("*, clinic_patients(id, name, species, breed, dob, is_deceased, pet_id, microchip)")
        .eq("business_id", businessId as string)
        .eq("is_active", true)
        .order("last_name", { nullsFirst: false })
        .limit(200)
      const term = searchTerm(search)
      if (term) {
        // A pet's name or chip lives on the patient, so find those owners first.
        const pets = must(
          await db
            .from("clinic_patients")
            .select("customer_id")
            .eq("business_id", businessId as string)
            .or(patientSearchFilter(term))
            .limit(100),
        ) as Array<{ customer_id: string }>
        const owners = [...new Set(pets.map((p) => p.customer_id))]
        q = q.or(customerSearchFilter(term, owners))
      }
      const rows = must(await q) as Array<
        CustomerRow & { clinic_patients: Array<Pick<PatientRow, "id" | "name" | "species" | "breed" | "dob" | "is_deceased" | "pet_id" | "microchip">> }
      >
      return rows.map((r) => ({
        id: r.id,
        firstName: r.first_name,
        lastName: r.last_name,
        fullName: fullName(r),
        email: r.email,
        phone: r.phone,
        city: r.city,
        alertNote: r.alert_note,
        serviceReminders: r.service_reminders,
        isLinked: r.profile_id !== null,
        profileId: r.profile_id,
        patientCount: r.clinic_patients?.length ?? 0,
        patients: (r.clinic_patients ?? []).map((p) => ({
          id: p.id,
          name: p.name,
          species: p.species,
          breed: p.breed,
          dob: p.dob,
          isDeceased: p.is_deceased,
          isLinked: p.pet_id !== null,
          petId: p.pet_id,
          microchip: p.microchip,
        })),
      }))
    },
    [businessId, search],
    Boolean(businessId),
  )
}

export function useClinicPatient(patientId: string | null): LiveResult<ClinicPatient | null> {
  return useLive<ClinicPatient | null>(
    "this patient",
    null,
    async (db) => {
      const rows = must(
        await db
          .from("clinic_patients")
          .select("*, clinic_customers(id, first_name, last_name, phone)")
          .eq("id", patientId as string)
          .limit(1),
      ) as Array<PatientRow & { clinic_customers: Pick<CustomerRow, "id" | "first_name" | "last_name" | "phone"> | null }>
      const r = rows[0]
      if (!r) return null
      return {
        id: r.id,
        name: r.name,
        species: r.species,
        breed: r.breed,
        dob: r.dob,
        isDeceased: r.is_deceased,
        isLinked: r.pet_id !== null,
        customerId: r.customer_id,
        customerName: r.clinic_customers ? fullName(r.clinic_customers) : "Customer",
        customerPhone: r.clinic_customers?.phone ?? null,
        petId: r.pet_id,
        sex: r.sex,
        colour: r.colour,
        microchip: r.microchip,
        weightGrams: r.weight_grams,
        neutered: r.neutered,
        allergies: r.allergies,
        conditions: r.conditions,
        medicationsNotes: r.medications_notes,
        behaviouralAlert: r.behavioural_alert,
        notes: r.notes,
      }
    },
    [patientId],
    Boolean(patientId),
  )
}

export function useClinicPatients(businessId: string | null, search: string): LiveResult<ClinicPatient[]> {
  return useLive<ClinicPatient[]>(
    "patients",
    [],
    async (db) => {
      let q = db
        .from("clinic_patients")
        .select("*, clinic_customers(id, first_name, last_name, phone)")
        .eq("business_id", businessId as string)
        .eq("is_active", true)
        .order("name")
        .limit(200)
      const term = search.trim()
      if (term) {
        const safe = term.replace(/[%,()]/g, " ")
        q = q.or(`name.ilike.%${safe}%,microchip.ilike.%${safe}%,breed.ilike.%${safe}%`)
      }
      const rows = must(await q) as Array<
        PatientRow & { clinic_customers: Pick<CustomerRow, "id" | "first_name" | "last_name" | "phone"> | null }
      >
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        species: r.species,
        breed: r.breed,
        dob: r.dob,
        isDeceased: r.is_deceased,
        isLinked: r.pet_id !== null,
        customerId: r.customer_id,
        customerName: r.clinic_customers ? fullName(r.clinic_customers) : "Customer",
        customerPhone: r.clinic_customers?.phone ?? null,
        petId: r.pet_id,
        sex: r.sex,
        colour: r.colour,
        microchip: r.microchip,
        weightGrams: r.weight_grams,
        neutered: r.neutered,
        allergies: r.allergies,
        conditions: r.conditions,
        medicationsNotes: r.medications_notes,
        behaviouralAlert: r.behavioural_alert,
        notes: r.notes,
      }))
    },
    [businessId, search],
    Boolean(businessId),
  )
}

export interface NewCustomerInput {
  firstName: string
  lastName?: string
  email?: string
  phone?: string
  city?: string
  petName?: string
  species?: Database["public"]["Enums"]["pet_species"]
  breed?: string
}

/** Reception's fastest path: a person and their animal in one action. */
export async function createCustomerWithPatient(
  businessId: string,
  input: NewCustomerInput,
): Promise<{ error: string | null; customerId?: string; patientId?: string }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  if (!input.firstName.trim()) return { error: "A first name is required." }

  const { data: cust, error: cErr } = await db
    .from("clinic_customers")
    .insert({
      business_id: businessId,
      first_name: input.firstName.trim(),
      last_name: input.lastName?.trim() || null,
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
      city: input.city?.trim() || null,
    })
    .select("id")
    .single()
  if (cErr || !cust) return { error: dbErrorMessage(cErr, "Couldn't create the customer. Try again.") }

  if (!input.petName?.trim()) return { error: null, customerId: cust.id }

  const { data: pat, error: pErr } = await db
    .from("clinic_patients")
    .insert({
      business_id: businessId,
      customer_id: cust.id,
      name: input.petName.trim(),
      species: input.species ?? "dog",
      breed: input.breed?.trim() || null,
    })
    .select("id")
    .single()
  if (pErr) return { error: dbErrorMessage(pErr, "The customer is saved, but the pet couldn't be added. Add it from their page."), customerId: cust.id }
  return { error: null, customerId: cust.id, patientId: pat?.id }
}

/** A household usually has more than one animal. */
export async function addPatientToCustomer(
  businessId: string,
  customerId: string,
  input: {
    name: string
    species?: Database["public"]["Enums"]["pet_species"]
    breed?: string
    dob?: string
    sex?: Database["public"]["Enums"]["pet_sex"]
    microchip?: string
  },
): Promise<{ error: string | null; patientId?: string }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  if (!input.name.trim()) return { error: "What is the animal called?" }
  const { data, error } = await db
    .from("clinic_patients")
    .insert({
      business_id: businessId,
      customer_id: customerId,
      name: input.name.trim(),
      species: input.species ?? "dog",
      breed: input.breed?.trim() || null,
      dob: input.dob || null,
      sex: input.sex ?? "unknown",
      microchip: input.microchip?.trim() || null,
    })
    .select("id")
    .single()
  if (error) return { error: dbErrorMessage(error, "Couldn't add the pet. Try again.") }
  return { error: null, patientId: data?.id }
}

/** Archiving keeps the history; deleting a customer would take the visits too. */
export async function archiveCustomer(id: string, archived = true): Promise<{ error: string | null }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const { error } = await db.from("clinic_customers").update({ is_active: !archived }).eq("id", id)
  return { error: error ? dbErrorMessage(error, "Couldn't archive the customer. Try again.") : null }
}

export async function updatePatient(
  id: string,
  patch: Database["public"]["Tables"]["clinic_patients"]["Update"],
): Promise<{ error: string | null }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const { error } = await db.from("clinic_patients").update(patch).eq("id", id)
  return { error: error ? dbErrorMessage(error, "Couldn't save the patient. Try again.") : null }
}

export async function updateCustomer(
  id: string,
  patch: Database["public"]["Tables"]["clinic_customers"]["Update"],
): Promise<{ error: string | null }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const { error } = await db.from("clinic_customers").update(patch).eq("id", id)
  return { error: error ? dbErrorMessage(error, "Couldn't save the customer. Try again.") : null }
}

/* --------------------------- shared records ----------------------------- */

export interface SharedRecord {
  ok: boolean
  linked: boolean
  shared: boolean
  scopes: string[]
  expiresAt: string | null
  error?: string
  data: {
    identity?: Record<string, unknown>
    health?: Record<string, string | null>
    vaccinations?: Array<Record<string, unknown>>
    documents?: Array<Record<string, unknown>>
    care_log?: Array<Record<string, unknown>>
    other_clinic_records?: Array<Record<string, unknown>>
  }
}

/**
 * The ONLY route to an owner's records. It checks the grant and writes an
 * access-log row in the same call, so "every read is logged" is true by
 * construction rather than by everyone remembering to log.
 */
export function useSharedRecord(patientId: string | null): LiveResult<SharedRecord | null> {
  return useLive<SharedRecord | null>(
    "this shared record",
    null,
    async (db) => {
      const { data, error } = await db.rpc("clinic_fetch_shared_record", { p_patient: patientId as string })
      if (error) throw new Error(dbErrorMessage(error, "Couldn't load the shared record. Try again."))
      const raw = readOutcome(data)
      if (!raw.ok) throw new Error(sentenceFor(raw.error))
      return {
        ok: true,
        linked: Boolean(raw.linked),
        shared: Boolean(raw.shared),
        scopes: (raw.scopes as string[]) ?? [],
        expiresAt: (raw.expires_at as string) ?? null,
        data: (raw.data as SharedRecord["data"]) ?? {},
      }
    },
    [patientId],
    Boolean(patientId),
  )
}

export async function requestRecordShare(
  businessId: string,
  patientId: string,
  petId: string,
  profileId: string,
  scopes: string[],
  message?: string,
): Promise<{ error: string | null }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const { error } = await db.from("record_share_requests").insert({
    business_id: businessId,
    patient_id: patientId,
    pet_id: petId,
    profile_id: profileId,
    scopes,
    message: message ?? null,
  })
  return { error: error ? dbErrorMessage(error, "Couldn't send the record request. Try again.") : null }
}

/**
 * Ask the owner for the pet's details.
 *
 * One action for the practice; underneath it is a records request for a linked
 * patient and a link request for one that is not linked yet.
 */
export async function requestPetDetails(
  patientId: string,
  scopes?: string[],
  message?: string,
  email?: string,
): Promise<{ error: string | null; kind?: string; alreadyPending?: boolean; delivered?: boolean }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const { data, error } = await db.rpc("clinic_request_pet_details", {
    p_patient: patientId,
    p_scopes: scopes ?? undefined,
    p_message: message ?? undefined,
    p_email: email ?? undefined,
  })
  if (error) return { error: dbErrorMessage(error, "Couldn't send the request. Try again.") }
  const out = readOutcome(data)
  if (!out.ok) {
    const code = out.error
    if (code === "already_shared") return { error: "This owner is already sharing with you." }
    if (code === "email_required") return { error: "Add an email to the customer first, so we know who to ask." }
    if (code === "not_permitted_for_type") return { error: "This kind of business cannot request pet records." }
    return { error: sentenceFor(code) }
  }
  return {
    error: null,
    kind: out.kind as string,
    alreadyPending: Boolean(out.already_pending),
    delivered: out.delivered !== false,
  }
}

export async function redeemDeskCode(
  businessId: string,
  code: string,
  patientId?: string,
): Promise<{ error: string | null; petId?: string }> {
  const db = getSupabaseBrowserClient()
  if (!db) return { error: "Not configured." }
  const { data, error } = await db.rpc("clinic_redeem_desk_code", {
    p_business: businessId,
    p_code: code,
    p_patient: patientId ?? undefined,
  })
  if (error) return { error: dbErrorMessage(error, "Couldn't check that code. Try again.") }
  const out = readOutcome(data)
  if (!out.ok) return { error: sentenceFor(out.error) }
  return { error: null, petId: out.pet_id as string }
}
