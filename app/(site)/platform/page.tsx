import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Platform overview | Pet10x",
  description: "Explore the pet register, document review and community board with sample data.",
}

export default function PlatformPage() {
  return (
    <SiteShell>
      <section className="splash wrap">
        <SiteImage className="desk-art" src="/site/desk-0.webp" alt="" />
        <div className="headline">
          <p className="eyebrow">
            <SiteIcon name="paw" />
            The Pet10x platform
          </p>
          <h1>
            One pet. <em>Both sides of the front desk.</em>
          </h1>
          <p>Residents prepare the paperwork. Building teams review it. Everyone can see what needs to happen next.</p>
        </div>
        <div className="actions">
          <Link className="button primary" href="/login?mode=signup">
            Create an account
          </Link>
          <Link className="button outline" href="/pricing">
            View plans
          </Link>
        </div>
      </section>
      <div className="wrap platform-window">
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
      <section className="deck ">
        <div className="wrap space">
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="grid" />
              How registration works
            </p>
            <h2>
              Follow a request <em>from start to finish.</em>
            </h2>
          </div>
          <div className="process">
            <article>
              <SiteImage className="desk-art" src="/site/desk-1.webp" alt="" />
              <small>Step 01</small>
              <h3>Join the building</h3>
              <p>The resident requests access with a building code and management checks the property details.</p>
            </article>
            <article>
              <SiteImage className="desk-art" src="/site/desk-0.webp" alt="" />
              <small>Step 02</small>
              <h3>Submit a document</h3>
              <p>
                The pet parent adds the requested paperwork. Management can review it against the building’s
                requirements.
              </p>
            </article>
            <article>
              <SiteImage className="desk-art" src="/site/desk-3.webp" alt="" />
              <small>Step 03</small>
              <h3>See the decision</h3>
              <p>The resident can see their registration status or why a document needs an update.</p>
            </article>
          </div>
        </div>
      </section>
      <nav className="rolebar wrap" aria-label="Explore by role">
        <Link href="/pet-parents">
          <SiteImage src="/site/role0.webp" alt="" />
          <span>
            Pet parents<small>Keep records handy</small>
          </span>
        </Link>
        <Link href="/buildings">
          <SiteImage src="/site/role1.webp" alt="" />
          <span>
            Building teams<small>Manage registrations</small>
          </span>
        </Link>
        <Link href="/businesses">
          <SiteImage src="/site/role2.webp" alt="" />
          <span>
            Pet businesses<small>Reach local families</small>
          </span>
        </Link>
        <Link href="/clinics">
          <SiteImage src="/site/role3.webp" alt="" />
          <span>
            Vet clinics<small>Connect with clients</small>
          </span>
        </Link>
      </nav>
      <section className="wrap pros space">
        <div className="headline">
          <p className="eyebrow">
            <SiteIcon name="heart" />
            Local care
          </p>
          <h2>
            The people behind <em>every healthy pet.</em>
          </h2>
        </div>
        <div>
          <Link href="/businesses">
            <SiteImage eager className="scene" src="/site/scene-2.webp" alt="A poodle at the groomer" />
            <div>
              <p className="eyebrow">
                <SiteIcon name="store" />
                Pet businesses
              </p>
              <h3>Make the local shortlist.</h3>
              <p>Introduce your services to pet parents browsing nearby.</p>
              <span className="textlink">Explore the business portal</span>
            </div>
          </Link>
          <Link href="/clinics">
            <SiteImage eager className="scene" src="/site/scene-3.webp" alt="A kitten at the vet" />
            <div>
              <p className="eyebrow">
                <SiteIcon name="cross" />
                Vet clinics
              </p>
              <h3>Keep the next visit in view.</h3>
              <p>Bring appointments, visit notes and follow-up together.</p>
              <span className="textlink">Explore the clinic portal</span>
            </div>
          </Link>
        </div>
      </section>
      <section className="endcap wrap">
        <SiteImage className="desk-art" src="/site/desk-1.webp" alt="" />
        <div>
          <h2>Choose your workspace.</h2>
          <p>Open the right portal for your role.</p>
        </div>
        <Link className="button primary" href="/get-started">
          Get started
        </Link>
      </section>
    </SiteShell>
  )
}
