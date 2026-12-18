import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "The pet parent app | Pet10x",
  description: "Explore pet records, daily life in your building and the local pet community.",
}

export default function PetParentsPage() {
  return (
    <SiteShell>
      <section className="role-hero wrap">
        <div>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="paw" />
              For pet parents
            </p>
            <h1>
              A little less admin.
              <br />
              <em>A longer walk.</em>
            </h1>
            <p>
              Find a vet record, register with your building and see what’s happening downstairs, all from your pet’s
              profile.
            </p>
          </div>
          <div className="actions">
            <Link className="button primary" href="/login?mode=signup">
              Create a free account
            </Link>
            <a className="textlink" href="#profiles">
              Explore a profile
            </a>
          </div>
        </div>
        <figure>
          <SiteImage eager className="scene" src="/site/scene-0.webp" alt="A puppy in a moving box at home" />
          <figcaption>
            <SiteImage className="desk-art" src="/site/desk-1.webp" alt="" />
            <span>
              <small>Pet profile · Example</small>Pip is registered
            </span>
          </figcaption>
        </figure>
      </section>
      <div id="profiles">
        <section className="deck sample-deck">
          <div className="wrap space">
            <div className="headline">
              <p className="eyebrow">
                <SiteIcon name="paw" />
                Pet profiles
              </p>
              <h2>
                Three pets. <em>Three different records.</em>
              </h2>
              <p>
                Switch between sample profiles to see which clinic each pet visited and how their building registration
                is going.
              </p>
            </div>
            <div className="switcher pill-switch" data-switch="">
              <div className="choices">
                <button data-change="pet-0" aria-pressed="true" aria-controls="pet-0">
                  <span>Pip</span>
                </button>
                <button data-change="pet-1" aria-pressed="false" aria-controls="pet-1">
                  <span>Cleo</span>
                </button>
                <button data-change="pet-2" aria-pressed="false" aria-controls="pet-2">
                  <span>Milo</span>
                </button>
              </div>
              <div className="switch-output" aria-live="polite">
                <div className="switch-view" id="pet-0">
                  <div className="sample-card">
                    <div className="sample-line">
                      Pet profile<small>Sample</small>
                    </div>
                    <div className="identity">
                      <SiteImage src="/site/pet-parent.webp" alt="" />
                      <div>
                        <h3>Pip</h3>
                        <p>Pembroke Welsh Corgi</p>
                      </div>
                    </div>
                    <ul className="record-rows">
                      <li>
                        <SiteIcon name="building" />
                        <span>Maple House</span>
                        <small>Unit 5A</small>
                      </li>
                      <li>
                        <SiteIcon name="cross" />
                        <span>Clinic</span>
                        <small>Cedar Grove</small>
                      </li>
                      <li>
                        <SiteIcon name="file" />
                        <span>Vaccination</span>
                        <small>12 May</small>
                      </li>
                      <li>
                        <SiteIcon name="shield" />
                        <span>Registration</span>
                        <small>Registered</small>
                      </li>
                    </ul>
                    <div className="record-foot">No documents to review</div>
                  </div>
                </div>
                <div className="switch-view" id="pet-1" hidden>
                  <div className="sample-card">
                    <div className="sample-line">
                      Pet profile<small>Sample</small>
                    </div>
                    <div className="identity">
                      <SiteImage src="/site/cat-care.webp" alt="" />
                      <div>
                        <h3>Cleo</h3>
                        <p>Persian cat</p>
                      </div>
                    </div>
                    <ul className="record-rows">
                      <li>
                        <SiteIcon name="building" />
                        <span>Maple House</span>
                        <small>Unit 7A</small>
                      </li>
                      <li>
                        <SiteIcon name="cross" />
                        <span>Clinic</span>
                        <small>Willow Clinic</small>
                      </li>
                      <li>
                        <SiteIcon name="file" />
                        <span>Vaccination</span>
                        <small>9 May</small>
                      </li>
                      <li>
                        <SiteIcon name="shield" />
                        <span>Registration</span>
                        <small>In review</small>
                      </li>
                    </ul>
                    <div className="record-foot">Vaccination record submitted on 12 May</div>
                  </div>
                </div>
                <div className="switch-view" id="pet-2" hidden>
                  <div className="sample-card">
                    <div className="sample-line">
                      Pet profile<small>Sample</small>
                    </div>
                    <div className="identity">
                      <SiteImage src="/site/milo.webp" alt="" />
                      <div>
                        <h3>Milo</h3>
                        <p>Terrier</p>
                      </div>
                    </div>
                    <ul className="record-rows">
                      <li>
                        <SiteIcon name="building" />
                        <span>Maple House</span>
                        <small>Unit 4B</small>
                      </li>
                      <li>
                        <SiteIcon name="cross" />
                        <span>Clinic</span>
                        <small>Cedar Grove</small>
                      </li>
                      <li>
                        <SiteIcon name="file" />
                        <span>Vaccination</span>
                        <small>12 May</small>
                      </li>
                      <li>
                        <SiteIcon name="shield" />
                        <span>Registration</span>
                        <small>Registered</small>
                      </li>
                    </ul>
                    <div className="record-foot">No documents to review</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <section className="wrap feature-story space ">
        <figure>
          <div className="media-slot" data-slot="lift-intro">
            <SiteImage src="/site/pet-parent.webp" alt="" />
          </div>
        </figure>
        <div>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="grid" />
              At home
            </p>
            <h2>
              From the first box <em>to the first walk.</em>
            </h2>
            <p>Here’s how to get settled in a building that uses Pet10x.</p>
          </div>
          <div className="editorial-list">
            <div>
              <span>01</span>
              <div>
                <h3>Connect to your building</h3>
                <p>Request a code from management and use it to join the right property.</p>
              </div>
            </div>
            <div>
              <span>02</span>
              <div>
                <h3>Check what you need</h3>
                <p>Read the pet rules and prepare the documents your building asks for.</p>
              </div>
            </div>
            <div>
              <span>03</span>
              <div>
                <h3>Meet your neighbours</h3>
                <p>Check the board for local pet notices, missing items and group walks.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Link className="companion wrap" href="/guides/moving-in">
        <SiteImage src="/site/courtyard.webp" alt="" />
        <div>
          <small>Field guide · Pet parents</small>
          <h2>Moving in with a pet</h2>
          <p>A smooth first week starts with a building code.</p>
        </div>
        <span className="textlink">Open checklist</span>
      </Link>
      <section className="wrap questions space">
        <div>
          <p className="eyebrow">
            <SiteIcon name="mail" />
            Common questions
          </p>
          <h2>For pet parents.</h2>
          <Link className="textlink" href="/help">
            Visit the help centre
          </Link>
          <SiteImage src="/site/play-bow-dog.svg" alt="" />
        </div>
        <div className="faq">
          <details>
            <summary>
              How do I create a pet parent account?
              <SiteIcon name="down" />
            </summary>
            <p>
              Open the <Link href="/login?mode=signup">signup page</Link> and follow the account setup in the Pet10x
              app.
            </p>
          </details>
          <details>
            <summary>
              Where can I find my building rules?
              <SiteIcon name="down" />
            </summary>
            <p>Sign in to your resident account and open the information for your connected building.</p>
          </details>
          <details>
            <summary>
              What can the AI assistant do?
              <SiteIcon name="down" />
            </summary>
            <p>
              It answers general questions about a pet using the records added to its profile. Speak with your vet about
              diagnosis or treatment.
            </p>
          </details>
          <details>
            <summary>
              Where can I find a local groomer?
              <SiteIcon name="down" />
            </summary>
            <p>Check the service directory for businesses in your area and review their listing for contact details.</p>
          </details>
        </div>
      </section>
      <section className="endcap wrap">
        <SiteImage className="desk-art" src="/site/desk-1.webp" alt="" />
        <div>
          <h2>Give your pet a home on Pet10x.</h2>
          <p>Start with a free Pet Basic account.</p>
        </div>
        <Link className="button primary" href="/login?mode=signup">
          Start for free
        </Link>
      </section>
    </SiteShell>
  )
}
