import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site"

export const metadata: Metadata = {
  title: "Help centre | Pet10x",
  description: "Search common questions about your account, property or pet records.",
}

/*
 * Every answer here describes a flow that exists in the app today. When a flow
 * changes, change its answer; when one is removed, remove it. An FAQ that
 * describes a button nobody can find is worse than no FAQ.
 */

export default function HelpPage() {
  return (
    <SiteShell>
      <section className="splash wrap">
        <SiteImage className="desk-art" src="/site/desk-4.webp" alt="" />
        <div className="headline">
          <p className="eyebrow">
            <SiteIcon name="paw" />
            Help centre
          </p>
          <h1>
            How can we <em>help?</em>
          </h1>
        </div>
        <label className="searchbox">
          <SiteIcon name="search" />
          <input
            id="help-search"
            type="search"
            placeholder="Try building code, vet visit or account"
            aria-label="Search help topics"
          />
        </label>
      </section>
      <section className="wrap helpbody">
        <div className="help-tabs">
          <button data-filter="All topics" aria-pressed="true">
            All topics
          </button>
          <button data-filter="Accounts" aria-pressed="false">
            Accounts
          </button>
          <button data-filter="Buildings" aria-pressed="false">
            Buildings
          </button>
          <button data-filter="Pet records" aria-pressed="false">
            Pet records
          </button>
          <button data-filter="Pet owners" aria-pressed="false">
            Pet owners
          </button>
          <button data-filter="Building managers" aria-pressed="false">
            Building managers
          </button>
          <button data-filter="Pet businesses" aria-pressed="false">
            Pet businesses
          </button>
          <button data-filter="Veterinary clinics" aria-pressed="false">
            Veterinary clinics
          </button>
        </div>
        <p id="help-result" role="status" />
        <section data-topic="Accounts">
          <h2>Accounts</h2>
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
                Where can businesses and clinics sign in?
                <SiteIcon name="down" />
              </summary>
              <p>
                Use the <Link href="/businessaccess">business portal</Link> or the{" "}
                <Link href="/clinic">clinic portal</Link> for your professional workspace.
              </p>
            </details>
            <details>
              <summary>
                Where can I find the right portal?
                <SiteIcon name="down" />
              </summary>
              <p>
                Choose your role on the <Link href="/get-started">account access page</Link>.
              </p>
            </details>
          </div>
        </section>
        <section data-topic="Buildings">
          <h2>Buildings</h2>
          <div className="faq">
            <details>
              <summary>
                Where can I find my building rules?
                <SiteIcon name="down" />
              </summary>
              <p>Sign in to your resident account and open the information for your connected building.</p>
            </details>
            <details>
              <summary>
                How do document reviews work?
                <SiteIcon name="down" />
              </summary>
              <p>
                The resident uploads a document. The building team can approve it or reject it with a reason the
                resident can see.
              </p>
            </details>
          </div>
        </section>
        <section data-topic="Pet records">
          <h2>Pet records</h2>
          <div className="faq">
            <details>
              <summary>
                How do I check a vaccination date?
                <SiteIcon name="down" />
              </summary>
              <p>
                Open the original vaccination record in your pet profile. If the date is missing, confirm it with your
                clinic.
              </p>
            </details>
            <details>
              <summary>
                What can I prepare before a vet visit?
                <SiteIcon name="down" />
              </summary>
              <p>
                Use the <Link href="/guides/vet-visit">vet visit checklist</Link> to gather your records and plan
                questions.
              </p>
            </details>
          </div>
        </section>
        <section data-topic="Pet owners" id="owners">
          <h2>Pet owners</h2>
          <div className="faq">
            <details>
              <summary>
                How do I create an account?
                <SiteIcon name="down" />
              </summary>
              <p>
                Open <Link href="/app">the app</Link>, choose Sign up, and enter your name, email and a password. We
                email you a 6-digit code; your account is created once you enter it. The code lasts 15 minutes and you
                can ask for a new one after a minute.
              </p>
            </details>
            <details>
              <summary>
                How do I join my building?
                <SiteIcon name="down" />
              </summary>
              <p>
                Enter the building code from your property management. Your request goes to the building&apos;s
                managers, who approve it. Your pets stay yours either way.
              </p>
            </details>
            <details>
              <summary>
                How do I add a pet and its records?
                <SiteIcon name="down" />
              </summary>
              <p>
                Add a pet from Home, then open it to add vaccinations, documents (licence, insurance, vet records) and
                emergency contacts. Your building&apos;s managers approve uploaded documents, or tell you why one was
                not accepted.
              </p>
            </details>
            <details>
              <summary>
                What can the AI assistant do?
                <SiteIcon name="down" />
              </summary>
              <p>
                It answers general questions about your pet using its records, and helps you decide when to see a vet.
                It is not a veterinarian and cannot diagnose. In an emergency, call your vet — do not wait for an
                answer.
              </p>
            </details>
            <details>
              <summary>
                How do I share records with my vet?
                <SiteIcon name="down" />
              </summary>
              <p>
                In Profile &rsaquo; My vets &amp; sharing, find a verified clinic and share a pet&apos;s records with
                it. You can stop sharing at any time. At reception, you can also read out a one-time desk code.
              </p>
            </details>
            <details>
              <summary>
                I received a warning or a fine. What now?
                <SiteIcon name="down" />
              </summary>
              <p>
                Open Profile &rsaquo; Violations &amp; Fines to see the case, the reason, and the deadline to contest
                it. Fines are not paid in Pet10x; the case explains how your building takes payment. Decisions are your
                building&apos;s, not Pet10x&apos;s.
              </p>
            </details>
            <details>
              <summary>
                How do I request an accommodation for a support or service animal?
                <SiteIcon name="down" />
              </summary>
              <p>
                Profile &rsaquo; Accommodation Requests. Choose the request type, attach your supporting letter, and
                send it. Your building&apos;s managers decide it.
              </p>
            </details>
            <details>
              <summary>
                How do I report an incident?
                <SiteIcon name="down" />
              </summary>
              <p>
                Use Report incident on the <Link href="/report">report page</Link>. You don&apos;t need an account. You
                can attach photos, and report an animal to the city as well.
              </p>
            </details>
            <details>
              <summary>
                How do I remove a pet?
                <SiteIcon name="down" />
              </summary>
              <p>Open the pet and choose Remove pet. A pet that has passed away moves to your In memory list.</p>
            </details>
            <details>
              <summary>
                How do I export or delete my data?
                <SiteIcon name="down" />
              </summary>
              <p>
                Profile &rsaquo; Privacy &amp; data has Export my data and Delete account. See the{" "}
                <Link href="/privacy">Privacy Policy</Link> for what each covers.
              </p>
            </details>
          </div>
        </section>
        <section data-topic="Building managers" id="managers">
          <h2>Building managers</h2>
          <div className="faq">
            <details>
              <summary>
                How do I get access?
                <SiteIcon name="down" />
              </summary>
              <p>
                Pet10x invites building managers by email. Sign in from <Link href="/manager">the manager page</Link>{" "}
                with the account you were invited on.
              </p>
            </details>
            <details>
              <summary>
                How do residents join my building?
                <SiteIcon name="down" />
              </summary>
              <p>Give them your building code. Their requests appear for you to approve.</p>
            </details>
            <details>
              <summary>
                How do I review pet documents?
                <SiteIcon name="down" />
              </summary>
              <p>
                Uploaded documents wait for your review. Approve them, or reject with a reason the resident will see.
              </p>
            </details>
            <details>
              <summary>
                How do warnings and fines work?
                <SiteIcon name="down" />
              </summary>
              <p>
                Open a case from an incident or the violations list. The ladder starts with a warning unless your
                building allows a direct fine (Settings &rsaquo; Pet Bylaws &amp; Policies). Residents can contest
                within the deadline; you record settlement in the case view.
              </p>
            </details>
            <details id="emergency-access">
              <summary>
                Where do I set rules and the emergency QR code?
                <SiteIcon name="down" />
              </summary>
              <p>
                Settings has Pet Bylaws &amp; Policies (the requirements compliance is checked against), House Rules
                (written notices), and Emergency QR Code, where you issue and revoke the code first responders scan.
              </p>
            </details>
          </div>
        </section>
        <section data-topic="Pet businesses" id="businesses">
          <h2>Pet businesses</h2>
          <div className="faq">
            <details>
              <summary>
                How do I list my business?
                <SiteIcon name="down" />
              </summary>
              <p>
                Sign up at <Link href="/businessaccess">Pet10x for Business</Link> with your business name, category and
                email. We email you a code to confirm the address. New businesses are reviewed by Pet10x before they
                appear in owner search.
              </p>
            </details>
            <details>
              <summary>
                What can I manage?
                <SiteIcon name="down" />
              </summary>
              <p>
                Your storefront and services, bookings, promotions, earnings and reviews. Payments are recorded in the
                app; real payouts are not connected yet.
              </p>
            </details>
          </div>
        </section>
        <section data-topic="Veterinary clinics" id="clinics">
          <h2>Veterinary clinics</h2>
          <div className="faq">
            <details>
              <summary>
                How do I set up my practice?
                <SiteIcon name="down" />
              </summary>
              <p>
                Sign in at <Link href="/clinic">the clinic console</Link> and register your practice. You can run your
                calendar, customers, reminders, shop and billing straight away.
              </p>
            </details>
            <details>
              <summary>
                What do Registered, Listed and Verified mean?
                <SiteIcon name="down" />
              </summary>
              <p>
                Registered practices manage their own data. Listed practices also appear in owner search and take online
                bookings. Verified practices can also receive records owners share, send records back, and use emergency
                access. Pet10x sets the level after review.
              </p>
            </details>
            <details>
              <summary>
                How do I get verified?
                <SiteIcon name="down" />
              </summary>
              <p>
                Practice owners and managers see a Request verification button in the console while the practice is not
                verified. Pet10x reviews the request; if it is not approved, the reason is shown on the same banner.
              </p>
            </details>
          </div>
        </section>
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
      <section className="endcap wrap" id="contact">
        <SiteImage className="desk-art" src="/site/desk-3.webp" alt="" />
        <div>
          <h2>Still looking for an answer?</h2>
          <p>
            Get help with your account or a question about the product. Email{" "}
            <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> with what you were trying to do. See also the{" "}
            <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </div>
        <Link className="button primary" href="/contact?topic=support">
          Contact support
        </Link>
      </section>
    </SiteShell>
  )
}
