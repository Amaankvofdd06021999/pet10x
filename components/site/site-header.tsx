import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"

export function SiteHeader() {
  return (
    <>
      <header>
        <div className="wrap nav">
          <Link className="brand" href="/" aria-label="Pet10x home">
            <SiteImage eager src="/site/logo.svg" alt="Pet10x" />
          </Link>
          <button className="navtoggle" aria-controls="primary-nav" aria-expanded="false" aria-label="Open navigation">
            <SiteIcon name="menu" />
          </button>
          <nav aria-label="Primary navigation" id="primary-nav">
            <details className="navgroup">
              <summary>
                Product <SiteIcon name="down" />
              </summary>
              <div className="dropdown">
                <div>
                  <Link href="/platform">
                    <SiteIcon name="grid" />
                    <span>
                      Platform overview<small>Tour the Pet10x workspace</small>
                    </span>
                  </Link>
                  <Link href="/ai">
                    <SiteIcon name="spark" />
                    <span>
                      Pet10x AI<small>Ask about a pet’s records</small>
                    </span>
                  </Link>
                  <Link href="/platform#register">
                    <SiteIcon name="building" />
                    <span>
                      Pet register<small>Find pets by name or unit</small>
                    </span>
                  </Link>
                  <Link href="/platform#documents">
                    <SiteIcon name="file" />
                    <span>
                      Document review<small>Try a sample approval</small>
                    </span>
                  </Link>
                </div>
                <Link className="promo" href="/platform#register">
                  <SiteImage src="/site/maple-house.webp" alt="" />
                  <span>Try the sample register ↗</span>
                </Link>
              </div>
            </details>
            <details className="navgroup">
              <summary>
                Solutions <SiteIcon name="down" />
              </summary>
              <div className="dropdown">
                <div>
                  <Link href="/pet-parents">
                    <SiteImage src="/site/role0.webp" alt="" />
                    <span>
                      Pet parents<small>Profiles, records and daily care</small>
                    </span>
                  </Link>
                  <Link href="/buildings">
                    <SiteImage src="/site/role1.webp" alt="" />
                    <span>
                      Building teams<small>Registrations and reviews</small>
                    </span>
                  </Link>
                  <Link href="/businesses">
                    <SiteImage src="/site/role2.webp" alt="" />
                    <span>
                      Pet businesses<small>Local services and bookings</small>
                    </span>
                  </Link>
                  <Link href="/clinics">
                    <SiteImage src="/site/role3.webp" alt="" />
                    <span>
                      Vet clinics<small>Appointments and records</small>
                    </span>
                  </Link>
                </div>
                <Link className="promo" href="/#pet-parents">
                  <SiteImage src="/site/pet-parent.webp" alt="" />
                  <span>Explore pet profiles ↗</span>
                </Link>
              </div>
            </details>
            <details className="navgroup">
              <summary>
                Resources <SiteIcon name="down" />
              </summary>
              <div className="dropdown">
                <div>
                  <Link href="/guides">
                    <SiteIcon name="leaf" />
                    <span>
                      Field guides<small>Practical checklists for pet care</small>
                    </span>
                  </Link>
                  <Link href="/help">
                    <SiteIcon name="file" />
                    <span>
                      Help centre<small>Find answers to common questions</small>
                    </span>
                  </Link>
                  <Link href="/life-with-pets">
                    <SiteIcon name="heart" />
                    <span>
                      Life with Pet10x<small>Care, community and the local shop</small>
                    </span>
                  </Link>
                  <Link href="/journal">
                    <SiteIcon name="leaf" />
                    <span>
                      The journal<small>Good reads for happy little lives</small>
                    </span>
                  </Link>
                  <Link href="/report">
                    <SiteIcon name="shield" />
                    <span>
                      Report an incident<small>No account needed</small>
                    </span>
                  </Link>
                  <Link href="/contact">
                    <SiteIcon name="mail" />
                    <span>
                      Contact us<small>Ask the Pet10x team</small>
                    </span>
                  </Link>
                  <Link href="/get-started">
                    <SiteIcon name="people" />
                    <span>
                      Account access<small>Find your sign-in page</small>
                    </span>
                  </Link>
                </div>
                <Link className="promo" href="/guides/moving-in">
                  <SiteImage src="/site/courtyard.webp" alt="" />
                  <span>Moving in with a pet ↗</span>
                </Link>
              </div>
            </details>
            <Link href="/pricing">Pricing</Link>
            <Link className="mobile-demo" href="/report">
              Report incident
            </Link>
            <Link className="mobile-demo" href="/contact?topic=demo">
              Request a demo
            </Link>
          </nav>
          <div className="navcta">
            <button type="button" aria-label="Search Pet10x" aria-haspopup="dialog" className="open-search">
              <SiteIcon name="search" />
              <kbd>⌘ K</kbd>
            </button>
            {/* Reporting must be reachable without an account: the person who saw the
                incident often has nothing to sign in with. */}
            <Link className="report-link" href="/report">
              Report incident
            </Link>
            <Link href="/login">Sign in</Link>
            <Link className="button outline" href="/contact?topic=demo">
              Get a demo
            </Link>
            <Link className="button primary" href="/get-started">
              Get started
            </Link>
          </div>
        </div>
      </header>
      <dialog id="site-search" aria-label="Search Pet10x">
        <form method="dialog">
          <SiteIcon name="search" />
          <input type="search" placeholder="Search Pet10x" aria-label="Search all pages" />
          <button aria-label="Close search" type="button">
            Esc
          </button>
        </form>
        <div className="results">
          <Link href="/platform">
            <SiteIcon name="grid" />
            <span>
              Platform overview<small>Tour the Pet10x workspace</small>
            </span>
          </Link>
          <Link href="/ai">
            <SiteIcon name="spark" />
            <span>
              Pet10x AI<small>Ask about a pet’s records</small>
            </span>
          </Link>
          <Link href="/platform#register">
            <SiteIcon name="building" />
            <span>
              Pet register<small>Find pets by name or unit</small>
            </span>
          </Link>
          <Link href="/platform#documents">
            <SiteIcon name="file" />
            <span>
              Document review<small>Try a sample approval</small>
            </span>
          </Link>
          <Link href="/pet-parents">
            <SiteIcon name="paw" />
            <span>
              Pet parents<small>Profiles, records and daily care</small>
            </span>
          </Link>
          <Link href="/buildings">
            <SiteIcon name="building" />
            <span>
              Building teams<small>Registrations and reviews</small>
            </span>
          </Link>
          <Link href="/businesses">
            <SiteIcon name="store" />
            <span>
              Pet businesses<small>Local services and bookings</small>
            </span>
          </Link>
          <Link href="/clinics">
            <SiteIcon name="cross" />
            <span>
              Vet clinics<small>Appointments and records</small>
            </span>
          </Link>
          <Link href="/guides">
            <SiteIcon name="leaf" />
            <span>
              Field guides<small>Practical checklists for pet care</small>
            </span>
          </Link>
          <Link href="/help">
            <SiteIcon name="file" />
            <span>
              Help centre<small>Find answers to common questions</small>
            </span>
          </Link>
          <Link href="/contact">
            <SiteIcon name="mail" />
            <span>
              Contact us<small>Ask the Pet10x team</small>
            </span>
          </Link>
          <Link href="/get-started">
            <SiteIcon name="people" />
            <span>
              Account access<small>Find your sign-in page</small>
            </span>
          </Link>
          <Link href="/life-with-pets">
            <SiteIcon name="heart" />
            <span>
              Life with Pet10x<small>Care, community and the local shop</small>
            </span>
          </Link>
          <Link href="/journal">
            <SiteIcon name="leaf" />
            <span>
              The journal<small>Good reads for happy little lives</small>
            </span>
          </Link>
          <Link href="/report">
            <SiteIcon name="shield" />
            <span>
              Report an incident<small>No account needed</small>
            </span>
          </Link>
          <Link href="/pricing">
            <SiteIcon name="grid" />
            <span>
              Pricing<small>Pet Basic, Pet Plus and building plans</small>
            </span>
          </Link>
          <Link href="/contact?topic=demo">
            <SiteIcon name="calendar" />
            <span>
              Request a demo<small>Arrange a walkthrough for your property</small>
            </span>
          </Link>
          <Link href="/login">
            <SiteIcon name="people" />
            <span>
              Sign in<small>Open Pet10x</small>
            </span>
          </Link>
          <Link href="/guides/moving-in">
            <SiteIcon name="building" />
            <span>
              Moving in with a pet<small>Building code, registration and rules</small>
            </span>
          </Link>
          <Link href="/guides/vet-visit">
            <SiteIcon name="cross" />
            <span>
              Vet visit checklist<small>Prepare records before your appointment</small>
            </span>
          </Link>
          <Link href="/guides/handover">
            <SiteIcon name="file" />
            <span>
              Shift handover<small>Review registrations and renewals</small>
            </span>
          </Link>
          <p hidden role="status">
            No results. Try “building”, “records” or “pricing”.
          </p>
        </div>
      </dialog>
    </>
  )
}
