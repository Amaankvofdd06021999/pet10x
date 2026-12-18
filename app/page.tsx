import type { Metadata } from "next"
import type { CSSProperties } from "react"
import Link from "next/link"
import { AskDemo } from "@/components/landing/ask-demo"
import { LandingMotion } from "@/components/landing/landing-motion"
import { PocketShowcase } from "@/components/landing/pocket-showcase"
import { WelcomeWoof } from "@/components/landing/welcome-woof"
import { HeroVideo } from "@/components/site/hero-video"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Pet care for pet parents and buildings | Pet10x",
  description: "Keep pet records together, register with your building and ask Pet10x AI about your pet.",
}

export default function HomePage() {
  return (
    <SiteShell>
      <WelcomeWoof />
      <section className="lp-hero">
        <HeroVideo />
        <div className="lp-hero-copy wrap">
          <div className="lp-hero-lead">
            <a className="lp-hero-chip" href="#ask">
              <SiteIcon name="spark" />
              Meet Pet10x AI <span aria-hidden>→</span>
            </a>
            <h1>
              <span>Life with pets,</span> <em>made simpler.</em>
            </h1>
          </div>
          <div className="lp-hero-side">
            <p>From vet records to building registrations, Pet10x brings pet parents and property teams together.</p>
            <div className="lp-hero-actions">
              <Link className="button primary" href="/login?mode=signup">
                Start for free
              </Link>
              <Link className="button lp-cream" href="/contact?topic=demo">
                Get a building demo
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="lp-audience wrap" aria-labelledby="lp-audience-intro" data-reveal="">
        <p className="lp-audience-intro" id="lp-audience-intro">
          Made for <b>pet parents</b>, <b>building teams</b>, <b>pet businesses</b> and <b>vet clinics</b>.
        </p>
        <nav className="lp-audience-grid" aria-label="Explore by role">
          <Link className="lp-tile lp-tile-tall" href="/pet-parents">
            <SiteImage src="/site/role0.webp" alt="" />
            <span className="lp-tile-text">
              Pet parents<small>Keep records handy</small>
            </span>
            <ul className="lp-tile-points">
              <li>Pet records</li>
              <li>Building access</li>
              <li>Neighbourhood</li>
            </ul>
            <span className="lp-tile-go" aria-hidden>↗</span>
          </Link>
          <div className="lp-audience-col">
            <Link className="lp-tile" href="/buildings">
              <SiteImage src="/site/role1.webp" alt="" />
              <span className="lp-tile-text">
                Building teams<small>Manage registrations</small>
              </span>
              <span className="lp-tile-go" aria-hidden>↗</span>
            </Link>
            <Link className="lp-tile" href="/businesses">
              <SiteImage src="/site/role2.webp" alt="" />
              <span className="lp-tile-text">
                Pet businesses<small>Reach local families</small>
              </span>
              <span className="lp-tile-go" aria-hidden>↗</span>
            </Link>
          </div>
          <div className="lp-audience-col">
            <Link className="lp-tile" href="/clinics">
              <SiteImage src="/site/role3.webp" alt="" />
              <span className="lp-tile-text">
                Vet clinics<small>Connect with clients</small>
              </span>
              <span className="lp-tile-go" aria-hidden>↗</span>
            </Link>
            <a className="lp-tile lp-tile-ai" href="#ask">
              <span className="lp-tile-ai-label">
                <SiteIcon name="spark" />
                Meet Pet10x AI
              </span>
              <span className="lp-tile-ai-title">A quick answer, straight from the record.</span>
              <span className="lp-tile-ai-link">
                Ask about Milo <span aria-hidden>→</span>
              </span>
            </a>
          </div>
        </nav>
      </section>
      <section className="lp-ask" id="ask">
        <div className="wrap">
          <div className="lp-head" data-reveal="">
            <p className="eyebrow">
              <SiteIcon name="spark" />
              Pet10x AI
            </p>
            <h2>
              A quick answer, <em>straight from the record.</em>
            </h2>
            <p>Pick a question, then open the source to see the note behind the answer.</p>
          </div>
          <div className="lp-ask-stage" data-reveal="" style={{ "--d": "120ms" } as CSSProperties}>
            <AskDemo />
            <SiteImage className="lp-ask-dog" src="/site/ziggy.webp" alt="" />
          </div>
          <p className="lp-more" data-reveal="">
            <Link className="textlink" href="/ai">
              Explore Pet10x AI
            </Link>
          </p>
        </div>
      </section>
      <section className="lp-pocket" id="pet-parents">
        <div className="wrap">
          <div className="lp-head" data-reveal="">
            <p className="eyebrow">
              <SiteIcon name="paw" />
              For pet parents
            </p>
            <h2>
              Pet care in <em>your pocket.</em>
            </h2>
          </div>
          <div data-reveal="" style={{ "--d": "120ms" } as CSSProperties}>
            <PocketShowcase />
          </div>
          <p className="lp-more" data-reveal="">
            <Link className="textlink" href="/pet-parents">
              See the pet parent app
            </Link>
          </p>
        </div>
      </section>
      <section className="lp-care">
        <div className="wrap">
          <div className="lp-head" data-reveal="">
            <p className="eyebrow">
              <SiteIcon name="heart" />
              Local care
            </p>
            <h2>
              The people behind <em>every healthy pet.</em>
            </h2>
          </div>
          <div className="lp-chapters">
            <article className="lp-chapter lp-chapter-building lab" id="building-teams" style={{ "--i": 0 } as CSSProperties}>
              <div className="lp-chapter-copy">
                <p className="lp-chip">
                  <SiteIcon name="building" />
                  Building management
                </p>
                <h3>
                  A front desk that remembers <em>every pet.</em>
                </h3>
                <p>
                  Search the register, review Cleo’s paperwork or see whose renewal is coming up. Try a task with sample
                  data.
                </p>
                <div className="task-rail">
                  <button data-task="find" aria-pressed="false">
                    <SiteIcon name="search" />
                    Find unit 4B
                  </button>
                  <button data-task="documents" aria-pressed="false">
                    <SiteIcon name="file" />
                    Review a record
                  </button>
                  <button data-task="renew" aria-pressed="false">
                    <SiteIcon name="clock" />
                    Check renewals
                  </button>
                  <button data-task="community" aria-pressed="false">
                    <SiteIcon name="people" />
                    View events
                  </button>
                </div>
                <p className="hint" aria-live="polite">
                  Open a pet’s name to see their profile or choose a task above.
                </p>
                <div className="lp-chapter-actions">
                  <Link className="button primary" href="/buildings">
                    Explore building tools
                  </Link>
                  <Link className="button lp-white" href="/contact?topic=demo">
                    Get a building demo
                  </Link>
                </div>
              </div>
              <div className="lp-chapter-media lp-chapter-window">
            <div className="media-slot" data-slot="building-review">
              <div className="product-window" data-workspace="">
                <dialog className="record-dialog" aria-label="Sample pet details">
                  <form method="dialog">
                    <span>Maple House · Sample profile</span>
                    <button>Close</button>
                  </form>
                  <div className="record-body">
                    <div className="identity">
                      <SiteImage src="/site/milo.webp" alt="" />
                      <div>
                        <h3 />
                        <p />
                      </div>
                    </div>
                    <dl>
                      <dt>Unit</dt>
                      <dd />
                      <dt>Registration</dt>
                      <dd />
                      <dt>Record</dt>
                      <dd />
                    </dl>
                    <p className="record-foot" />
                    <button className="button primary go-review">Open document review</button>
                  </div>
                </dialog>
                <div className="windowbar">
                  <span className="dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>
                    <SiteIcon name="shield" /> Pet10x workspace
                  </span>
                  <span className="bar-end" />
                </div>
                <div className="windowgrid">
                  <aside>
                    <div className="workspace-name">
                      <span>
                        <SiteIcon name="building" />
                      </span>
                      <div>
                        Maple House<small>Sample building</small>
                      </div>
                    </div>
                    <p>WORKSPACE</p>
                    <div className="sidebuttons">
                      <button data-view="register" aria-controls="panel-register" aria-pressed="true">
                        <SiteIcon name="paw" />
                        <span>Pet register</span>
                      </button>
                      <button data-view="documents" aria-controls="panel-documents" aria-pressed="false">
                        <SiteIcon name="file" />
                        <span>Documents</span>
                      </button>
                      <button data-view="community" aria-controls="panel-community" aria-pressed="false">
                        <SiteIcon name="people" />
                        <span>Community</span>
                      </button>
                      <button data-view="assistant" aria-controls="panel-assistant" aria-pressed="false">
                        <SiteIcon name="spark" />
                        <span>AI assistant</span>
                      </button>
                    </div>
                  </aside>
                  <div className="windowcontent">
                    <section className="workpanel" id="panel-register" data-panel="register">
                      <div className="worktitle">
                        <div>
                          <small>Building workspace</small>
                          <h3>Pet register</h3>
                        </div>
                        <span className="sample">Sample data</span>
                      </div>
                      <div className="metrics">
                        <div className="metric">
                          <span className="metric-ico lilac">
                            <SiteIcon name="paw" />
                          </span>
                          <div>
                            <span>6</span>
                            <small>Pet profiles</small>
                          </div>
                        </div>
                        <div className="metric">
                          <span className="metric-ico cream">
                            <SiteIcon name="file" />
                          </span>
                          <div>
                            <span>2</span>
                            <small>Awaiting review</small>
                          </div>
                        </div>
                        <div className="metric">
                          <span className="metric-ico mint">
                            <SiteIcon name="clock" />
                          </span>
                          <div>
                            <span>1</span>
                            <small>Renewal due</small>
                          </div>
                        </div>
                      </div>
                      <div className="directory">
                        <div className="dirhead">
                          <label className="petsearch">
                            <SiteIcon name="search" />
                            <input type="search" aria-label="Search by pet or unit" placeholder="Pet or unit" />
                          </label>
                          <label>
                            Show{" "}
                            <select aria-label="Filter resident pets">
                              <option>All statuses</option>
                              <option>Registered</option>
                              <option>In review</option>
                              <option>Due soon</option>
                            </select>
                          </label>
                        </div>
                        <table>
                          <thead>
                            <tr>
                              <th>Pet name</th>
                              <th>Unit</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr data-status="Registered" data-key="Milo Terrier 4B">
                              <td>
                                <button
                                  className="petcell"
                                  aria-haspopup="dialog"
                                  aria-label="View Milo’s profile"
                                  data-pet="Milo"
                                >
                                  <SiteImage src="/site/milo.webp" alt="" />
                                  <span>
                                    Milo<small>Terrier</small>
                                  </span>
                                </button>
                              </td>
                              <td>4B</td>
                              <td>
                                <span className="pill registered">Registered</span>
                              </td>
                            </tr>
                            <tr data-status="In review" data-key="Cleo Persian cat 7A">
                              <td>
                                <button
                                  className="petcell"
                                  aria-haspopup="dialog"
                                  aria-label="View Cleo’s profile"
                                  data-pet="Cleo"
                                >
                                  <SiteImage src="/site/cat-care.webp" alt="" />
                                  <span>
                                    Cleo<small>Persian cat</small>
                                  </span>
                                </button>
                              </td>
                              <td>7A</td>
                              <td>
                                <span className="pill in-review">In review</span>
                              </td>
                            </tr>
                            <tr data-status="Due soon" data-key="Otis Mixed breed 2C">
                              <td>
                                <button
                                  className="petcell"
                                  aria-haspopup="dialog"
                                  aria-label="View Otis’s profile"
                                  data-pet="Otis"
                                >
                                  <SiteImage src="/site/fresh-dog.webp" alt="" />
                                  <span>
                                    Otis<small>Mixed breed</small>
                                  </span>
                                </button>
                              </td>
                              <td>2C</td>
                              <td>
                                <span className="pill due-soon">Due soon</span>
                              </td>
                            </tr>
                            <tr data-status="Registered" data-key="Pip Corgi 5A">
                              <td>
                                <button
                                  className="petcell"
                                  aria-haspopup="dialog"
                                  aria-label="View Pip’s profile"
                                  data-pet="Pip"
                                >
                                  <SiteImage src="/site/pet-parent.webp" alt="" />
                                  <span>
                                    Pip<small>Corgi</small>
                                  </span>
                                </button>
                              </td>
                              <td>5A</td>
                              <td>
                                <span className="pill registered">Registered</span>
                              </td>
                            </tr>
                            <tr data-status="In review" data-key="Luna Corgi 3C">
                              <td>
                                <button
                                  className="petcell"
                                  aria-haspopup="dialog"
                                  aria-label="View Luna’s profile"
                                  data-pet="Luna"
                                >
                                  <SiteImage src="/site/home-care.webp" alt="" />
                                  <span>
                                    Luna<small>Corgi</small>
                                  </span>
                                </button>
                              </td>
                              <td>3C</td>
                              <td>
                                <span className="pill in-review">In review</span>
                              </td>
                            </tr>
                            <tr data-status="Registered" data-key="Finn Terrier 6B">
                              <td>
                                <button
                                  className="petcell"
                                  aria-haspopup="dialog"
                                  aria-label="View Finn’s profile"
                                  data-pet="Finn"
                                >
                                  <SiteImage src="/site/kitchen.webp" alt="" />
                                  <span>
                                    Finn<small>Terrier</small>
                                  </span>
                                </button>
                              </td>
                              <td>6B</td>
                              <td>
                                <span className="pill registered">Registered</span>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        <p className="no-pets" role="status" hidden>
                          No pets found. Try a different name, unit or status.
                        </p>
                      </div>
                    </section>
                    <section className="workpanel" id="panel-documents" data-panel="documents" hidden>
                      <div className="worktitle">
                        <div>
                          <small>Building workspace</small>
                          <h3>Document review</h3>
                        </div>
                        <span className="sample">Sample data</span>
                      </div>
                      <div className="docitem">
                        <SiteIcon name="file" />
                        <div>
                          <h4>Cleo’s vaccination record</h4>
                          <p>Submitted by Unit 7A · 12 May</p>
                        </div>
                      </div>
                      <div className="review">
                        <small>Review note</small>
                        <p>Cleo · Unit 7A · Vaccination date 9 May. The details match the submitted document.</p>
                        <button className="button primary approve">Approve sample document</button>
                        <p className="decision" role="status" />
                      </div>
                    </section>
                    <section className="workpanel" id="panel-community" data-panel="community" hidden>
                      <div className="worktitle">
                        <div>
                          <small>Resident workspace</small>
                          <h3>Community board</h3>
                        </div>
                        <span className="sample">Sample data</span>
                      </div>
                      <div className="boardphoto">
                        <SiteImage src="/site/courtyard.webp" alt="Neighbours meeting their dogs in the courtyard." />
                      </div>
                      <div className="notice">
                        <SiteIcon name="calendar" />
                        <div>
                          <h4>Saturday courtyard walk</h4>
                          <p>Meet by the garden gate · 9 am</p>
                        </div>
                      </div>
                    </section>
                    <section className="workpanel" id="panel-assistant" data-panel="assistant" hidden>
                      <div className="worktitle">
                        <div>
                          <small>Pet parent workspace</small>
                          <h3>Pet10x AI assistant</h3>
                        </div>
                        <span className="sample">Example</span>
                      </div>
                      <div className="chat" data-chat="">
                        <label className="ai-select">
                          Try a sample question
                          <select aria-label="Select a sample question">
                            <option>Vaccination date</option>
                            <option>Last clinic visit</option>
                            <option>What to bring</option>
                          </select>
                        </label>
                        <div aria-live="polite">
                          <div className="question">When was Milo’s last vaccination?</div>
                          <div className="reply">
                            <SiteIcon name="spark" />
                            <span>
                              Milo’s record shows a vaccination on <mark>12 May.</mark>
                            </span>
                          </div>
                          <div className="source">
                            <SiteIcon name="file" />
                            <span>Milo’s vaccination record</span>
                            <small>12 May</small>
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            </div>
              </div>
            </article>
            <article className="lp-chapter lp-chapter-business" style={{ "--i": 1 } as CSSProperties}>
              <div className="lp-chapter-copy">
                <p className="lp-chip">
                  <SiteIcon name="store" />
                  Pet businesses
                </p>
                <h3>
                  Make the <em>local shortlist.</em>
                </h3>
                <p>Introduce your services to pet parents browsing nearby.</p>
                <p className="lp-chapter-note">
                  <SiteImage src="/site/role2.webp" alt="" />
                  Reach local families
                </p>
                <div className="lp-chapter-actions">
                  <Link className="button lp-brand" href="/businesses">
                    Explore the business portal
                  </Link>
                  <Link className="button lp-white" href="/contact?topic=demo">
                    Get a demo
                  </Link>
                </div>
              </div>
              <div className="lp-chapter-media">
                <SiteImage className="scene" src="/site/scene-2.webp" alt="A poodle at the groomer" />
              </div>
            </article>
            <article className="lp-chapter lp-chapter-clinic" style={{ "--i": 2 } as CSSProperties}>
              <div className="lp-chapter-copy">
                <p className="lp-chip">
                  <SiteIcon name="cross" />
                  Vet clinics
                </p>
                <h3>
                  Keep the <em>next visit in view.</em>
                </h3>
                <p>Bring appointments, visit notes and follow-up together.</p>
                <div className="lp-chapter-card">
                  <strong>Visit summary</strong>
                  <small>Attending vet · Dr. Chen. Patient · Milo. Cedar Grove Animal Clinic, 12 May.</small>
                </div>
                <div className="lp-chapter-actions">
                  <Link className="button lp-brand" href="/clinics">
                    Explore the clinic portal
                  </Link>
                  <Link className="button lp-white" href="/contact?topic=demo">
                    Get a demo
                  </Link>
                </div>
              </div>
              <div className="lp-chapter-media">
                <SiteImage className="scene" src="/site/scene-3.webp" alt="A kitten at the vet" />
              </div>
            </article>
          </div>
        </div>
      </section>
      <section className="lp-guides">
        <div className="wrap">
          <div className="lp-head" data-reveal="">
            <p className="eyebrow">
              <SiteIcon name="leaf" />
              Field guides
            </p>
            <h2>
              A little help for <em>the big days.</em>
            </h2>
          </div>
          <div className="lp-guide-grid">
            <Link className="lp-guide lp-guide-tall" href="/guides/moving-in" data-reveal="">
              <SiteImage src="/site/courtyard.webp" alt="" />
              <span>
                <small>Pet parents · 4 steps</small>
                <h3>Moving in with a pet</h3>
                <p>A smooth first week starts with a building code.</p>
              </span>
              <i aria-hidden>↗</i>
            </Link>
            <Link
              className="lp-guide lp-guide-wide"
              href="/guides/handover"
              data-reveal=""
              style={{ "--d": "90ms" } as CSSProperties}
            >
              <span>
                <small>Building teams · 4 steps</small>
                <h3>The five-minute shift handover</h3>
                <p>Keep the next manager up to date on registrations and renewals.</p>
                <b className="lp-guide-go">Read the guide</b>
              </span>
              <SiteImage src="/site/maple-house.webp" alt="" />
              <i aria-hidden>↗</i>
            </Link>
            <Link
              className="lp-guide lp-guide-photo"
              href="/guides/vet-visit"
              data-reveal=""
              style={{ "--d": "180ms" } as CSSProperties}
            >
              <SiteImage src="/site/kitchen.webp" alt="" />
              <span>
                <small>Pet parents · 4 steps</small>
                <h3>Before your next vet visit</h3>
                <p>Bring the right records and make time for the questions that matter.</p>
              </span>
              <i aria-hidden>↗</i>
            </Link>
            <div className="lp-guide lp-guide-more" data-reveal="" style={{ "--d": "270ms" } as CSSProperties}>
              <SiteImage src="/site/play-bow-dog.svg" alt="" />
              <p>Keep these checklists handy. Tick off a step and come back to it on this device.</p>
              <Link className="textlink" href="/guides">
                Browse the guides
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="lp-faq wrap">
        <div className="lp-faq-head" data-reveal="">
          <p className="eyebrow">
            <SiteIcon name="mail" />
            Common questions
          </p>
          <h2>Before you start.</h2>
          <Link className="textlink" href="/help">
            Visit the help centre
          </Link>
        </div>
        <div className="lp-faq-list" data-reveal="" style={{ "--d": "120ms" } as CSSProperties}>
          <details open>
            <summary>
              Is there a free plan?
              <SiteIcon name="down" />
            </summary>
            <p>
              Yes. Pet Basic includes building information, community updates and the local service directory.{" "}
              <Link href="/pricing">Compare plans</Link>.
            </p>
          </details>
          <details>
            <summary>
              How do I join my building?
              <SiteIcon name="down" />
            </summary>
            <p>
              Ask property management for your building code. Enter it in the app and wait for the building team to
              review your request.
            </p>
          </details>
          <details>
            <summary>
              How do document reviews work?
              <SiteIcon name="down" />
            </summary>
            <p>
              The resident uploads a document. The building team can approve it or reject it with a reason the resident
              can see.
            </p>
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
              Where can businesses and clinics sign in?
              <SiteIcon name="down" />
            </summary>
            <p>
              Use the <Link href="/businessaccess">business portal</Link> or the{" "}
              <Link href="/clinic">clinic portal</Link> for your professional workspace.
            </p>
          </details>
        </div>
      </section>
      <section className="final-park">
        <h2 data-reveal="">
          More love. More life. <em>More pet.</em>
        </h2>
        <div className="actions" data-reveal="" style={{ "--d": "120ms" } as CSSProperties}>
          <Link className="button primary" href="/login?mode=signup">
            Start for free
          </Link>
          <Link className="button outline" href="/contact">
            Get a building demo
          </Link>
        </div>
        <SiteImage src="/site/park.webp" alt="" />
      </section>
      <LandingMotion />
    </SiteShell>
  )
}
