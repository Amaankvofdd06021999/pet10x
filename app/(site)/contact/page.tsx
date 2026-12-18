import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Contact and building demos | Pet10x",
  description: "Request a walkthrough, ask about pricing or contact support.",
}

export default function ContactPage() {
  return (
    <SiteShell>
      <section className="wrap contactgrid">
        <div>
          <p className="eyebrow">
            <SiteIcon name="mail" />
            Contact Pet10x
          </p>
          <h1>
            Let’s talk about <em>your building.</em>
          </h1>
          <p className="lead">Tell us how you manage pets today. We’ll use your priorities to shape the walkthrough.</p>
          <div className="contact-scene">
            <SiteImage
              eager
              className="scene"
              src="/site/scene-1.webp"
              alt="A resident walking a dog outside her building"
            />
          </div>
          <div className="contactnote">
            <SiteIcon name="mail" />
            <div>
              <small>Prefer email?</small>
              <a href="mailto:support@pet10x.com">support@pet10x.com</a>
            </div>
          </div>
        </div>
        <form id="contact-form">
          <h2>Contact the team</h2>
          <label>
            What can we help with?
            <select name="topic">
              <option value="demo">Building demo</option>
              <option value="pricing">Building pricing</option>
              <option value="support">Account or product support</option>
            </select>
          </label>
          <label>
            Your name
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
          <label id="building-label">
            Building or company
            <input name="building" autoComplete="organization" required maxLength={180} />
          </label>
          <fieldset id="focus">
            <legend>What would you like to explore?</legend>
            <label>
              <input type="checkbox" name="focus" value="Pet registration" />
              Pet registration
            </label>
            <label>
              <input type="checkbox" name="focus" value="Record reviews" />
              Record reviews
            </label>
            <label>
              <input type="checkbox" name="focus" value="Resident updates" />
              Resident updates
            </label>
            <label>
              <input type="checkbox" name="focus" value="Building setup" />
              Building setup
            </label>
          </fieldset>
          <label>
            Your message
            <textarea
              name="message"
              rows={4}
              maxLength={1800}
              placeholder="What would you like to see or ask?"
              required
            />
          </label>
          <p className="caption">This opens a draft in your email app. Review it and send it to the Pet10x team.</p>
          <button className="button primary" type="submit">
            Open email draft
          </button>
          <button id="copy-enquiry" type="button" className="plain">
            Copy enquiry
          </button>
          <p id="contact-status" role="status" />
          <noscript>Email support@pet10x.com with your request.</noscript>
        </form>
      </section>
      <div className="wrap quicklinks">
        <Link className="textlink" href="/help">
          Look up a question
        </Link>
        <Link className="textlink" href="/platform">
          Try the workspace
        </Link>
        <Link className="textlink" href="/get-started">
          Find your portal
        </Link>
      </div>
    </SiteShell>
  )
}
