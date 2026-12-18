import type { ReactNode } from "react"
import Image from "next/image"
import { BrandLogo } from "@/components/brand-logo"

/** Every signed-out screen: the form, with a photo beside it from lg up. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <Image src="/site/home-care.webp" alt="" fill priority sizes="50vw" className="object-cover" />
      </div>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 lg:justify-center lg:py-10">{children}</div>
    </div>
  )
}

/** The logo, the page's name and one line about it, at the top of the form. */
export function AuthHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="pb-6 pt-[max(1.5rem,env(safe-area-inset-top))] lg:pt-0">
      <BrandLogo className="h-11" />
      <h1 className="mt-7 text-display text-foreground">{title}</h1>
      <p className="mt-1 text-body text-muted-foreground">{sub}</p>
    </div>
  )
}

export const AUTH_LABEL = "mb-1.5 block text-meta font-semibold text-foreground"
