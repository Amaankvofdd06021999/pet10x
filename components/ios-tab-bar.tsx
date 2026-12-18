"use client"

import { useAuth } from "@/lib/auth-context"
import { useUnreadNotificationCount } from "@/lib/data"
import {
  Home,
  Users,
  Store,
  User,
  LayoutDashboard,
  Gavel,
  UserCheck,
  Settings,
  Sparkles,
} from "lucide-react"

interface TabBarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

/**
 * "Ask" is a SCREEN, not a tab: `handleTabChange` routes "ai-chat" through
 * navigate so the previous tab stays the back destination. The shell passes it
 * as `activeTab` while it is open, so it still shows as selected.
 */
const ownerTabs = [
  { id: "home", label: "Home", icon: Home },
  { id: "community", label: "Community", icon: Users },
  { id: "ai-chat", label: "Ask", icon: Sparkles },
  { id: "services", label: "Services", icon: Store },
  { id: "profile", label: "Profile", icon: User },
]

const managerTabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "residents", label: "Residents", icon: Users },
  { id: "violations", label: "Violations", icon: Gavel },
  { id: "approvals", label: "Approvals", icon: UserCheck },
  { id: "settings", label: "Settings", icon: Settings },
]

export function IOSTabBar({ activeTab, onTabChange }: TabBarProps) {
  // Tabs follow the persona being worn, not the role column — a manager
  // viewing as a resident needs resident tabs, or the switch does nothing
  // visible and the app looks broken.
  const { viewAs } = useAuth()
  const isManager = viewAs === "building-manager"
  const unreadCount = useUnreadNotificationCount()
  const badges: Record<string, number> = { alerts: unreadCount }
  const tabs = isManager ? managerTabs : ownerTabs

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card pb-safe md:hidden"
      role="tablist"
      aria-label="Main navigation"
    >
      {/* Explicit h-16 rather than a height that falls out of padding.
          Anything docking above this bar has to know how tall it is — the chat
          composer clears it with a matching 4rem — and a derived height is a
          number nobody can look up. */}
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          const Icon = tab.icon

          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              aria-label={tab.label}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex min-h-12 w-16 flex-col items-center justify-center gap-1 rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <span className="relative">
                <Icon
                  className="size-6"
                  strokeWidth={isActive ? 2 : 1.6}
                  fill={isActive ? "currentColor" : "none"}
                  aria-hidden="true"
                />
                {badges[tab.id] > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-caption font-semibold text-primary-foreground">
                    {badges[tab.id]}
                  </span>
                )}
              </span>
              <span className={`text-caption leading-none ${isActive ? "font-semibold" : "font-medium"}`}>{tab.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
