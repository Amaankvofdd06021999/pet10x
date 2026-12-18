/**
 * An <img> for the marketing site's own artwork. The files in public/site are
 * already sized and compressed as WebP, and the stylesheet sets every box, so
 * there is nothing for next/image to add here.
 */
export function SiteImage({
  src,
  alt,
  className,
  eager = false,
}: {
  src: string
  alt: string
  className?: string
  eager?: boolean
}) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src} alt={alt} loading={eager ? "eager" : "lazy"} />
}
