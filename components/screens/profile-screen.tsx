"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useRef, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { usePets, useUnreadNotificationCount, useMyBuildingLink, useMemorialPets } from "@/lib/data"
import { exportMyData, deleteMyAccount, updateMyProfile } from "@/lib/data/account"
import { useMyCases } from "@/lib/data/live"
import { isTerminal } from "@/lib/data/violations"
import { userError } from "@/lib/user-error"
import { toast } from "sonner"
import { InitialAvatar } from "@/components/initial-avatar"
import { MenuRow, MenuSection } from "@/components/ui/menu-row"
import { BellButton } from "@/components/bell-button"
import { IOSNavBar } from "@/components/ios-nav-bar"
import { PersonaSwitcher } from "@/components/persona-switcher"
import { PERSONA_LABEL } from "@/lib/rbac"
import { AddressCard } from "@/components/screens/profile/address-card"
import { HelpLegalSection } from "@/components/legal/help-legal-section"
import {
  Accessibility,
  Bell,
  Building2,
  CalendarCheck,
  ChevronRight,
  Download,
  Trash2,
  Loader2,
  Camera,
  Scale,
  Stethoscope,
  type LucideIcon,
} from "lucide-react"
import Image from "next/image"
import { canOptimize } from "@/lib/image-src"
import { DialogDescription, DialogLayer, DialogTitle } from "@/components/ui/dialog"
import { DonateSpcaCard } from "@/components/donate-spca"
import { PetPickerSheet } from "@/components/pet-picker-sheet"
import { pickPet } from "@/lib/data/pet-picker"
import { NotificationSettingsSheet } from "@/components/notification-settings-sheet"

interface MenuItem {
  icon: LucideIcon
  label: string
  detail?: string
  /** Renders the row visibly disabled. See the note below. */
  unbuilt?: true
}

/**
 * This menu listed FIFTEEN rows. Three navigated; the other twelve fell
 * through `handleItem` to `toast(label, { description: "Coming soon." })`, so
 * four fifths of the resident's own settings menu was a promise nobody had
 * made.
 *
 * What is left is the five that are true, and the rule is now structural
 * rather than remembered: `handleItem` has NO fallback branch, so a row added
 * here without a destination does nothing at all rather than silently claiming
 * a future.
 *
 * WHAT WAS REMOVED, AND WHY — so nobody re-adds it thinking it was an
 * oversight:
 *
 *   Compliance Status  Nothing computes a resident-facing compliance status.
 *                      `computeCompliance` (live.ts:53) is reached only by
 *                      `useBuildingPets`, which is the MANAGER's list;
 *                      `useMyCompleteness` renders in exactly one place, Home's
 *                      dismissible MissingInfoCard; and `ownerComplianceScore`
 *                      is a literal 0 in a mock hook with no consumer. The
 *                      records behind it — vaccinations and documents, with
 *                      their current/expiring/expired badges — are already two
 *                      rows above under Pet Profiles and Documents & Records.
 *                      (The plan said route this to `pet-care`. `pet-care` is
 *                      the CareTracker — meals, walks, medication. It has no
 *                      compliance in it, and sending this row there would have
 *                      replaced a toast with a wrong destination.)
 *   Achievements       Nothing computes an achievement. No table, no column.
 *   Subscription,      No settings store exists — not a table, not a column on
 *   Privacy & Security,`profiles`, not localStorage — and none is planned in
 *   Language,          any of Phases 4-8. "Language: English" and
 *   Appearance         "Appearance: System" additionally displayed a stored
 *                      preference that was never stored anywhere.
 *   Notification       RESTORED, Part D, as "Notifications" under Settings.
 *   Settings           `profiles.notify_email` / `notify_push` exist now and
 *                      the dispatcher reads them, so the row opens a sheet
 *                      with two real switches.
 *   Rate Pet10x        No destination exists — there is no store listing to
 *                      rate.
 *   Help & FAQ,        RESTORED, Part C. `/help`, `/terms` and `/privacy` are
 *   Terms & Privacy    real public pages now, so these are links again — in
 *                      the "Help & legal" section below Privacy & data
 *                      (components/legal/help-legal-section.tsx), with the
 *                      support address from lib/site.ts.
 *
 * The `unbuilt` rows are kept BECAUSE a named phase builds them, and those
 * plans instruct their implementer to re-enable the row they expect to find
 * disabled here. Re-enabling one is deleting `unbuilt: true` and adding a line
 * to `handleItem`.
 *
 *   Building Rules          → DONE, Phase 6. The row now opens
 *                             `building-rules`, which shows this building's
 *                             real compliance requirements and the house rules
 *                             its manager published. NOTE FOR WHOEVER RUNS A
 *                             LATER PASS OVER THIS FILE: it is deliberately no
 *                             longer disabled.
 *   Accommodation Requests  → DONE, Phase 7. The row now opens
 *                             `accommodations`, where a resident files an ESA
 *                             or service-animal request and attaches the
 *                             supporting letter. SAME NOTE AS ABOVE: it is
 *                             deliberately no longer disabled.
 *
 * "Favorite Services" is now "My Bookings". There is no favourites store —
 * the row opened the services directory, which is not a list of anything the
 * resident chose. Their bookings are.
 */
