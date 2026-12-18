import Link from "next/link"
import { SiteImage } from "@/components/site/site-image"
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site"

export function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <div className="footgrid">
          <div>
            <Link className="brand" href="/">
              <SiteImage src="/site/logo-white.webp" alt="Pet10x" />
            </Link>
            <p>For pets and their people.</p>
            <p>A little care. A more connected world.</p>
            <a className="foot-demo" href={SUPPORT_MAILTO}>
              {SUPPORT_EMAIL}
            </a>
            <Link className="foot-demo" href="/contact?topic=demo">
              Book a walkthrough ↗
            </Link>
          </div>
          <div>
            <h3>Product</h3>
            <Link href="/platform">Platform</Link>
            <Link href="/ai">Pet10x AI</Link>
            <Link href="/platform#register">Pet register</Link>
            <Link href="/platform#documents">Document review</Link>
            <Link href="/pricing">Pricing</Link>
          </div>
          <div>
            <h3>Solutions</h3>
            <Link href="/pet-parents">Pet parents</Link>
            <Link href="/buildings">Building teams</Link>
            <Link href="/businesses">Pet businesses</Link>
            <Link href="/clinics">Vet clinics</Link>
          </div>
          <div>
            <h3>Resources</h3>
            <Link href="/guides">Field guides</Link>
            <Link href="/help">Help centre</Link>
            <Link href="/journal">The journal</Link>
            <Link href="/life-with-pets">Life with Pet10x</Link>
            <Link href="/life-with-pets#shop">Shop local (soon)</Link>
            <Link href="/contact">Contact us</Link>
            <Link href="/report">Report an incident</Link>
          </div>
          <div>
            <h3>Your account</h3>
            <Link href="/get-started">Choose workspace</Link>
            <Link href="/login">Sign in</Link>
            <Link href="/login?mode=signup">Create an account</Link>
          </div>
        </div>
        <div className="legal">
          <span>© 2026 Park10x Services Inc. All rights reserved.</span>
          <span>A governance &amp; community tool — not legal advice or a life-safety system.</span>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms of service</Link>
        </div>
      </div>
    </footer>
  )
}
