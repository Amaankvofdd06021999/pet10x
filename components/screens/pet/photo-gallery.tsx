"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { canOptimize } from "@/lib/image-src"
import { toast } from "sonner"
import { Camera, Loader2, Trash2 } from "lucide-react"
import { usePetPhotos, addPetPhoto, deletePetPhoto } from "@/lib/data"
import { useUndoableRemove } from "@/components/screens/pet/use-undoable-remove"

/**
 * A pet's photos.
 *
 * The app stored exactly one image per pet on `pets.image_url`, so a second
 * photo replaced the first. That column stays as the avatar — every card, list
 * and the emergency page read it — and this is the album beside it. The first
 * photo uploaded is mirrored into the avatar, and deleting the avatar promotes
 * the next one rather than leaving a broken reference.
 */
export function PetPhotoGallery({ petId }: { petId: string }) {
  const { data: photos, isLoading, refetch } = usePetPhotos(petId)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return
    setBusy(true)
    // Sequential, not Promise.all: each upload also reads the current count to
    // decide the sort order and whether it becomes the avatar, and racing them
    // would give several photos the same position.
    let failed = 0
    for (const f of files) {
      const { error } = await addPetPhoto(petId, f)
      if (error) failed += 1
    }
    setBusy(false)
    if (input.current) input.current.value = ""
    if (failed > 0) toast.error(`${failed} photo${failed === 1 ? "" : "s"} couldn't be uploaded`)
    else toast.success(files.length === 1 ? "Photo added" : `${files.length} photos added`)
    refetch()
  }

  // Gone at once, deleted when the Undo toast runs out.
  const { isHidden, remove: removeLater } = useUndoableRemove()
  const remove = (id: string) => removeLater(id, "Photo removed", () => deletePetPhoto(id), refetch)
  const shown = photos.filter((p) => !isHidden(p.id))

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-title text-foreground">Photos</h2>
        <button
          onClick={() => input.current?.click()}
          disabled={busy}
          className="-my-2 flex min-h-11 items-center gap-1.5 text-meta font-semibold text-foreground underline underline-offset-4 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Add photos
        </button>
      </div>

      <input ref={input} type="file" accept="image/*" multiple onChange={pick} className="hidden" aria-hidden />

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : shown.length === 0 ? (
        <button
          onClick={() => input.current?.click()}
          className="flex w-full flex-col items-center gap-1 rounded-lg border border-dashed border-border bg-card px-4 py-8"
        >
          <Camera className="h-6 w-6 text-muted-foreground" />
          <span className="text-meta font-semibold text-foreground">Add photos</span>
          <span className="text-caption text-muted-foreground">The first becomes their profile picture</span>
        </button>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {shown.map((p, i) => (
            <div key={p.id} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
              {p.url ? (
                <Image src={p.url} alt={p.caption ?? ""} fill sizes="(max-width: 640px) 33vw, 200px" className="object-cover" unoptimized={!canOptimize(p.url)} />
              ) : (
                <span className="flex h-full w-full items-center justify-center">
                  <Camera className="h-5 w-5 text-muted-foreground" />
                </span>
              )}
              {i === 0 && (
                <span className="absolute left-2 top-2 rounded-full bg-card px-2 py-0.5 text-caption font-semibold text-foreground">
                  Profile
                </span>
              )}
              {/* A 44px target around a 32px disc, so the tap area is honest
                  without the disc covering a third of the thumbnail. */}
              <button
                onClick={() => remove(p.id)}
                aria-label="Remove photo"
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-foreground">
                  <Trash2 className="h-4 w-4" />
                </span>
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
