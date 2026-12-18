"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"

type IconName = Parameters<typeof SiteIcon>[0]["name"]

type Screen = {
  tab: string
  blurb: string
  photo: string
  title: string
  sub: string
  rows: [icon: IconName, label: string, value: string][]
}

const SCREENS: Screen[] = [
  {
    tab: "Pet records",
    blurb:
      "Find Pip’s last vaccination date and the clinic that saw her, even when you’re already in the waiting room.",
    photo: "/site/pet-parent.webp",
    title: "Pip",
    sub: "Pembroke Welsh Corgi",
    rows: [
      ["file", "Vaccination", "12 May"],
      ["cross", "Last visit", "Cedar Grove"],
      ["building", "Registration", "Unit 5A"],
    ],
  },
  {
    tab: "Building access",
    blurb:
      "Join using your building code. Check your registration and see where to take the dog out before your first walk.",
    photo: "/site/home-care.webp",
    title: "Cedar Court",
    sub: "Unit 5A · Resident",
    rows: [
      ["paw", "Pip", "Registered"],
      ["leaf", "Pet relief area", "East garden"],
      ["mail", "Building contact", "Concierge"],
    ],
  },
  {
    tab: "Neighbourhood",
    blurb: "See what’s happening nearby, from a lost leash in the lobby to a Saturday walk with neighbours.",
    photo: "/site/courtyard.webp",
    title: "The noticeboard",
    sub: "Cedar Court",
    rows: [
      ["calendar", "Courtyard walk", "Sat · 9 am"],
      ["heart", "Blue leash found", "Lobby"],
      ["store", "Dog grooming", "Local services"],
    ],
  },
]

/** How long each screen stays up while the carousel turns on its own. */
const DWELL = 6500

/**
 * "Pet care in your pocket": three app screens on a cream stage. The chosen
 * tab's phone turns to the centre; while the stage is on screen and nobody has
 * picked a tab, it turns by itself, with a bar filling under the active tab.
 */
export function PocketShowcase() {
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(false)
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = stage.current
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const watcher = new IntersectionObserver(([entry]) => setAuto(entry.isIntersecting), { threshold: 0.35 })
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [])

  useEffect(() => {
    if (!auto) return
    const timer = setTimeout(() => setActive((i) => (i + 1) % SCREENS.length), DWELL)
    return () => clearTimeout(timer)
  }, [auto, active])

  const pick = (index: number) => {
    setActive(index)
    setAuto(false)
  }

  /** 0 = centre, 1 = left, 2 = right. */
  const slot = (i: number) => (i - active + SCREENS.length) % SCREENS.length

  return (
    <div className="pk">
      <div className="pk-tabs" role="group" aria-label="What the app does">
        {SCREENS.map((s, i) => (
          <button
            key={s.tab}
            type="button"
            aria-pressed={i === active}
            aria-controls="pk-blurb"
            onClick={() => pick(i)}
            style={{ "--dwell": `${DWELL}ms` } as CSSProperties}
            data-running={auto && i === active ? "true" : undefined}
          >
            {s.tab}
          </button>
        ))}
      </div>
      <p className="pk-blurb" id="pk-blurb" aria-live="polite">
        {SCREENS[active].blurb}
      </p>
      <div className="pk-stage" ref={stage}>
        {SCREENS.map((s, i) => (
          <div
            key={s.title}
            className="pk-phone"
            data-slot={slot(i)}
            aria-hidden={i !== active}
            onClick={i === active ? undefined : () => pick(i)}
          >
            <div className="pk-top">
              9:41 <i />
              <SiteIcon name="paw" />
            </div>
            <div className="pk-photo">
              <SiteImage src={s.photo} alt="" />
            </div>
            <h3>{s.title}</h3>
            <small>{s.sub}</small>
            <ul>
              {s.rows.map(([icon, label, value]) => (
                <li key={label}>
                  <SiteIcon name={icon} />
                  <span>{label}</span>
                  <small data-status={value === "Registered" ? "ok" : undefined}>{value}</small>
                </li>
              ))}
            </ul>
            <div className="pk-nav" aria-hidden>
              <SiteIcon name="paw" />
              <SiteIcon name="grid" />
              <SiteIcon name="people" />
              <SiteIcon name="spark" />
            </div>
          </div>
        ))}
        <small className="example-label">App preview</small>
      </div>
    </div>
  )
}