const MENU_SECTIONS: { title: string; items: MenuItem[] }[] = [
  {
    /* Pet Profiles and Documents & Records are the two tiles above.
       Shown to everyone: My Bookings used to sit under Building, which is
       hidden until a building approves you, so a standalone owner's bookings
       had no way in from here. (This section was "My Pets".) */
    title: "Pet care",
    items: [
      { icon: CalendarCheck, label: "My Bookings" },
      { icon: Stethoscope, label: "My vets & sharing" },
    ],
  },
  {
    title: "Building",
    items: [
      { icon: Building2, label: "Building Rules" },
      { icon: Scale, label: "Violations & Fines" },
      { icon: Accessibility, label: "Accommodation Requests" },
    ],
  },
  {
    title: "Settings",
    items: [{ icon: Bell, label: "Notifications", detail: "Email, push" }],
  },
]

interface ProfileScreenProps {
  /* Same shape as `handleNavigate` in app/app/page.tsx; `tab` opens
     `pet-detail` on a tab other than Overview. */
  onNavigate?: (screen: string, id?: string, petId?: string, tab?: string) => void
}

export function ProfileScreen({ onNavigate }: ProfileScreenProps) {
  const { user, signOut, updateLocalUser, viewAs } = useAuth()
  const { data: pets } = usePets()
  const { data: buildingLink, isLoading: linkLoading } = useMyBuildingLink()
  const cases = useMyCases()
  /* Open bylaw cases, badged on their row. No badge while loading or after a
     failed read — never a "0" that is really a failure. */
  const openCases = cases.isLoading || cases.error ? 0 : cases.data.filter((c) => !isTerminal(c.stage)).length
  const { data: memorial } = useMemorialPets()
  const unreadCount = useUnreadNotificationCount()
  const [busy, setBusy] = useState<"export" | "delete" | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState(user?.name ?? "")
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null)
  const [editAvatarPreview, setEditAvatarPreview] = useState<string | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)
  /* Which row opened the pet picker — its answer decides the tab. */
  const [picking, setPicking] = useState<"profiles" | "documents" | null>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const avatarInput = useRef<HTMLInputElement>(null)

  function openEdit() {
    setEditName(user?.name ?? "")
    setEditAvatarFile(null)
    setEditAvatarPreview(null)
    setEditing(true)
  }

  function handleAvatarPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setEditAvatarFile(file)
    setEditAvatarPreview(URL.createObjectURL(file))
  }

  async function handleSaveProfile() {
    if (!editName.trim()) return toast.error("Name can't be empty")
    setSavingProfile(true)
    const { error, avatarUrl } = await updateMyProfile({
      fullName: editName.trim() !== user?.name ? editName.trim() : undefined,
      avatarFile: editAvatarFile ?? undefined,
    })
    setSavingProfile(false)
    if (error) return toast.error("Couldn't update profile", { description: userError(error, "Try again in a moment.") })
    updateLocalUser({ name: editName.trim(), ...(avatarUrl ? { avatar: avatarUrl } : {}) })
    toast.success("Profile updated")
    setEditing(false)
  }

  async function handleExport() {
    setBusy("export")
    const data = await exportMyData()
    setBusy(null)
    if (!data) return toast.error("Couldn't export your data.")
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `pet10x-data-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("Your data was exported")
  }

  async function handleDelete() {
    setBusy("delete")
    const { error } = await deleteMyAccount()
    if (error) {
      setBusy(null)
      return toast.error("Couldn't delete account", {
        description: userError(error, "Try again, or contact support so we can finish it for you."),
      })
    }
    toast.success("Account deleted")
    await signOut()
  }

  /**
   * Only reached for rows that are not `unbuilt` — a disabled row has no
   * onClick at all.
   *
   * There is deliberately NO trailing `else`. The fallback used to be
   * `toast(label, { description: "Coming soon." })`, which meant every row
   * anybody added was born making a promise. Now a row with no branch here is
   * inert, which is visible the first time it is clicked instead of sounding
   * like a feature.
   */
  // A resident who is not linked to a building cannot have a bylaw case, an
  // accommodation request or house rules — so those rows are not shown at all
  // rather than routed to a screen that can only say "join a building first".
  // Only an APPROVED link means the building's screens can answer anything. A
  // pending request cannot yet carry a bylaw case or an accommodation.
  const linkedToBuilding = buildingLink?.status === "approved"

  /* `pet-detail` is never opened from here without an id. Without one,
     `usePet(undefined)` falls back to the oldest pet, so in a multi-pet home
     "Documents & Records" always meant one particular animal's. */
  const openPet = (petId: string, which: "profiles" | "documents") =>
    onNavigate?.("pet-detail", petId, undefined, which === "documents" ? "documents" : undefined)

  const choosePet = (which: "profiles" | "documents") => {
    const pick = pickPet(pets)
    if (pick.kind === "add") onNavigate?.("add-pet")
    else if (pick.kind === "open") openPet(pick.petId, which)
    else setPicking(which)
  }

  const handleItem = (label: string) => {
    if (label.includes("Building Rules")) onNavigate?.("building-rules")
    else if (label.includes("Violations")) onNavigate?.("my-cases")
    else if (label.includes("Accommodation")) onNavigate?.("accommodations")
    else if (label.includes("My vets")) onNavigate?.("my-vets")
    else if (label.includes("My Bookings")) onNavigate?.("my-bookings")
    else if (label === "Notifications") setNotificationsOpen(true)
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar
        title="Profile"
        largeTitle={false}
        rightAction={
          <BellButton unread={unreadCount} onClick={() => onNavigate?.("alerts")} />
        }
      />

      <main className="ios-scroll flex-1 px-4 pb-24 pt-1">
        {/* Renders itself only for accounts granted more than one persona. */}
        <PersonaSwitcher className="mb-4 w-full md:hidden" />

        {/* Joining a building is the next step for anyone not in one, so it
            leads the page. The code is always enterable here; the address
            match below still names a building that is on Pet10x. */}
        {!linkLoading && buildingLink === null && (
          <section aria-label="Join your building" className="mb-6 rounded-lg border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-foreground" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h2 className="text-title text-foreground">Join your building</h2>
                <p className="mt-0.5 text-meta text-muted-foreground">
                  If your building uses Pet10x, your manager can give you a building code. Entering it links you and
                  your pets to the building.
                </p>
                <Button size="sm" onClick={() => onNavigate?.("link-building")} className="mt-3">
                  Enter a building code
                </Button>
              </div>
            </div>
          </section>
        )}

        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-14">
          <div className="flex min-w-0 flex-col gap-4">
            <button
              onClick={openEdit}
              className="flex w-full flex-col items-center rounded-lg card-interactive px-5 py-6 text-center"
            >
              <InitialAvatar name={user?.name} src={user?.avatar} size={88} tone="brand" />
              <span className="mt-3 block max-w-full truncate font-headline text-heading font-semibold text-foreground">
                {user?.name}
              </span>
              {/* Built from whichever parts exist, so nobody sees a dangling
                  separator while a link is pending. */}
              <span className="block text-meta text-muted-foreground">{user?.building || "Pet owner"}</span>
              <span className="block text-meta text-muted-foreground">
                {[PERSONA_LABEL[viewAs], user?.memberSince ? `Since ${user.memberSince}` : null].filter(Boolean).join(" · ")}
              </span>
              <span className="mt-3 text-meta font-semibold text-foreground underline underline-offset-4">Edit profile</span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <ProfileTile
                image="/site/desk-1.webp"
                label="Pet Profiles"
                detail={pets.length > 0 ? pets.map((p) => p.name).join(", ") : "+ Add a pet"}
                onClick={() => choosePet("profiles")}
              />
              <ProfileTile
                image="/site/desk-0.webp"
                label="Documents & Records"
                onClick={() => choosePet("documents")}
              />
            </div>

            {/* Home address: shown to everyone, but it is the only route a
                standalone owner has to discover their building is on Pet10x.
                The unit is edited here too: one person, one unit, however many
                pets. Driven by useMyBuildingLink, NOT user.building, which is
                empty for the people with a pending request who are being asked
                for their unit. */}
            <AddressCard onNavigate={onNavigate} />
          </div>

          <div className="flex min-w-0 flex-col gap-8">
            {/* In memory: pets removed as "Passed away", and only those.
                Read-only on purpose: no row opens anything, because there is
                nothing left to manage, and a pet removed as rehomed or added by
                mistake never appears here or anywhere else. */}
            {memorial.length > 0 && (
              <section>
                <h2 className="mb-3 text-title text-foreground">In memory</h2>
                <div className="flex flex-wrap gap-5">
                  {memorial.map((pet) => (
                    <div key={pet.id} className="w-24">
                      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                        <Image src={pet.image} alt={pet.name} fill sizes="96px" className="object-cover grayscale" unoptimized={!canOptimize(pet.image)} />
                      </div>
                      <p className="mt-1.5 truncate text-body font-semibold text-foreground">{pet.name}</p>
                      {pet.years && <p className="text-caption text-muted-foreground">{pet.years}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {MENU_SECTIONS.filter((section) => section.title !== "Building" || linkedToBuilding).map((section) => (
              <MenuSection key={section.title} title={section.title}>
                {section.items.map((item) => (
                  <MenuRow
                    key={item.label}
                    icon={item.icon}
                    label={item.label}
                    detail={
                      item.unbuilt ? (
                        "Not available yet"
                      ) : item.label === "Violations & Fines" && openCases > 0 ? (
                        <Badge variant="warning">{`${openCases} open`}</Badge>
                      ) : (
                        item.detail
                      )
                    }
                    disabled={item.unbuilt}
                    chevron={!item.unbuilt}
                    onClick={() => handleItem(item.label)}
                  />
                ))}
              </MenuSection>
            ))}

            <MenuSection title="Privacy & data">
              <MenuRow
                icon={Download}
                label="Export my data"
                detail={busy === "export" ? "Preparing…" : undefined}
                disabled={busy !== null}
                onClick={handleExport}
              />
              {/* MenuRow's look, in the destructive colour: this one cannot be
                  undone, and should not read like the row above it. */}
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={busy !== null}
                className="flex min-h-14 w-full items-center gap-4 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              >
                <Trash2 className="h-5 w-5 flex-shrink-0 text-destructive" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-body text-destructive">Delete account</span>
                <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </MenuSection>

            <HelpLegalSection />

            <div>
              <Button variant="secondary" onClick={signOut} className="w-full sm:w-auto sm:px-10">
                Sign Out
              </Button>
            </div>

            {/* Its own section rather than a row in Support, because everything
                in Support is about Pet10x and this one leaves the app. Last, after
                the account settings rather than in the middle of them. */}
            <section>
              <h2 className="mb-3 text-title text-foreground">Give back</h2>
              <DonateSpcaCard />
            </section>

            <p className="text-caption text-muted-foreground">Pet10x v1.0.0 &middot; Park10x Services Inc.</p>
          </div>
        </div>

        {notificationsOpen && <NotificationSettingsSheet onClose={() => setNotificationsOpen(false)} />}

        {picking && (
          <PetPickerSheet
            title={picking === "documents" ? "Whose documents?" : "Which pet?"}
            pets={pets}
            onClose={() => setPicking(null)}
            onPick={(petId) => {
              setPicking(null)
              openPet(petId, picking)
            }}
          />
        )}

        {editing && (
          <DialogLayer
            open
            onOpenChange={(next) => {
              if (!next && !savingProfile) setEditing(false)
            }}
            overlayClassName="flex items-center justify-center bg-black/40 px-6"
            className="w-full max-w-sm rounded-lg bg-card p-5"
          >
              <DialogTitle className="text-title font-semibold leading-normal text-foreground">Edit profile</DialogTitle>

              <div className="mt-4 flex justify-center">
                <button
                  onClick={() => avatarInput.current?.click()}
                  className="group relative h-20 w-20 overflow-hidden rounded-full bg-muted"
                  aria-label="Change photo"
                >
                  {editAvatarPreview ?? user?.avatar ? (
                    <Image
                      src={(editAvatarPreview ?? user?.avatar) as string}
                      alt={user?.name ?? ""}
                      fill
                      sizes="80px"
                      className="object-cover"
                      // The preview is a blob: or data: URL until the upload lands.
                      unoptimized={!canOptimize(editAvatarPreview ?? user?.avatar)}
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-heading font-semibold text-muted-foreground">
                      {(user?.name ?? "?").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="absolute inset-0 flex items-center justify-center bg-transparent transition-colors group-hover:bg-black/40">
                    <Camera className="h-5 w-5 text-white opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                </button>
                <input
                  ref={avatarInput}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarPick}
                  className="hidden"
                />
              </div>

              <div className="mt-4">
                <label htmlFor="edit-name" className="mb-1.5 block text-meta font-semibold text-foreground">
                  Name
                </label>
                <input
                  id="edit-name"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-md border border-input bg-card px-3.5 py-2.5 text-body focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                />
              </div>

              <div className="mt-5 flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setEditing(false)}
                  disabled={savingProfile}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button onClick={handleSaveProfile} disabled={savingProfile} className="flex-1">
                  {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />} Save
                </Button>
              </div>
          </DialogLayer>
        )}

        {confirmDelete && (
          <DialogLayer
            open
            onOpenChange={(next) => {
              if (!next && busy === null) setConfirmDelete(false)
            }}
            described
            role="alertdialog"
            overlayClassName="flex items-center justify-center bg-black/40 px-6"
            className="w-full max-w-sm rounded-lg bg-card p-5"
          >
              <DialogTitle className="text-title font-semibold leading-normal text-foreground">Delete your account?</DialogTitle>
              <DialogDescription className="mt-1.5 text-body text-muted-foreground">
                This permanently deletes your profile, pets, documents and care history. This can&apos;t be undone.
              </DialogDescription>
              <div className="mt-5 flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setConfirmDelete(false)}
                  disabled={busy !== null}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button variant="danger" onClick={handleDelete} disabled={busy !== null} className="flex-1">
                  {busy === "delete" && <Loader2 className="h-4 w-4 animate-spin" />} Delete
                </Button>
              </div>
          </DialogLayer>
        )}
      </main>
    </div>
  )
}

function ProfileTile({
  image,
  label,
  detail,
  onClick,
}: {
  image: string
  label: string
  detail?: string
  onClick: () => void
}) {
  return (
    <button onClick={onClick} className="flex min-w-0 flex-col items-start rounded-lg card-interactive p-4 text-left">
      <Image src={image} alt="" width={64} height={64} className="-ml-1 mb-2 h-14 w-14 object-contain" />
      <span className="text-body font-semibold leading-snug text-foreground">{label}</span>
      {detail && <span className="block w-full truncate text-meta text-muted-foreground">{detail}</span>}
    </button>
  )
}
