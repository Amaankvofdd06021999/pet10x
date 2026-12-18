import Image from "next/image"
import { canOptimize } from "@/lib/image-src"
import { cn } from "@/lib/utils"

/** A drawing from the brand set that fits the trade, never a stock photo: a
 *  picture of someone else's dog would pass for the business's own. */
function drawingFor(category: string): string {
  const c = category.toLowerCase()
  if (/vet|clinic|hospital/.test(c)) return "/site/role3.webp"
  if (/walk|train/.test(c)) return "/site/desk-1.webp"
  if (/board|sit|daycare|hotel/.test(c)) return "/site/role1.webp"
  return "/site/role2.webp"
}

/**
 * The business's own picture, filling its box, or a drawing on white when it
 * has not added one. Size and shape come from `className`.
 */
export function BusinessImage({
  src,
  category,
  sizes,
  priority,
  className,
}: {
  src?: string | null
  category: string
  sizes: string
  priority?: boolean
  className?: string
}) {
  return (
    <span className={cn("relative block overflow-hidden rounded-lg", !src && "border border-border bg-card", className)}>
      {src ? (
        <Image src={src} alt="" fill sizes={sizes} priority={priority} className="object-cover" unoptimized={!canOptimize(src)} />
      ) : (
        <Image src={drawingFor(category)} alt="" fill sizes="160px" className="object-contain p-[12%]" />
      )}
    </span>
  )
}
