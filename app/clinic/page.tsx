"use client"

import { useCallback, useEffect, useState } from "react"
import {
  CalendarDays,
  Users,
  Bell,
  ShoppingBag,
  Receipt,
  Siren,
  UsersRound,
  LayoutDashboard,
  Building2,
  ChevronDown,
  BellRing,
} from "lucide-react"
import { AuthProvider, useAuth } from "@/lib/auth-context"
import { useActiveClinic, capabilities } from "@/lib/data/clinic/context"
import { useBusinessType, FALLBACK_TYPE, type ModuleKey } from "@/lib/data/business-types"
import { Button } from "@/components/ui/button"
import { PortalShell } from "@/components/portal-shell"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { Toaster } from "@/components/ui/sonner"
import { ClinicTodayScreen } from "@/components/screens/clinic/today-screen"
import { ClinicCalendarScreen } from "@/components/screens/clinic/calendar-screen"
import { ClinicCustomersScreen } from "@/components/screens/clinic/customers-screen"
import { ClinicRemindersScreen } from "@/components/screens/clinic/reminders-screen"
import { ClinicShopScreen, type ShopView } from "@/components/screens/clinic/shop-screen"
import { ClinicBillingScreen } from "@/components/screens/clinic/billing-screen"
import { ClinicEmergencyScreen } from "@/components/screens/clinic/emergency-screen"
import { ClinicTeamScreen } from "@/components/screens/clinic/team-screen"
import { ClinicSignIn, RegisterPractice } from "@/components/screens/clinic/clinic-onboarding"
import { VerificationBanner } from "@/components/screens/clinic/verification-banner"
import { FindPatient } from "@/components/screens/clinic/find-patient"
import { useConsoleCounts } from "@/lib/data/clinic/schedule"
import { badgeCount } from "@/lib/data/clinic/today-board"
import { BOARD_REFRESH_MS } from "@/lib/data/clinic/refresh"
import { HelpLegalLinks } from "@/components/legal/help-legal-section"
import { NotificationSettingsSheet } from "@/components/notification-settings-sheet"
import { ConsoleInbox } from "@/components/notifications/console-inbox"
import { CLINIC_TABS, readTargetParam, resolveConsoleTarget } from "@/lib/navigation"
import { historyStateWithout } from "@/lib/history-state"

export type ClinicTab =
  | "today" | "calendar" | "customers" | "reminders"
  | "shop" | "billing" | "emergency" | "team"

/**
 * Which tab each console module turns on.
 *
 * A vet, a groomer and a boarding kennel run different days, so the console is
 * assembled from the type's module list rather than being one fixed shape. A
 * module with no entry here simply contributes no tab, which is what lets a new
 * module be seeded in the database before its screen ships.
 */
const MODULE_TABS: Array<{
  id: ClinicTab
  label: string
  icon: typeof CalendarDays
  /** null = always shown. */
  module: ModuleKey | null
  /** A second module that also turns this tab on, under a different name. */
  altModule?: ModuleKey
  altLabel?: string
}> = [
  { id: "today", label: "Today", icon: LayoutDashboard, module: null },
  { id: "calendar", label: "Calendar", icon: CalendarDays, module: "schedule", altModule: "bookings", altLabel: "Bookings" },
  { id: "customers", label: "Clients", icon: Users, module: "clients" },
  { id: "reminders", label: "Reminders", icon: Bell, module: "reminders" },
  { id: "shop", label: "Shop", icon: ShoppingBag, module: "shop" },
  { id: "billing", label: "Billing", icon: Receipt, module: "invoices" },
  { id: "emergency", label: "Emergency", icon: Siren, module: "emergency" },
  { id: "team", label: "Team", icon: UsersRound, module: "team" },
]

