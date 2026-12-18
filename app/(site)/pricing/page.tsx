import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Plans and pricing | Pet10x",
  description: "Compare Pet Basic, upcoming Pet Plus and building plans.",
}

export default function PricingPage() {
  return (
    <SiteShell>
      <section className="splash wrap">
        <SiteImage className="desk-art" src="/site/desk-1.webp" alt="" />
        <div className="headline">
          <p className="eyebrow">
            <SiteIcon name="paw" />
            Plans and pricing
          </p>
          <h1>
            Start at home or <em>bring the whole building.</em>
          </h1>
          <p>Choose a resident account or talk to the team about a management plan.</p>
        </div>
      </section>
      <div className="wrap pricing-options">
        <article>
          <SiteImage src="/site/role0.webp" alt="" />
          <small>For pet parents</small>
          <h2>Pet Basic</h2>
          <p>Start with your building and local community.</p>
          <div className="amount">Free</div>
          <Link className="button primary" href="/login?mode=signup">
            Create a free account
          </Link>
          <ul>
            <li>
              <SiteIcon name="check" />
              Building rules and contacts
            </li>
            <li>
              <SiteIcon name="check" />
              Community updates
            </li>
            <li>
              <SiteIcon name="check" />
              Lost-and-found notices
            </li>
            <li>
              <SiteIcon name="check" />
              Local service directory
            </li>
          </ul>
        </article>
        <article>
          <SiteImage src="/site/role2.webp" alt="" />
          <small>Coming soon</small>
          <h2>Pet Plus</h2>
          <p>Planned for households that want more tools.</p>
          <div className="amount">
            $4.99 <small>/ month</small>
          </div>
          <Link className="button outline" href="/login?mode=signup">
            Start with Basic
          </Link>
          <ul>
            <li>
              <SiteIcon name="check" />
              Multiple pet profiles
            </li>
            <li>
              <SiteIcon name="check" />
              Vaccination and licence reminders
            </li>
            <li>
              <SiteIcon name="check" />
              Posting and messaging
            </li>
            <li>
              <SiteIcon name="check" />
              Ad-free experience
            </li>
          </ul>
        </article>
        <article>
          <SiteImage src="/site/role1.webp" alt="" />
          <small>For management teams</small>
          <h2>Building</h2>
          <p>For property teams managing resident pets.</p>
          <div className="amount">Custom</div>
          <Link className="button outline" href="/contact?topic=pricing">
            Request a quote
          </Link>
          <ul>
            <li>
              <SiteIcon name="check" />
              Building pet register
            </li>
            <li>
              <SiteIcon name="check" />
              Reviews and decision history
            </li>
            <li>
              <SiteIcon name="check" />
              Resident communication
            </li>
            <li>
              <SiteIcon name="check" />
              Accommodation workflows
            </li>
          </ul>
        </article>
      </div>
      <section className="deck ">
        <div className="wrap space">
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="people" />
              Plan finder
            </p>
            <h2>
              Which option <em>fits your role?</em>
            </h2>
          </div>
          <div className="switcher finder" data-switch="">
            <div className="choices">
              <button data-change="plan-0" aria-pressed="true" aria-controls="plan-0">
                <span>I’m joining my building</span>
              </button>
              <button data-change="plan-1" aria-pressed="false" aria-controls="plan-1">
                <span>I manage a property</span>
              </button>
              <button data-change="plan-2" aria-pressed="false" aria-controls="plan-2">
                <span>I run a local business</span>
              </button>
              <button data-change="plan-3" aria-pressed="false" aria-controls="plan-3">
                <span>I work at a clinic</span>
              </button>
            </div>
            <div className="switch-output" aria-live="polite">
              <div className="switch-view" id="plan-0">
                <section>
                  <h3>Pet Basic</h3>
                  <p>
                    Ask your property team for the building code. You can start free and read building rules and
                    updates.
                  </p>
                  <Link className="textlink" href="/login?mode=signup">
                    Start free
                  </Link>
                </section>
              </div>
              <div className="switch-view" id="plan-1" hidden>
                <section>
                  <h3>Building</h3>
                  <p>Share your property name and approximate number of units so the team can discuss a quote.</p>
                  <Link className="textlink" href="/contact?topic=pricing">
                    Discuss pricing
                  </Link>
                </section>
              </div>
              <div className="switch-view" id="plan-2" hidden>
                <section>
                  <h3>Business workspace</h3>
                  <p>Use the business portal to access your listing. Contact the team about business pricing.</p>
                  <Link className="textlink" href="/businessaccess">
                    Open business portal
                  </Link>
                </section>
              </div>
              <div className="switch-view" id="plan-3" hidden>
                <section>
                  <h3>Clinic workspace</h3>
                  <p>
                    Use the dedicated practice portal for appointments and patient records. Contact the team for plan
                    details.
                  </p>
                  <Link className="textlink" href="/clinic">
                    Open clinic portal
                  </Link>
                </section>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap questions space">
        <div>
          <p className="eyebrow">
            <SiteIcon name="mail" />
            Common questions
          </p>
          <h2>About pricing.</h2>
          <Link className="textlink" href="/help">
            Visit the help centre
          </Link>
          <SiteImage src="/site/play-bow-dog.svg" alt="" />
        </div>
        <div className="faq">
          <details>
            <summary>
              Can I start free?
              <SiteIcon name="down" />
            </summary>
            <p>Yes. Choose Pet Basic when you create your account.</p>
          </details>
          <details>
            <summary>
              Can I buy Pet Plus?
              <SiteIcon name="down" />
            </summary>
            <p>Pet Plus is coming soon. The displayed price and features are planned. Start with Basic today.</p>
          </details>
          <details>
            <summary>
              What should I include in a building enquiry?
              <SiteIcon name="down" />
            </summary>
            <p>
              Include the name of the property, city, approximate unit count and which workflows your team wants to see.
            </p>
          </details>
        </div>
      </section>
    </SiteShell>
  )
}
