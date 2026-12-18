"use client"

import { useState, type ReactNode } from "react"
import { LogOut, Menu, X } from "lucide-react"
import { SideNav, type SideNavItem } from "@/components/side-nav"
import { InitialAvatar } from "@/components/initial-avatar"
import { BrandRow } from "@/components/brand-row"
import { Button } from "@/components/ui/button"
import { DialogLayer, DialogTitle } from "@/components/ui/dialog"
import { MenuRow, MenuSection } from "@/components/ui/menu-row"
import { cn } from "@/lib/utils"

/**
 * The frame the strata portal, business console, clinic and admin share: the
 * app's sidebar from md up, its bottom menu on a phone, and one page heading
 * on the ground with the page's own controls beside it.
 */
export function PortalShell({
  area,
  items,
  phoneTabs,
  active,
  onSelect,
  user,
  onSignOut,
  navFooter,
  more,
  title,
  subtitle,
  actions,
  children,
}: {
  area: string
  items: SideNavItem[]
  /** The four a phone keeps on its bar; the rest go under "More". */
  phoneTabs: string[]
  active: string
  onSelect: (id: string) => void
  user: { name?: string | null; detail?: string | null; avatar?: string | null }
  onSignOut: () => void
  /** Rows above the person in the sidebar. */
  navFooter?: ReactNode
  /** The same things for a phone, in the More sheet; `close` puts it away. */
  more?: (close: () => void) => ReactNode
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const onBar = items.filter((t) => phoneTabs.includes(t.id))
  const rest = items.filter((t) => !phoneTabs.includes(t.id))
  const inRest = rest.some((t) => t.id === active)

  return (
    <div className="bg-background md:flex md:min-h-dvh">
      <SideNav
        area={area}
        items={items}
        active={active}
        onSelect={onSelect}
        user={user}
        onSignOut={onSignOut}
        footer={navFooter}
      />

      <div className="min-w-0 flex-1">
        <BrandRow />
        <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 pb-5 pt-3 md:px-8 md:pt-8">
          <div className="min-w-0 flex-[1_1_11rem]">
            <h1 className="text-display text-foreground">{title}</h1>
            {subtitle && <p className="text-body text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
        <main className="mx-auto w-full max-w-6xl overflow-x-clip px-4 pb-28 md:px-8 md:pb-16">{children}</main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card pb-safe md:hidden"
        aria-label="Main navigation"
      >
        <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
          {onBar.map((t) => (
            <BarButton key={t.id} {...t} on={active === t.id} onClick={() => onSelect(t.id)} />
          ))}
          <BarButton id="more" label="More" icon={Menu} on={inRest} onClick={() => setMoreOpen(true)} />
        </div>
      </nav>

      <DialogLayer
        open={moreOpen}
        onOpenChange={setMoreOpen}
        overlayClassName="flex items-end justify-center bg-black/50 md:hidden"
        className="max-h-[85dvh] w-full overflow-y-auto rounded-t-lg bg-card px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4"
      >
        <div className="mb-2 flex items-center justify-between">
          <DialogTitle className="text-title text-foreground">More</DialogTitle>
          <Button variant="quiet" size="icon-sm" onClick={() => setMoreOpen(false)} aria-label="Close">
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
        <MenuSection>
          {rest.map((t) => (
            <MenuRow
              key={t.id}
              icon={t.icon}
              label={t.label}
              detail={t.badge ? String(t.badge) : undefined}
              onClick={() => {
                setMoreOpen(false)
                onSelect(t.id)
              }}
            />
          ))}
        </MenuSection>
        {more && <div className="border-t border-border py-4">{more(() => setMoreOpen(false))}</div>}
        <div className="flex items-center gap-3 border-t border-border pt-4">
          <InitialAvatar name={user.name} src={user.avatar} size={40} tone="brand" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-semibold text-foreground">{user.name}</p>
            {user.detail && <p className="truncate text-meta text-muted-foreground">{user.detail}</p>}
          </div>
          <Button variant="secondary" onClick={onSignOut}>
            <LogOut aria-hidden="true" /> Sign out
          </Button>
        </div>
      </DialogLayer>
    </div>
  )
}

function BarButton({
  label,
  icon: Icon,
  badge,
  on,
  onClick,
}: SideNavItem & { on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={on ? "page" : undefined}
      className={cn(
        "relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-1 rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        on ? "text-primary" : "text-muted-foreground",
      )}
    >
      <span className="relative">
        <Icon className="size-6" strokeWidth={on ? 2.1 : 1.6} aria-hidden="true" />
        {badge ? (
          <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-caption font-semibold text-primary-foreground">
            {badge}
          </span>
        ) : null}
      </span>
      <span className={`text-caption leading-none ${on ? "font-semibold" : "font-medium"}`}>{label}</span>
    </button>
  )
}
