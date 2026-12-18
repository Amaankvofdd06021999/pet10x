import Link from "next/link"
import { FileText, HelpCircle, Mail, ShieldCheck } from "lucide-react"
import { MenuRow, MenuSection } from "@/components/ui/menu-row"
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site"

const ROWS = [
  { href: "/help", label: "Help & FAQ", icon: HelpCircle },
  { href: "/terms", label: "Terms of Service", icon: FileText },
  { href: "/privacy", label: "Privacy Policy", icon: ShieldCheck },
] as const

/**
 * The Help & legal rows on the resident Profile and the manager Settings
 * screen. Plain links to the public pages, plus the support address — every
 * row goes somewhere real.
 */
export function HelpLegalSection({ title = "Help & legal" }: { title?: string }) {
  return (
    <MenuSection title={title}>
      {ROWS.map((row) => (
        <MenuRow key={row.href} {...row} />
      ))}
      <MenuRow icon={Mail} href={SUPPORT_MAILTO} label="Contact support" detail={SUPPORT_EMAIL} />
    </MenuSection>
  )
}

/** One line of the same links, for consoles with no settings screen (clinic, business). */
export function HelpLegalLinks({ className = "" }: { className?: string }) {
  const link = "hover:text-foreground"
  return (
    <p className={`flex flex-wrap gap-x-3 gap-y-1 text-caption text-muted-foreground ${className}`}>
      <Link href="/help" className={link}>
        Help
      </Link>
      <Link href="/terms" className={link}>
        Terms
      </Link>
      <Link href="/privacy" className={link}>
        Privacy
      </Link>
      <a href={SUPPORT_MAILTO} className={link}>
        Contact
      </a>
    </p>
  )
}
