import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Local pet businesses | Pet10x",
  description: "Explore the service directory and preview a grooming business listing.",
}

export default function BusinessesPage() {
  return (
    <SiteShell>
      <section className="role-hero wrap">
        <div>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="store" />
              For pet businesses
            </p>
            <h1>
              The next regular <em>lives nearby.</em>
            </h1>
            <p>
              Help neighbours discover your grooming, walking or pet care business. Give them the details they need
              before they get in touch.
            </p>
          </div>
          <div className="actions">
            <Link className="button primary" href="/businessaccess">
              Open business portal
            </Link>
            <a className="textlink" href="#listing">
              Preview a listing
            </a>
          </div>
        </div>
        <figure>
          <SiteImage eager className="scene" src="/site/scene-2.webp" alt="A poodle at the groomer" />
          <figcaption>
            <SiteImage className="desk-art" src="/site/desk-2.webp" alt="" />
            <span>
              <small>Service example</small>Bath & brush · 45 min
            </span>
          </figcaption>
        </figure>
      </section>
      <div id="listing">
        <section className="deck sample-deck">
          <div className="wrap space">
            <div className="headline">
              <p className="eyebrow">
                <SiteIcon name="store" />
                Directory preview
              </p>
              <h2>
                What does a <em>new customer</em> see?
              </h2>
              <p>
                Explore a fictional groomer’s listing. Choose a service to compare what’s included and how long it
                takes.
              </p>
            </div>
            <div className="switcher pill-switch business-view" data-switch="">
              <div className="choices">
                <button data-change="pro-0" aria-pressed="true" aria-controls="pro-0">
                  <span>Full groom</span>
                </button>
                <button data-change="pro-1" aria-pressed="false" aria-controls="pro-1">
                  <span>Bath & brush</span>
                </button>
                <button data-change="pro-2" aria-pressed="false" aria-controls="pro-2">
                  <span>Nail trim</span>
                </button>
              </div>
              <div className="switch-output" aria-live="polite">
                <div className="switch-view" id="pro-0">
                  <div className="sample-card">
                    <div className="sample-line">
                      Local service listing<small>Sample</small>
                    </div>
                    <div className="identity">
                      <SiteImage src="/site/fresh-dog.webp" alt="" />
                      <div>
                        <h3>Willow Grooming</h3>
                        <p>Maple Street · Local pet care</p>
                      </div>
                    </div>
                    <ul className="record-rows">
                      <li>
                        <SiteIcon name="store" />
                        <span>Service</span>
                        <small>Full groom</small>
                      </li>
                      <li>
                        <SiteIcon name="clock" />
                        <span>Duration</span>
                        <small>90 min</small>
                      </li>
                      <li>
                        <SiteIcon name="calendar" />
                        <span>Next opening</span>
                        <small>Tuesday</small>
                      </li>
                    </ul>
                    <div className="record-foot">Bath, brush, trim and nail care.</div>
                  </div>
                </div>
                <div className="switch-view" id="pro-1" hidden>
                  <div className="sample-card">
                    <div className="sample-line">
                      Local service listing<small>Sample</small>
                    </div>
                    <div className="identity">
                      <SiteImage src="/site/fresh-dog.webp" alt="" />
                      <div>
                        <h3>Willow Grooming</h3>
                        <p>Maple Street · Local pet care</p>
                      </div>
                    </div>
                    <ul className="record-rows">
                      <li>
                        <SiteIcon name="store" />
                        <span>Service</span>
                        <small>Bath & brush</small>
                      </li>
                      <li>
                        <SiteIcon name="clock" />
                        <span>Duration</span>
                        <small>45 min</small>
                      </li>
                      <li>
                        <SiteIcon name="calendar" />
                        <span>Next opening</span>
                        <small>Wednesday</small>
                      </li>
                    </ul>
                    <div className="record-foot">A wash and brush between full grooms.</div>
                  </div>
                </div>
                <div className="switch-view" id="pro-2" hidden>
                  <div className="sample-card">
                    <div className="sample-line">
                      Local service listing<small>Sample</small>
                    </div>
                    <div className="identity">
                      <SiteImage src="/site/fresh-dog.webp" alt="" />
                      <div>
                        <h3>Willow Grooming</h3>
                        <p>Maple Street · Local pet care</p>
                      </div>
                    </div>
                    <ul className="record-rows">
                      <li>
                        <SiteIcon name="store" />
                        <span>Service</span>
                        <small>Nail trim</small>
                      </li>
                      <li>
                        <SiteIcon name="clock" />
                        <span>Duration</span>
                        <small>15 min</small>
                      </li>
                      <li>
                        <SiteIcon name="calendar" />
                        <span>Next opening</span>
                        <small>Friday</small>
                      </li>
                    </ul>
                    <div className="record-foot">A short appointment for nail care.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <section className="wrap feature-story space flip">
        <figure>
          <SiteImage src="/site/fresh-dog.webp" alt="" />
        </figure>
        <div>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="grid" />
              Business profile
            </p>
            <h2>
              Make a great <em>first introduction.</em>
            </h2>
            <p>A good listing answers the questions pet parents usually ask first.</p>
          </div>
          <div className="editorial-list">
            <div>
              <span>01</span>
              <div>
                <h3>Tell people who you care for</h3>
                <p>Introduce your team, service area and the types of pets you work with.</p>
              </div>
            </div>
            <div>
              <span>02</span>
              <div>
                <h3>Explain each service</h3>
                <p>Describe what a visit includes and what an owner should prepare.</p>
              </div>
            </div>
            <div>
              <span>03</span>
              <div>
                <h3>Make the next step clear</h3>
                <p>Keep contact details current and manage bookings from your business workspace.</p>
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
          <h2>Setting up a listing.</h2>
          <Link className="textlink" href="/help">
            Visit the help centre
          </Link>
          <SiteImage src="/site/play-bow-dog.svg" alt="" />
        </div>
        <div className="faq">
          <details>
            <summary>
              Who can use the business portal?
              <SiteIcon name="down" />
            </summary>
            <p>The business workspace is for local pet services such as walking, grooming and pet care.</p>
          </details>
          <details>
            <summary>
              How do residents find my business?
              <SiteIcon name="down" />
            </summary>
            <p>Residents can browse local services through the Pet10x directory.</p>
          </details>
          <details>
            <summary>
              Is there a separate clinic workspace?
              <SiteIcon name="down" />
            </summary>
            <p>
              Yes. Veterinary teams can <Link href="/clinics">explore the clinic workspace</Link>.
            </p>
          </details>
        </div>
      </section>
      <section className="endcap wrap">
        <SiteImage className="desk-art" src="/site/desk-3.webp" alt="" />
        <div>
          <h2>Ready to introduce your business?</h2>
          <p>Open your business workspace to get started.</p>
        </div>
        <Link className="button primary" href="/businessaccess">
          Business portal
        </Link>
      </section>
    </SiteShell>
  )
}
