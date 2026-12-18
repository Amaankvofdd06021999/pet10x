import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Field guides | Pet10x",
  description: "Interactive checklists for pet parents and building managers.",
}

export default function GuidesPage() {
  return (
    <SiteShell>
      <section className="splash wrap">
        <SiteImage className="desk-art" src="/site/desk-5.webp" alt="" />
        <div className="headline">
          <p className="eyebrow">
            <SiteIcon name="paw" />
            Field guides
          </p>
          <h1>
            Handy lists for <em>busy people.</em>
          </h1>
          <p>Check things off, pick up where you left off or print a copy for the fridge.</p>
        </div>
      </section>
      <div className="wrap library-grid">
        <div className="guide-links">
          <Link href="/guides/moving-in">
            <SiteImage src="/site/courtyard.webp" alt="" />
            <span>
              <small>Pet parents · 4 steps</small>
              <h3>Moving in with a pet</h3>
              <p>A smooth first week starts with a building code.</p>
            </span>
            <i>↗</i>
          </Link>
          <Link href="/guides/handover">
            <SiteImage src="/site/maple-house.webp" alt="" />
            <span>
              <small>Building teams · 4 steps</small>
              <h3>The five-minute shift handover</h3>
              <p>Keep the next manager up to date on registrations and renewals.</p>
            </span>
            <i>↗</i>
          </Link>
          <Link href="/guides/vet-visit">
            <SiteImage src="/site/kitchen.webp" alt="" />
            <span>
              <small>Pet parents · 4 steps</small>
              <h3>Before your next vet visit</h3>
              <p>Bring the right records and make time for the questions that matter.</p>
            </span>
            <i>↗</i>
          </Link>
        </div>
      </div>
      <section className="endcap wrap">
        <SiteImage className="desk-art" src="/site/desk-4.webp" alt="" />
        <div>
          <h2>Need a hand with Pet10x?</h2>
          <p>Search topics about accounts, profiles and building access.</p>
        </div>
        <Link className="button primary" href="/help">
          Visit the help centre
        </Link>
      </section>
    </SiteShell>
  )
}
