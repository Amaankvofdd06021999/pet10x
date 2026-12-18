import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Before your next vet visit | Pet10x",
  description: "Bring the right records and make time for the questions that matter.",
}

export default function GuidesVetVisitPage() {
  return (
    <SiteShell>
      <article className="wrap reading">
        <div>
          <Link href="/guides">← All field guides</Link>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="leaf" />
              Pet parents
            </p>
            <h1>Before your next vet visit</h1>
            <p>Bring the right records and make time for the questions that matter.</p>
          </div>
          <SiteImage eager className="reading-photo" src="/site/kitchen.webp" alt="" />
        </div>
        <div className="checklist" data-guide="vet-visit">
          <div className="listhead">
            <span role="status">0 of 4 complete</span>
            <button>Reset</button>
          </div>
          <progress max={4} value={0} aria-label="Checklist progress" />
          <label>
            <input type="checkbox" />
            <span>
              <b>Locate the last visit summary</b>Have your clinic’s name, last visit date and any follow-up notes
              handy. Check the details against the original record.
            </span>
          </label>
          <label>
            <input type="checkbox" />
            <span>
              <b>Gather the paperwork</b>Check with your clinic about what to bring. Keep requested vaccination records,
              referral letters and other documents together.
            </span>
          </label>
          <label>
            <input type="checkbox" />
            <span>
              <b>Write down what you’ve noticed</b>Note what changed and when. List your questions in priority order and
              bring your pet’s food and medication information.
            </span>
          </label>
          <label>
            <input type="checkbox" />
            <span>
              <b>Save the new information</b>Ask for a visit summary before leaving. Save a copy with your pet’s records
              so you have it for the next appointment.
            </span>
          </label>
          <p>Checks are saved on this device.</p>
          <div className="actions">
            <Link className="button primary" href="/ai">
              Explore Pet10x AI
            </Link>
            <button className="plain print-guide">Print checklist</button>
          </div>
        </div>
      </article>
      <div className="wrap next-read">
        <span>Up next</span>
        <Link className="textlink" href="/guides/moving-in">
          Moving in with a pet
        </Link>
      </div>
    </SiteShell>
  )
}
