import Image from "next/image"

/** The Pet10x wordmark, from the brand kit. Set its height; the width follows. */
export function BrandLogo({ className = "h-8" }: { className?: string }) {
  return (
    <Image src="/site/logo.svg" alt="Pet10x" width={387} height={176} unoptimized className={`w-auto ${className}`} />
  )
}
