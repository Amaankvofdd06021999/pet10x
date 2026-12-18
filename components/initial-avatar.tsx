import Image from "next/image"
import { canOptimize } from "@/lib/image-src"
import { cn } from "@/lib/utils"

/**
 * A round photo, or the first letter on a quiet ground when there is none.
 * `tone="brand"` is the cream disc used for the signed-in person; everyone else
 * in a list gets grey.
 */
export function InitialAvatar({
  name,
  src,
  size = 40,
  tone = "neutral",
  className,
}: {
  name?: string | null
  src?: string | null
  size?: number
  tone?: "neutral" | "brand"
  className?: string
}) {
  return (
    <span
      className={cn(
        "relative flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full text-foreground",
        tone === "brand" ? "bg-cream" : "bg-muted",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src ? (
        <Image src={src} alt="" fill sizes={`${size}px`} className="object-cover" unoptimized={!canOptimize(src)} />
      ) : (
        <span className="font-headline font-semibold" style={{ fontSize: Math.round(size * 0.4) }}>
          {(name?.trim().charAt(0) || "?").toUpperCase()}
        </span>
      )}
    </span>
  )
}
