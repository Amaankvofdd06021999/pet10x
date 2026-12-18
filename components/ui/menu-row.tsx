import type { ReactNode } from 'react'
import Link from 'next/link'
import { ChevronRight, type LucideIcon } from 'lucide-react'

/** A plain settings list: heading on the page, rows between hairlines. */
export function MenuSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h2 className="mb-1 text-title text-foreground">{title}</h2>}
      <div className="divide-y divide-border">{children}</div>
    </section>
  )
}

/**
 * One row of it. `href` makes it a link (an external one for mailto: and
 * http), otherwise it is a button. No chevron on a row that goes nowhere.
 */
export function MenuRow({
  icon: Icon,
  label,
  detail,
  href,
  onClick,
  disabled,
  chevron = true,
}: {
  icon: LucideIcon
  label: string
  detail?: ReactNode
  href?: string
  onClick?: () => void
  disabled?: boolean
  chevron?: boolean
}) {
  const className =
    'flex min-h-14 w-full items-center gap-4 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60'
  const body = (
    <>
      <Icon className="h-5 w-5 flex-shrink-0 text-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-body text-foreground">{label}</span>
      {detail && <span className="min-w-0 truncate text-meta text-muted-foreground">{detail}</span>}
      {chevron && <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" aria-hidden="true" />}
    </>
  )
  if (href?.startsWith('/')) {
    return (
      <Link href={href} className={className}>
        {body}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} className={className}>
        {body}
      </a>
    )
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={className}>
      {body}
    </button>
  )
}
