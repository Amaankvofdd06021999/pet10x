"use client"

import type { ReactNode } from "react"
import { BrandRow } from "@/components/brand-row"

interface IOSNavBarProps {
  title: ReactNode
  /**
   * Kept so callers read the same; every bar is the same 64px now. Sub-headers
   * pin themselves under it with `sticky top-16`, so its height must not
   * change.
   */
  largeTitle?: boolean
  leftAction?: ReactNode
  rightAction?: ReactNode
  /** A small line under the title: the active building on a manager screen. */
  subtitle?: ReactNode
  /** Let a landing title run to two lines instead of cutting off. Only for a
   *  screen with no sticky sub-header under the bar. */
  wrapTitle?: boolean
}

/**
 * The bar at the top of every screen, in one of two shapes:
 *
 *   - a tab's landing page (no `leftAction`): a large headline on the left,
 *     actions on the right, and on a phone the Pet10x logo above it in a row
 *     that scrolls away (the bar itself stays 64px for the sticky sub-headers);
 *   - a pushed page (with a back button): a small centred title on a phone,
 *     and the same large headline beside the back button from `md` up.
 *
 * It sits on the page ground with no line under it, so the page reads as one
 * sheet rather than a toolbar over content.
 */
export function IOSNavBar({ title, leftAction, rightAction, subtitle, wrapTitle }: IOSNavBarProps) {
  if (!leftAction) {
    return (
      <>
        <BrandRow />
        <header className="sticky top-0 z-40 bg-background pt-safe">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4">
            <div className="min-w-0">
              <h1 className={`text-display text-foreground ${wrapTitle ? "line-clamp-2 text-balance" : "truncate"}`}>{title}</h1>
              {subtitle && <p className="truncate text-meta text-muted-foreground">{subtitle}</p>}
            </div>
            {rightAction && <div className="flex flex-shrink-0 items-center gap-1">{rightAction}</div>}
          </div>
        </header>
      </>
    )
  }
  return (
    <header className="sticky top-0 z-40 bg-background pt-safe">
      {/* On a phone the title is centred on the BAR, not flexed between the
          slots, so a wide trailing action cannot drag it off-axis. It ignores
          taps so it can span the bar over the buttons, and `px-20` makes a
          long title truncate before it reaches them. */}
      <div className="relative flex min-h-16 items-center justify-between gap-2 px-4 md:justify-start">
        <div className="z-10 flex flex-shrink-0 items-center">{leftAction}</div>
        <div className="pointer-events-none absolute inset-x-0 px-20 text-center md:static md:min-w-0 md:flex-1 md:px-0 md:text-left">
          <h1 className="truncate font-sans text-body font-semibold tracking-normal text-foreground md:font-headline md:text-display md:tracking-tight">
            {title}
          </h1>
          {subtitle && <p className="truncate text-caption text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="z-10 flex flex-shrink-0 items-center gap-1">{rightAction}</div>
      </div>
    </header>
  )
}
