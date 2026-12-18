import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Moving in with a pet | Pet10x",
  description: "A smooth first week starts with a building code.",
}

export default function GuidesMovingInPage() {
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
            <h1>Moving in with a pet</h1>
            <p>A smooth first week starts with a building code.</p>
          </div>
          <SiteImage eager className="reading-photo" src="/site/courtyard.webp" alt="" />
        </div>
        <div className="checklist" data-guide="moving-in">
          <div className="listhead">
            <span role="status">0 of 4 complete</span>
            <button>Reset</button>
          </div>
          <progress max={4} value={0} aria-label="Checklist progress" />
          <label>
            <input type="checkbox" />
            <span>
              <b>Ask for the pet rules</b>Before moving day, check which documents your building needs. Ask about lift
              access, shared spaces and any pet registration deadlines.
            </span>
          </label>
          <label>
            <input type="checkbox" />
            <span>
              <b>Connect to the right building</b>Get your building code from the manager. Enter it in Pet10x, check the
              property name and submit your request for access.
            </span>
          </label>
          <label>
            <input type="checkbox" />
            <span>
              <b>Prepare your pet’s details</b>Gather a current photo and any requested registration, licence or
              vaccination records. Check that the name on each document matches your pet’s profile.
            </span>
          </label>
          <label>
            <input type="checkbox" />
            <span>
              <b>Check back after the review</b>Look for your registration status and any notes from the building team.
              If they ask for a change, update the requested document.
            </span>
          </label>
          <p>Checks are saved on this device.</p>
          <div className="actions">
            <Link className="button primary" href="/login?mode=signup">
              Create a free account
            </Link>
            <button className="plain print-guide">Print checklist</button>
          </div>
        </div>
      </article>
      <div className="wrap next-read">
        <span>Up next</span>
        <Link className="textlink" href="/guides/handover">
          The five-minute shift handover
        </Link>
      </div>
    </SiteShell>
  )
}
