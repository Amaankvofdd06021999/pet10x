import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "The five-minute shift handover | Pet10x",
  description: "Keep the next manager up to date on registrations and renewals.",
}

export default function GuidesHandoverPage() {
  return (
    <SiteShell>
      <article className="wrap reading">
        <div>
          <Link href="/guides">← All field guides</Link>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="leaf" />
              Building teams
            </p>
            <h1>The five-minute shift handover</h1>
            <p>Keep the next manager up to date on registrations and renewals.</p>
          </div>
          <SiteImage eager className="reading-photo" src="/site/maple-house.webp" alt="" />
        </div>
        <div className="checklist" data-guide="handover">
          <div className="listhead">
            <span role="status">0 of 4 complete</span>
            <button>Reset</button>
          </div>
          <progress max={4} value={0} aria-label="Checklist progress" />
          <label>
            <input type="checkbox" />
            <span>
              <b>Start with the pet register</b>Check recent changes and look for duplicate entries before creating
              another record. Use the pet name and unit to confirm a match.
            </span>
          </label>
          <label>
            <input type="checkbox" />
            <span>
              <b>Work through pending reviews</b>Compare uploads with your property’s requirements. If something is
              missing, say exactly which document or page the resident should replace.
            </span>
          </label>
          <label>
            <input type="checkbox" />
            <span>
              <b>Check upcoming renewals</b>Review upcoming deadlines. Confirm when someone last contacted the resident
              so your team avoids a duplicate reminder.
            </span>
          </label>
          <label>
            <input type="checkbox" />
            <span>
              <b>Leave a clear next action</b>Record who will follow up and when. Keep resident information in the
              authorised workspace and out of informal group messages.
            </span>
          </label>
          <p>Checks are saved on this device.</p>
          <div className="actions">
            <Link className="button primary" href="/platform#register">
              Try the register
            </Link>
            <button className="plain print-guide">Print checklist</button>
          </div>
        </div>
      </article>
      <div className="wrap next-read">
        <span>Up next</span>
        <Link className="textlink" href="/guides/vet-visit">
          Before your next vet visit
        </Link>
      </div>
    </SiteShell>
  )
}
