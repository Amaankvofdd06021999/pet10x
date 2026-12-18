"use client"

import { useEffect, useRef, useState } from "react"

/** Below this width the still picture stays: building the 3D park costs a phone too much memory. */
const LIVE = "(min-width: 760px) and (prefers-reduced-motion: no-preference)"

function canRunLive() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (!matchMedia(LIVE).matches || connection?.saveData) return false
  return Boolean(document.createElement("canvas").getContext("webgl2"))
}

/**
 * The park behind the headline. A still of the scene shows at once; the live
 * 3D version (public/site/hero-scene, see scripts/hero-scene) builds itself in
 * a frame after the page has loaded, then fades in over the still. The pets
 * watch the pointer, and the cat bats the ball when clicked.
 */
export function HeroScene() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [wanted, setWanted] = useState(false)
  const [live, setLive] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const start = () => {
      timer = setTimeout(() => setWanted(canRunLive()), 300)
    }
    if (document.readyState === "complete") start()
    else window.addEventListener("load", start, { once: true })

    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.data?.source !== "pet10x-hero") return
      if (event.data.type === "ready") setLive(true)
      else {
        // The graphics context was lost or the scene failed: go back to the still.
        setLive(false)
        setWanted(false)
      }
    }
    window.addEventListener("message", onMessage)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("load", start)
      window.removeEventListener("message", onMessage)
    }
  }, [])

  return (
    <div className="hero-scene">
      <picture>
        <source media="(max-width: 759px)" srcSet="/site/hero-scene/still-phone.webp" />
        <source media="(max-width: 1100px)" srcSet="/site/hero-scene/still-tablet.webp" />
        <img
          src="/site/hero-scene/still.webp"
          alt="A fluffy puppy and a ginger kitten with a blue ball, in a park between apartment buildings."
          fetchPriority="high"
        />
      </picture>
      {wanted && (
        <iframe
          ref={frame}
          src="/site/hero-scene/index.html"
          title="Animated park scene"
          aria-hidden
          tabIndex={-1}
          data-live={live}
        />
      )}
    </div>
  )
}
