"use client"

import { useEffect, useRef } from "react"

/** hero.mp4 (H.264, 1280×720, 8 s) and poster.jpg, its opening frame. */
const DIR = "/site/hero-video"
/** Seconds before the end when the opening frame starts fading back in. */
const BRIDGE = 0.7

/**
 * The looping film behind the landing headline (designed in the Landing v2
 * Figma hero). The poster frame paints at once; the film only plays when the
 * visitor has not asked for less motion or less data, and pauses while it is
 * scrolled out of view.
 *
 * The film ends on a closer shot than it opens with, so a plain loop would
 * jump. Instead the opening frame fades in over the last moments, the film
 * restarts beneath it, and the frame fades away again: a soft dissolve.
 */
export function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null)
  const bridge = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const film = video.current
    const still = bridge.current
    if (!film || !still) return
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData) return

    let onScreen = false
    const play = () => film.play().catch(() => {}) // A missing file or a blocked play leaves the poster.

    const onTime = () => {
      if (film.duration && film.duration - film.currentTime <= BRIDGE) still.dataset.show = "true"
    }
    const onEnded = () => {
      film.currentTime = 0
      if (onScreen) play()
    }
    const onPlaying = () => {
      if (film.currentTime < BRIDGE) delete still.dataset.show
    }
    film.addEventListener("timeupdate", onTime)
    film.addEventListener("ended", onEnded)
    film.addEventListener("playing", onPlaying)

    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen) play()
      else film.pause()
    })
    watcher.observe(film)
    return () => {
      watcher.disconnect()
      film.removeEventListener("timeupdate", onTime)
      film.removeEventListener("ended", onEnded)
      film.removeEventListener("playing", onPlaying)
    }
  }, [])

  return (
    <div
      className="hero-video"
      role="img"
      aria-label="A smiling woman high-fives a golden puppy while a calico cat stretches beside them in a park."
    >
      <video ref={video} muted playsInline preload="metadata" poster={`${DIR}/poster.jpg`} aria-hidden tabIndex={-1}>
        <source src={`${DIR}/hero.mp4`} type="video/mp4" />
      </video>
      {/* eslint-disable-next-line @next/next/no-img-element -- a decorative overlay of the poster, already cached */}
      <img ref={bridge} className="hero-video-bridge" src={`${DIR}/poster.jpg`} alt="" aria-hidden />
    </div>
  )
}
