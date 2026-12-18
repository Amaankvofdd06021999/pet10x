import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Choose your workspace | Pet10x",
  description: "Sign in as a pet parent, manager, business or clinic.",
}

export default function GetStartedPage() {
  return (
    <SiteShell>
      <section className="splash wrap">
        <SiteImage className="desk-art" src="/site/desk-1.webp" alt="" />
        <div className="headline">
          <p className="eyebrow">
            <SiteIcon name="paw" />
            Account access
          </p>
          <h1>
            Where would you <em>like to go?</em>
          </h1>
          <p>Choose your role to continue to the Pet10x app.</p>
        </div>
      </section>
      <section className="wrap doors">
        <article>
          <SiteImage src="/site/role0.webp" alt="" />
          <div>
            <h2>Pet parent</h2>
            <p>Create your account, then join your building with a code from management.</p>
            <Link className="textlink" href="/login?mode=signup">
              Create a free account
            </Link>
          </div>
        </article>
        <article>
          <SiteImage src="/site/role1.webp" alt="" />
          <div>
            <h2>Building manager</h2>
            <p>Already have management access? Sign in to open your building workspace.</p>
            <Link className="textlink" href="/login">
              Manager sign-in
            </Link>
          </div>
        </article>
        <article>
          <SiteImage src="/site/role2.webp" alt="" />
          <div>
            <h2>Pet business</h2>
            <p>Access your local service listing and business tools.</p>
            <Link className="textlink" href="/businessaccess">
              Open business portal
            </Link>
          </div>
        </article>
        <article>
          <SiteImage src="/site/role3.webp" alt="" />
          <div>
            <h2>Veterinary clinic</h2>
            <p>Open your practice workspace to manage appointments and pet records.</p>
            <Link className="textlink" href="/clinic">
              Open clinic portal
            </Link>
          </div>
        </article>
      </section>
      <div className="returning">
        Already have a resident account?{" "}
        <Link className="textlink" href="/login">
          Sign in
        </Link>
      </div>
      <section className="endcap wrap">
        <SiteImage className="desk-art" src="/site/desk-2.webp" alt="" />
        <div>
          <h2>Introducing Pet10x to your building?</h2>
          <p>See the register and review process with our team.</p>
        </div>
        <Link className="button primary" href="/contact">
          Request a walkthrough
        </Link>
      </section>
    </SiteShell>
  )
}
