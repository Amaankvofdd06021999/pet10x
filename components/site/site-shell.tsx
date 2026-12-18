import { Suspense, type ReactNode } from "react"
import { SiteBehaviour } from "@/components/site/site-behaviour"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import "./site.css"

/* Gelica, the brand's headline face, is licensed through this Adobe Fonts kit.
   Source Serif (self-hosted in public/site) stands in until it loads. */
const GELICA_KIT = "https://use.typekit.net/rja4vly.css"

function Frame({ children }: { children: ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href={GELICA_KIT} precedence="default" />
      {children}
      <Suspense fallback={null}>
        <SiteBehaviour />
      </Suspense>
    </>
  )
}

/** A page written in the marketing site's own stylesheet (site.css). */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <Frame>
      <div className="site">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </div>
    </Frame>
  )
}

/**
 * The same header and footer around a page written in Tailwind: the journal,
 * help and the legal pages. `.site-theme` points the design tokens at the
 * brand colours, so those pages match without restyling the app.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <Frame>
      <div className="site site-chrome">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <SiteHeader />
      </div>
      <div id="main" className="site-theme min-h-dvh bg-background text-foreground">
        {children}
      </div>
      <div className="site site-chrome">
        <SiteFooter />
      </div>
    </Frame>
  )
}
