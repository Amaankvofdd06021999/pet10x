"use client"

import { useEffect } from "react"

const SRC = "/freesound_community-pug-woof-2-103762.mp3"
const GESTURES = ["pointerdown", "keydown", "touchstart"] as const

/* Module state lives for the whole page load: a reload or a fresh visit
   resets it, but moving between pages inside the site does not. So the woof
   is tried only on the first visit to the landing page per load. */
let started = false
let finished = false
let audio: HTMLAudioElement | null = null
let cancelTimer: ReturnType<typeof setTimeout> | undefined

function stopListening() {
  GESTURES.forEach((g) => window.removeEventListener(g, onGesture))
}

function tryPlay() {
  audio?.play().then(
    () => {
      finished = true
      stopListening()
    },
    () => {}, // Blocked until the visitor interacts; the gesture listeners retry.
  )
}

function onGesture() {
  if (!finished) tryPlay()
}

/**
 * A little woof when the landing page loads. Browsers block sound until the
 * visitor has interacted with the page, so if the first try is refused the
 * woof waits for their first click, tap or key press instead. Only the first
 * time the landing page appears after a load or reload; coming back to it
 * from another page in the site stays quiet. Renders nothing.
 */
export function WelcomeWoof() {
  useEffect(() => {
    // A remount straight after an unmount (React's dev double-mount) keeps
    // the pending woof alive instead of cancelling it.
    clearTimeout(cancelTimer)
    if (!started) {
      started = true
      audio = new Audio(SRC)
      audio.volume = 0.6
      GESTURES.forEach((g) => window.addEventListener(g, onGesture, { passive: true }))
      tryPlay()
    }
    return () => {
      // Leaving the landing page before the woof could play drops it for this load.
      cancelTimer = setTimeout(() => {
        finished = true
        stopListening()
      }, 0)
    }
  }, [])

  return null
}
