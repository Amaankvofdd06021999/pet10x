"use client"

import { useEffect } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { isChunkLoadError } from "@/lib/chunk-error"

/**
 * Shown when a screen fails to load or render. A failed download is cached by
 * the module system, so `reset()` alone would re-throw the same error: for that
 * case Try again reloads the page instead.
 */
export default function AppError({ error, reset }: { error: Error; reset: () => void }) {
  const download = isChunkLoadError(error)

  useEffect(() => {
    console.error("App screen error:", error)
  }, [error])

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <Image src="/site/ziggy.webp" alt="" width={190} height={127} className="h-28 w-auto" />
      <h1 className="text-title text-foreground">{download ? "Couldn't load this screen." : "Something went wrong on this screen."}</h1>
      <p className="text-body text-muted-foreground">
        {download ? "Check your connection and try again." : "Try again."}
      </p>
      <Button
        onClick={() => (download ? window.location.reload() : reset())}>
        Try again
      </Button>
    </div>
  )
}
