import type { ReactNode } from "react"

/** The marketing site's line icons, drawn on a 24px grid. */
const ICONS = {
  paw: (
    <>
      <path d="M6.2 17.5c0-2 2.3-2.9 3.2-4.7 1.3-2.6 4-2.6 5.3 0 1.1 1.9 3.1 2.7 3.1 4.7 0 2.6-2.3 3.3-4.1 2.5-1.2-.5-2.2-.5-3.5 0-2 .8-4 .1-4-2.5Z" />
      <ellipse cx="5" cy="10" rx="1.8" ry="2.4" />
      <ellipse cx="10" cy="6" rx="1.8" ry="2.4" />
      <ellipse cx="15.5" cy="6.5" rx="1.8" ry="2.4" />
      <ellipse cx="19.5" cy="11" rx="1.8" ry="2.4" />
    </>
  ),
  building: (
    <>
      <path d="M3 21h18M5 21V3h10v18m0-13h4v13M8 7h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1" />
    </>
  ),
  spark: (
    <>
      <path d="m11 3 2.2 6.8L20 12l-6.8 2.2L11 21l-2.2-6.8L2 12l6.8-2.2L11 3Zm9-2v5m-2.5-2.5h5" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.4" />
      <rect x="14" y="3" width="7" height="7" rx="1.4" />
      <rect x="3" y="14" width="7" height="7" rx="1.4" />
      <rect x="14" y="14" width="7" height="7" rx="1.4" />
    </>
  ),
  file: (
    <>
      <path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6l4 2" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M2 20c0-4 3-7 7-7s7 3 7 7M16 6a3 3 0 0 1 0 6m2 2q4 1 4 6" />
    </>
  ),
  heart: (
    <>
      <path d="M12 20 4 12C-2 5 7 0 12 7c5-7 14-2 8 5z" />
    </>
  ),
  check: (
    <>
      <path d="m4 12 5 5L20 6" />
    </>
  ),
  down: (
    <>
      <path d="m7 10 5 5 5-5" />
    </>
  ),
  menu: (
    <>
      <path d="M3 7h18M3 12h18M3 17h18" />
    </>
  ),
  leaf: (
    <>
      <path d="M3 20c1-8 9-12 16-14M4 15C1 5 12 4 21 3c-1 10-6 17-17 12Z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v5m10-5v5M3 11h18" />
    </>
  ),
  search: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="m15 15 6 6" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  cross: (
    <>
      <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z" />
    </>
  ),
  store: (
    <>
      <path d="M3 10 5 3h14l2 7M4 11v10h16V11M8 21v-7h6v7M2 10q2 5 5 0 2 5 5 0 2 5 5 0 2 5 5 0" />
    </>
  ),
  shield: (
    <>
      <path d="m12 2 8 4v6c0 4-4 8-8 10-4-2-8-6-8-10V6z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type SiteIconName = keyof typeof ICONS

export function SiteIcon({ name }: { name: SiteIconName }) {
  return (
    <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
      {ICONS[name]}
    </svg>
  )
}
