"use client"

import type { ReactNode } from "react"
import { LogOut, type LucideIcon } from "lucide-react"
import { BrandLogo } from "@/components/brand-logo"
import { InitialAvatar } from "@/components/initial-avatar"
import { cn } from "@/lib/utils"

export interface SideNavItem {
  id: string
  label: string
  icon: LucideIcon
  badge?: number
}

/**
 * The desktop sidebar every part of Pet10x shares: the app, the strata portal,
 * the business console, the clinic and admin. Logo and whose view this is on
 * top, plain links, then the signed-in person at the foot.
 */
export function SideNav({
  area,
  items,
  active,
  onSelect,
  user,
  onSignOut,
  footer,
  className,
}: {
  /** Whose view this is: "Pet parent", "Manager", "Clinic". */
  area: string
  items: SideNavItem[]
  active: string
  onSelect: (id: string) => void
  user: { name?: string | null; detail?: string | null; avatar?: string | null }
  onSignOut: () => void
  /** Extra rows above the person: the view switcher, help links. */
  footer?: ReactNode
  className?: string
}) {
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh w-62 flex-shrink-0 flex-col border-r border-border bg-background md:flex",
        className,
      )}
    >
      <div className="flex items-end justify-between gap-2 px-6 pb-4 pt-6">
        <BrandLogo className="h-10" />
        <span className="truncate pb-1 text-caption font-medium text-muted-foreground">{area}</span>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3.5 py-2" aria-label="Primary">
        {items.map(({ id, label, icon: Icon, badge }) => {
          const on = active === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-left text-body text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                on ? "bg-muted font-semibold" : "hover:bg-muted",
              )}
            >
              <Icon className="size-5 flex-shrink-0" strokeWidth={on ? 2.1 : 1.6} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              {badge ? (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-caption font-semibold tabular-nums text-primary-foreground">
                  {badge}
                </span>
              ) : null}
            </button>
          )
        })}
      </nav>

      <div className="mx-3.5 border-t border-border py-3">
        {footer}
        <div className="flex items-center gap-2.5 px-1.5">
          <InitialAvatar name={user.name} src={user.avatar} size={36} tone="brand" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-meta font-semibold text-foreground">{user.name}</p>
            {user.detail && <p className="truncate text-caption text-muted-foreground">{user.detail}</p>}
          </div>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex size-9 flex-shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LogOut className="size-4.5" strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  )
}
