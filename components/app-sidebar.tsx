"use client"

import { useAuth } from "@/lib/auth-context"
import { PERSONA_LABEL } from "@/lib/rbac"
import { PersonaSwitcher } from "@/components/persona-switcher"
import { useUnsavedShellGuard } from "@/components/use-unsaved-guard"
import { useUnreadNotificationCount } from "@/lib/data"
import { useWideScreen } from "@/lib/use-wide-screen"
import { ManagerQueueBadges } from "@/components/screens/manager/queue-badges"
import {
  Home,
  Users,
  Store,
  Bell,
  User,
  LayoutDashboard,
  Gavel,
  Megaphone,
  MessageSquare,
  UserCheck,
  Settings,
  Sparkles,
} from "lucide-react"
import { SideNav } from "@/components/side-nav"

interface SidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

/* The phone's order, with Alerts added before Profile: the same app should not
   rearrange itself when the window gets wider. */
const ownerTabs = [
  { id: "home", label: "Home", icon: Home },
  { id: "community", label: "Community", icon: Users },
  /* Desktop entry point to the assistant: on a phone it is the tab bar's
     middle slot, and here it sits in the same place. */
  { id: "ai-chat", label: "Ask Pet10x", icon: Sparkles },
  { id: "services", label: "Services", icon: Store },
  { id: "alerts", label: "Alerts", icon: Bell },
  { id: "profile", label: "Profile", icon: User },
]

const managerTabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "residents", label: "Residents", icon: Users },
  { id: "violations", label: "Violations", icon: Gavel },
  { id: "incidents", label: "Incidents", icon: Megaphone },
  /* Moderation: the feed, announcements and removals. Desktop only: the mobile
     bar has five slots and they are taken; on a phone it is a dashboard tile. */
  { id: "community", label: "Community", icon: MessageSquare },
  { id: "approvals", label: "Approvals", icon: UserCheck },
  { id: "settings", label: "Settings", icon: Settings },
]

/**
 * Desktop-only sidebar navigation (hidden < md). Mirrors the mobile tab bar so
 * the app is a real web layout on larger screens while mobile keeps the bottom bar.
 */
export function AppSidebar({ activeTab, onTabChange }: SidebarProps) {
  // Mirrors the mobile tab bar: nav follows the persona being worn, not the
  // role column, so switching view actually changes the menu.
  const { user, signOut, viewAs, canSwitch } = useAuth()
  // Signing out leaves every screen at once: a half-filled form asks first.
  const guard = useUnsavedShellGuard()
  const handleSignOut = () => {
    void guard.confirmLeave().then((ok) => {
      if (ok) void signOut()
    })
  }
  const isManager = viewAs === "building-manager"
  const wide = useWideScreen()
  const unreadCount = useUnreadNotificationCount()
  const tabs = isManager ? managerTabs : ownerTabs

  const nav = (badges: Record<string, number>) => (
    <SideNav
      area={isManager ? "Manager" : "Pet parent"}
      items={tabs.map((t) => ({ ...t, badge: badges[t.id] }))}
      active={activeTab}
      onSelect={onTabChange}
      user={{
        name: user?.name,
        detail: user?.building
          ? `${user.building}${user.unit && !isManager ? ` · Unit ${user.unit}` : ""}`
          : PERSONA_LABEL[viewAs],
        avatar: user?.avatar,
      }}
      onSignOut={handleSignOut}
      /* Desktop reach for the switcher. On mobile it lives on Profile /
         Settings, but a manager viewing as a resident must be able to get back
         without hunting through tabs that just changed under them. */
      footer={canSwitch ? <PersonaSwitcher className="mb-3 w-full" /> : null}
    />
  )

  // A manager's queue counts are read only while the sidebar is the menu on
  // screen; on a phone the tab bar reads them instead.
  if (isManager) return wide === true ? <ManagerQueueBadges>{nav}</ManagerQueueBadges> : nav({})
  return nav({ alerts: unreadCount })
}
