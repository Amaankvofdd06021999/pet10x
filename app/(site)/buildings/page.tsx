import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Pet management for buildings | Pet10x",
  description: "A searchable pet register, document reviews and handovers for building teams.",
}

export default function BuildingsPage() {
  return (
    <SiteShell>
      <section className="role-hero wrap">
        <div>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="building" />
              For building teams
            </p>
            <h1>
              Know who’s at the <em>other end of the leash.</em>
            </h1>
            <p>
              Give managers, council members and concierge teams one place to find pets by unit, review records and
              follow up with residents.
            </p>
          </div>
          <div className="actions">
            <Link className="button primary" href="/contact">
              Request a demo
            </Link>
            <a className="textlink" href="#building-teams">
              Try the register
            </a>
          </div>
        </div>
        <figure>
          <SiteImage
            eager
            className="scene"
            src="/site/scene-1.webp"
            alt="A resident walking a dog outside her building"
          />
          <figcaption>
            <SiteImage className="desk-art" src="/site/desk-0.webp" alt="" />
            <span>
              <small>Maple House · Example</small>2 records awaiting review
            </span>
          </figcaption>
        </figure>
      </section>
      <section className="lab console space" id="building-teams">
        <div className="wrap">
          <div className="hrow">
            <div className="headline">
              <p className="eyebrow">
                <SiteIcon name="building" />
                Building management
              </p>
              <h2>
                Take a shift at <em>Maple House.</em>
              </h2>
              <p>
                Search the register, review Cleo’s paperwork or see whose renewal is coming up. Try a task with sample
                data.
              </p>
            </div>
            <Link className="button primary" href="/contact">
              Request a demo
            </Link>
          </div>
          <div className="console-body">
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
        </div>
      </section>
      <section className="wrap feature-story space ">
        <figure>
          <SiteImage src="/site/maple-house.webp" alt="" />
        </figure>
        <div>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="grid" />
              Across shifts
            </p>
            <h2>
              One decision. <em>A clear handover.</em>
            </h2>
            <p>Take a sample vaccination record through the review process.</p>
          </div>
          <div className="editorial-list">
            <div>
              <span>01</span>
              <div>
                <h3>9:10 am · A record arrives</h3>
                <p>Cleo’s resident in 7A submits a vaccination record. It appears in the review queue.</p>
              </div>
            </div>
            <div>
              <span>02</span>
              <div>
                <h3>10:30 am · A manager checks it</h3>
                <p>
                  The manager checks the name and date, then approves the record or gives the resident a reason to
                  correct it.
                </p>
              </div>
            </div>
            <div>
              <span>03</span>
              <div>
                <h3>3:00 pm · The shift changes</h3>
                <p>The next team sees the latest status and knows whether to follow up with 7A.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Link className="companion wrap" href="/guides/handover">
        <SiteImage src="/site/maple-house.webp" alt="" />
        <div>
          <small>Field guide · Building teams</small>
          <h2>The five-minute shift handover</h2>
          <p>Keep the next manager up to date on registrations and renewals.</p>
        </div>
        <span className="textlink">Open checklist</span>
      </Link>
      <section className="wrap questions space">
        <div>
          <p className="eyebrow">
            <SiteIcon name="mail" />
            Common questions
          </p>
          <h2>Planning a rollout?</h2>
          <Link className="textlink" href="/help">
            Visit the help centre
          </Link>
          <SiteImage src="/site/play-bow-dog.svg" alt="" />
        </div>
        <div className="faq">
          <details>
            <summary>
              How do residents get access?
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
              How is building pricing calculated?
              <SiteIcon name="down" />
            </summary>
            <p>
              Tell us the property name, approximate unit count and workflows you need. We’ll discuss a plan for your
              building.
            </p>
          </details>
          <details>
            <summary>
              How can an existing manager sign in?
              <SiteIcon name="down" />
            </summary>
            <p>
              Open the <Link href="/login">Pet10x sign-in page</Link> with your management account.
            </p>
          </details>
        </div>
      </section>
      <section className="endcap wrap">
        <SiteImage className="desk-art" src="/site/desk-2.webp" alt="" />
        <div>
          <h2>See how it works for your property.</h2>
          <p>Choose which part of the workflow you want to cover.</p>
        </div>
        <Link className="button primary" href="/contact">
          Plan a walkthrough
        </Link>
      </section>
    </SiteShell>
  )
}
