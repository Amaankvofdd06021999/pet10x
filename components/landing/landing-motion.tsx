"use client"

import { useEffect } from "react"

/**
 * Scroll reveals for the landing page. Anything marked `data-reveal` rises in
 * the first time it comes into view; `style={{ "--d": "120ms" }}` staggers a
 * group. Until this runs (or when the visitor prefers less motion) nothing is
 * hidden, because the hiding rule only applies under `data-motion="on"`.
 * Renders nothing.
 */
export function LandingMotion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const root = document.documentElement
    const items = [...document.querySelectorAll<HTMLElement>("[data-reveal]")]
    // Anything already on screen stays put rather than blinking out and back.
    const fold = window.innerHeight
    items.forEach((el) => {
      if (el.getBoundingClientRect().top < fold * 0.92) el.dataset.shown = "true"
    })
    root.dataset.motion = "on"

    const watcher = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          ;(entry.target as HTMLElement).dataset.shown = "true"
          watcher.unobserve(entry.target)
        }),
      { rootMargin: "0px 0px -10% 0px" },
    )
    items.filter((el) => !el.dataset.shown).forEach((el) => watcher.observe(el))
    return () => {
      watcher.disconnect()
      delete root.dataset.motion
    }
  }, [])

  return null
}
