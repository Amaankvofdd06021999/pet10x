"use client"

import { useEffect } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { mountSite } from "@/lib/site-behaviour"

/**
 * Brings the server-rendered marketing markup to life: menus, search, the
 * sample workspace, checklists and the contact form. Runs again on every
 * navigation, because each page brings new markup. Renders nothing.
 */
export function SiteBehaviour() {
  const pathname = usePathname()
  const query = useSearchParams().toString()

  useEffect(() => {
    const controller = new AbortController()
    mountSite(controller.signal)
    return () => controller.abort()
  }, [pathname, query])

  return null
}