function Console() {
  const { user, isAuthenticated, isLoading: authLoading, signOut } = useAuth()
  const { clinic, clinics, setActive, isLoading, error, refetch } = useActiveClinic()
  const businessType = useBusinessType(clinic?.kind ?? null)
  // The navigation's numbers: Today shows who is waiting, Emergency who is
  // on their way. Re-read with the board; unknown or zero shows no badge.
  const counts = useConsoleCounts(clinic?.businessId ?? null, clinic?.timezone ?? "America/Vancouver", {
    refreshMs: BOARD_REFRESH_MS,
  })
  const [tab, setTab] = useState<ClinicTab>("today")
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  // Cross-screen hand-offs: a bill to open in Billing, and the Shop section to
  // land on (Today's set-up checklist opens Services and prices).
  const [openInvoiceId, setOpenInvoiceId] = useState<string | null>(null)
  const [shopView, setShopView] = useState<ShopView>("storefront")
  const openInvoice = useCallback((id: string) => {
    setOpenInvoiceId(id)
    setTab("billing")
  }, [])
  const clearOpenInvoice = useCallback(() => setOpenInvoiceId(null), [])
  // Choosing a tab from the navigation starts it at its first section.
  const pickTab = (t: ClinicTab) => {
    setShopView("storefront")
    setTab(t)
  }

  /* `?target=clinic:billing` — the link a notification's email or push opens
     (`targetHref` in lib/navigation.ts). Read only once signed in: it used to
     be read and stripped on mount, so a signed-out reader who reloaded the
     sign-in form, or left for Create account or a reset email, came back to
     Today with the link gone. Until then it stays in the address bar, which
     is where the sign-in form's links pick it up. Removed once read; a tab
     this practice does not show falls back to Today below. */
  useEffect(() => {
    if (authLoading || !isAuthenticated) return
    const target = readTargetParam(window.location.search)
    if (!target) return
    const url = new URL(window.location.href)
    url.searchParams.delete("target")
    window.history.replaceState(historyStateWithout(window.history.state), "", url.pathname + url.search + url.hash)
    const route = resolveConsoleTarget(target)
    if (route?.console === "clinic" && route.tab) openTab(route.tab)
  }, [authLoading, isAuthenticated])

  function openTab(t: string) {
    const match = CLINIC_TABS.find((x) => x === t)
    if (match) setTab(match)
  }

  if (authLoading || (isAuthenticated && isLoading)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Spinner />
      </div>
    )
  }

  if (!isAuthenticated) return <ClinicSignIn />
  if (!clinic) return <RegisterPractice onCreated={refetch} error={error} />

  const caps = capabilities(clinic.role, clinic.tier, clinic.isOwner)
  const type = businessType.data ?? FALLBACK_TYPE
  const has = (m: ModuleKey) => type.modules.includes(m)

  const visible = MODULE_TABS.filter((t) => {
    if (t.module !== null) {
      const on = has(t.module) || (t.altModule ? has(t.altModule) : false)
      if (!on) return false
    }
    if (t.id === "team" && !caps.manageTeam) return false
    if (t.id === "billing" && !caps.takePayment) return false
    return true
  }).map((t) => ({
    ...t,
    badge:
      t.id === "today"
        ? badgeCount(counts.data.waiting)
        : t.id === "emergency"
          ? badgeCount(counts.data.inbound)
          : undefined,
    // A dog walker books jobs, not consultations, so the tab says so.
    // The Clients tab says "Clients" for every business type, whatever the
    // type's client_label in the database says.
    label:
      t.altModule && !has(t.module as ModuleKey) && has(t.altModule) && t.altLabel
        ? t.altLabel
        : t.label,
  }))

  // If the active tab is not in this type's console, fall back to Today.
  const activeTab = visible.some((t) => t.id === tab) ? tab : "today"

  return (
    <>
      <PortalShell
        area={type.label}
        items={visible.map(({ id, label, icon, badge }) => ({ id, label, icon, badge }))}
        phoneTabs={["today", "calendar", "customers", "emergency"]}
        active={activeTab}
        onSelect={(id) => pickTab(id as ClinicTab)}
        user={{ name: clinic.name, detail: user?.email }}
        onSignOut={() => void signOut()}
        navFooter={
          <div className="pb-3">
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-body text-foreground hover:bg-muted"
            >
              <BellRing className="size-5" strokeWidth={1.6} aria-hidden="true" /> Email &amp; push
            </button>
            <HelpLegalLinks className="mt-1 px-3" />
          </div>
        }
        more={(close) => (
          <>
            <button
              type="button"
              onClick={() => {
                close()
                setNotificationsOpen(true)
              }}
              className="flex min-h-11 w-full items-center gap-4 text-body text-foreground"
            >
              <BellRing className="size-5" aria-hidden="true" /> Email &amp; push
            </button>
            <HelpLegalLinks className="mt-2" />
          </>
        )}
        title={visible.find((t) => t.id === activeTab)?.label ?? "Console"}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3">
            {clinic.name}
            <Badge variant={clinic.tier === "verified" ? "success" : "warning"}>
              {clinic.tier === "verified" ? "Verified clinic" : "Not verified yet"}
            </Badge>
          </span>
        }
        actions={
          <>
            {has("clients") && <FindPatient clinic={clinic} onOpenInvoice={openInvoice} />}
            {/* The inbox, on every screen size; its gear opens Email & push. */}
            <ConsoleInbox
              console="clinic"
              onOpenTab={openTab}
              onOpenSettings={() => setNotificationsOpen(true)}
            />
            {clinics.length > 1 && (
              <div className="relative">
                <Button variant="secondary" size="sm" onClick={() => setSwitcherOpen((v) => !v)}>
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {clinic.name}
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                {switcherOpen && (
                  <div className="absolute right-0 z-40 mt-1 w-60 rounded-lg border border-border bg-card p-1 shadow-float">
                    {clinics.map((c) => (
                      <button
                        key={c.businessId}
                        type="button"
                        onClick={() => {
                          setActive(c.businessId)
                          setSwitcherOpen(false)
                        }}
                        className="block w-full rounded-lg px-3 py-2 text-left text-meta hover:bg-muted"
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        }
      >
          {/* Verification sits in one place on every screen size: the top of Today. */}
          {activeTab === "today" && (
            <div data-verification-banner className="mb-6 empty:hidden">
              <VerificationBanner clinic={clinic} canRequest={caps.manageTeam} />
            </div>
          )}
          {activeTab === "today" && (
            <ClinicTodayScreen
              clinic={clinic}
              onGo={setTab}
              onOpenServices={() => {
                setShopView("services")
                setTab("shop")
              }}
              onOpenInvoice={openInvoice}
            />
          )}
          {activeTab === "calendar" && <ClinicCalendarScreen clinic={clinic} onOpenInvoice={openInvoice} />}
          {activeTab === "customers" && <ClinicCustomersScreen clinic={clinic} onOpenInvoice={openInvoice} />}
          {activeTab === "reminders" && <ClinicRemindersScreen clinic={clinic} />}
          {activeTab === "shop" && <ClinicShopScreen key={shopView} clinic={clinic} initialView={shopView} />}
          {activeTab === "billing" && (
            <ClinicBillingScreen clinic={clinic} openInvoiceId={openInvoiceId} onOpened={clearOpenInvoice} />
          )}
          {activeTab === "emergency" && <ClinicEmergencyScreen clinic={clinic} />}
          {activeTab === "team" && <ClinicTeamScreen clinic={clinic} />}
        {notificationsOpen && <NotificationSettingsSheet onClose={() => setNotificationsOpen(false)} />}
      </PortalShell>
      <Toaster position="top-center" />
    </>
  )
}

export default function ClinicPage() {
  return (
    <AuthProvider>
      <Console />
    </AuthProvider>
  )
}
