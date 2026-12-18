"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import { ArrowUp, ChevronRight, Loader2, Square, SquarePen } from "lucide-react"
import { toast } from "sonner"
import { NavBackButton } from "@/components/nav-back-button"
import { MessageBubble } from "@/components/ai/message-bubble"
import { PetContextSwitcher } from "@/components/ai/pet-context-switcher"
import { ConsentDialog } from "@/components/ai/consent-dialog"
import { PhotoAttachButton, PhotoAttachPreview, type PendingImage } from "@/components/ai/photo-attach"
import { usePets, usePetVaccinations } from "@/lib/data"
import {
  loadConversation,
  sendChatMessage,
  uploadChatImages,
  useAiConsent,
  useAiConversations,
  type ChatTurn,
} from "@/lib/ai/client"
import type { AiConversation } from "@/lib/ai/types"
import { askStarters } from "@/lib/ask-starters"
import { shortDate } from "@/lib/dates"

/** How many past threads the empty state lists under "Recent". */
const RECENT_MAX = 5

interface AiChatScreenProps {
  onBack: () => void
  /** Pre-selects the pet when entered from a pet's own screen. */
  petId?: string
  /** Resumes an existing thread. */
  threadId?: string
  /** Opens a past thread from "Recent". Without it the thread opens in place. */
  onOpenThread?: (threadId: string) => void
  /** False when Ask was opened as a tab: a tab has nowhere to go back to. */
  showBack?: boolean
}

export function AiChatScreen({
  onBack,
  petId,
  threadId: initialConversationId,
  onOpenThread,
  showBack = true,
}: AiChatScreenProps) {
  const { data: pets } = usePets()
  const consent = useAiConsent()
  const { data: threads, isLoading: threadsLoading, refetch: refetchThreads } = useAiConversations()

  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [input, setInput] = useState("")
  const [images, setImages] = useState<PendingImage[]>([])
  const [selectedPetId, setSelectedPetId] = useState<string | null>(petId ?? null)
  const [conversationId, setConversationId] = useState<string | null>(initialConversationId ?? null)
  const [isSending, setSending] = useState(false)
  const [showConsent, setShowConsent] = useState(false)
  // A past thread is loading: say so rather than flash the empty state.
  const [resuming, setResuming] = useState(!!initialConversationId)

  const abortRef = useRef<AbortController | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  /**
   * Default to the owner's first pet so the very first question already has a
   * chart behind it, rather than answering generically.
   *
   * Applied exactly once. `null` is a legitimate choice — it is what "General
   * question" means — so this must not treat it as "not chosen yet", or picking
   * general immediately snaps back to the first pet and the option is dead.
   */
  const didDefaultPet = useRef(false)
  useEffect(() => {
    if (didDefaultPet.current) return
    if (petId || initialConversationId) {
      didDefaultPet.current = true
      return
    }
    if (pets.length > 0) {
      setSelectedPetId(pets[0].id)
      didDefaultPet.current = true
    }
  }, [pets, petId, initialConversationId])

  useEffect(() => {
    if (!consent.isLoading && !consent.hasConsented) setShowConsent(true)
  }, [consent.isLoading, consent.hasConsented])

  // Resume a thread. `resuming` is set by the caller: it starts true when a
  // thread is passed in.
  const applyThread = useCallback(
    (id: string, result: Awaited<ReturnType<typeof loadConversation>>) => {
      setResuming(false)
      if (!result) {
        toast.error("Couldn't open that conversation. Try again.")
        return
      }
      // A resumed thread carries its own pet — including none, for a thread
      // that was asked generally.
      didDefaultPet.current = true
      setConversationId(id)
      setSelectedPetId(result.conversation.petId)
      setTurns(
        result.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          imagePaths: m.imagePaths,
          citations: m.citations,
          triageLevel: m.triageLevel,
        })),
      )
    },
    [],
  )

  useEffect(() => {
    if (!initialConversationId) return
    let cancelled = false
    void loadConversation(initialConversationId).then((result) => {
      if (!cancelled) applyThread(initialConversationId, result)
    })
    return () => {
      cancelled = true
    }
  }, [initialConversationId, applyThread])

  const openThread = (id: string) => {
    if (onOpenThread) return onOpenThread(id)
    setResuming(true)
    void loadConversation(id).then((result) => applyThread(id, result))
  }

  // Pin to the newest turn as tokens arrive.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [turns])

  useEffect(() => () => abortRef.current?.abort(), [])

  const updateLastAssistant = useCallback((patch: (turn: ChatTurn) => ChatTurn) => {
    setTurns((prev) => {
      const next = [...prev]
      for (let i = next.length - 1; i >= 0; i--) {
        if (next[i].role === "assistant") {
          next[i] = patch(next[i])
          break
        }
      }
      return next
    })
  }, [])

  const handleSend = useCallback(
    async (override?: string) => {
      const text = (override ?? input).trim()
      if ((!text && images.length === 0) || isSending) return

      if (!consent.hasConsented) {
        setShowConsent(true)
        return
      }

      setSending(true)
      setInput("")

      // Photos need a pet to hang off — pet-media paths are keyed by pet id.
      let uploadedPaths: string[] = []
      if (images.length > 0) {
        const target = selectedPetId ?? pets[0]?.id
        if (!target) {
          toast.error("Add a pet before attaching photos.")
          setSending(false)
          return
        }
        const { paths, error } = await uploadChatImages(
          target,
          images.map((i) => i.file),
        )
        if (error) {
          toast.error(error)
          setSending(false)
          return
        }
        uploadedPaths = paths
        for (const image of images) URL.revokeObjectURL(image.previewUrl)
        setImages([])
      }

      const userTurn: ChatTurn = {
        id: `local-${Date.now()}`,
        role: "user",
        content: text,
        imagePaths: uploadedPaths,
        citations: [],
        triageLevel: null,
      }
      const assistantTurn: ChatTurn = {
        id: `local-${Date.now()}-a`,
        role: "assistant",
        content: "",
        imagePaths: [],
        citations: [],
        triageLevel: null,
        streaming: true,
      }
      setTurns((prev) => [...prev, userTurn, assistantTurn])

      const controller = new AbortController()
      abortRef.current = controller

      try {
        await sendChatMessage({
          message: text,
          petId: selectedPetId,
          conversationId,
          imagePaths: uploadedPaths,
          signal: controller.signal,
          onEvent: (event) => {
            switch (event.type) {
              case "meta":
                setConversationId(event.conversationId)
                updateLastAssistant((t) => ({ ...t, triageLevel: event.triage }))
                break
              case "status":
                updateLastAssistant((t) => ({ ...t, status: event.text }))
                break
              case "delta":
                updateLastAssistant((t) => ({ ...t, content: t.content + event.text, status: undefined }))
                break
              case "citations":
                updateLastAssistant((t) => ({ ...t, citations: event.citations }))
                break
              case "emergency":
                updateLastAssistant((t) => ({ ...t, emergency: event.card, streaming: false }))
                break
              case "done":
                updateLastAssistant((t) => ({ ...t, streaming: false, status: undefined }))
                break
              case "error":
                if (event.message === "consent_required") {
                  setShowConsent(true)
                  setTurns((prev) => prev.slice(0, -2))
                } else {
                  updateLastAssistant((t) => ({ ...t, streaming: false, status: undefined, error: event.message }))
                }
                break
            }
          },
        })
      } catch (err) {
        // An aborted send is the owner pressing stop, not a failure.
        if ((err as Error)?.name !== "AbortError") {
          updateLastAssistant((t) => ({
            ...t,
            streaming: false,
            status: undefined,
            error: "The assistant couldn't answer just now.",
          }))
        } else {
          updateLastAssistant((t) => ({ ...t, streaming: false, status: undefined }))
        }
      } finally {
        abortRef.current = null
        setSending(false)
      }
    },
    [input, images, isSending, consent.hasConsented, selectedPetId, conversationId, pets, updateLastAssistant],
  )

  /* The thread just left is not gone: it is the first row under "Recent". */
  const handleNewThread = () => {
    abortRef.current?.abort()
    setTurns([])
    setConversationId(null)
    setInput("")
    refetchThreads()
  }

  const selectedPet = pets.find((p) => p.id === selectedPetId) ?? null
  const { data: vaccinations } = usePetVaccinations(selectedPet?.id)
  const starters = askStarters(
    selectedPet
      ? {
          name: selectedPet.name,
          species: selectedPet.species,
          dob: selectedPet.dob,
          vaccinations: vaccinations.filter((v) => v.petId === selectedPet.id),
        }
      : null,
  )

  return (
    /**
     * Exactly one viewport tall, minus the tab bar on mobile.
     *
     * `min-h-screen` let the column grow past the viewport, which pushed the
     * composer down behind the tab bar (fixed bottom-0, z-50). `h-dvh` bounds
     * it — and `dvh` rather than `vh` so it tracks the browser chrome
     * collapsing on scroll. The bottom padding is the tab bar's own height
     * (64px) plus the home indicator; the bar is `md:hidden`, so the padding
     * goes away at the same breakpoint.
     */
    <div className="flex h-dvh flex-col bg-background pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-40 bg-background pt-safe">
        <div className="relative mx-auto flex min-h-16 w-full max-w-2xl items-center justify-between px-4">
          {/* Opened as a tab, Ask has nowhere to go back to. The spacer keeps
              New conversation where it always is. */}
          {showBack ? <NavBackButton onClick={onBack} /> : <span className="h-11 w-11" aria-hidden="true" />}
          <h1 className="sr-only">Ask Pet10x</h1>
          <div className="pointer-events-none absolute inset-x-0 flex justify-center px-16 [&>*]:pointer-events-auto">
            {pets.length > 1 ? (
              <PetContextSwitcher pets={pets} selectedPetId={selectedPetId} onSelect={setSelectedPetId} />
            ) : (
              <span className="text-body font-semibold text-foreground">Ask Pet10x</span>
            )}
          </div>
          <button
            onClick={handleNewThread}
            className="relative -mr-2 flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted disabled:opacity-40"
            disabled={turns.length === 0}
            aria-label="New conversation"
          >
            <SquarePen className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div ref={scrollRef} className="ios-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4 pt-2">
        {resuming && turns.length === 0 ? (
          <div className="flex flex-1 items-center justify-center" aria-busy="true">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Opening the conversation" />
          </div>
        ) : turns.length === 0 ? (
          <EmptyState
            petName={selectedPet?.name ?? null}
            starters={starters}
            onPick={(q) => void handleSend(q)}
            disabled={isSending}
            recent={threadsLoading ? [] : threads.slice(0, RECENT_MAX)}
            onOpenThread={openThread}
          />
        ) : (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
            {turns.map((turn) => (
              <MessageBubble key={turn.id} turn={turn} />
            ))}
          </div>
        )}
      </div>

      {/* Composer: one rounded box holds the words, the photo and Send. */}
      <div className="shrink-0 px-4 pb-3">
        <div className="mx-auto w-full max-w-2xl">
          <div className="rounded-2xl border border-input bg-card p-3 focus-within:border-foreground">
            <PhotoAttachPreview images={images} onChange={setImages} />
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                const el = e.target
                el.style.height = "auto"
                el.style.height = `${Math.min(el.scrollHeight, 140)}px`
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  void handleSend()
                }
              }}
              rows={1}
              placeholder={selectedPet ? `Ask about ${selectedPet.name}…` : "Ask about your pet…"}
              aria-label={selectedPet ? `Ask about ${selectedPet.name}` : "Ask about your pet"}
              className="block max-h-[140px] min-h-8 w-full resize-none bg-transparent px-1.5 pt-1 text-body text-foreground outline-none placeholder:text-muted-foreground"
            />
            <div className="mt-1 flex items-center justify-between">
              <PhotoAttachButton
                images={images}
                onChange={setImages}
                onError={(m) => toast.error(m)}
                disabled={isSending}
              />
              {isSending ? (
                <button
                  onClick={() => abortRef.current?.abort()}
                  aria-label="Stop"
                  className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-foreground text-background"
                >
                  <Square className="h-4 w-4" fill="currentColor" />
                </button>
              ) : (
                <button
                  onClick={() => void handleSend()}
                  disabled={!input.trim() && images.length === 0}
                  aria-label="Send"
                  className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary-hover disabled:bg-muted disabled:text-muted-foreground"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>

          {/* Persistent, not per-message: the composer says it every time. */}
          <p className="mt-2 px-1 text-center text-meta text-muted-foreground">
            Information only, not veterinary advice. In an emergency, call your vet.
          </p>
        </div>
      </div>

      <ConsentDialog
        open={showConsent}
        // The dialog is fully controlled, so accepting has to close it here —
        // recording consent alone leaves it open on screen.
        onAccept={async () => {
          const ok = await consent.accept()
          if (ok) setShowConsent(false)
          return ok
        }}
        // Declining is the only path that leaves the assistant. A failed save
        // is not a decline: it keeps the dialog open so the owner can retry.
        onDecline={() => {
          setShowConsent(false)
          onBack()
        }}
      />
    </div>
  )
}

function EmptyState({
  petName,
  starters,
  onPick,
  disabled,
  recent,
  onOpenThread,
}: {
  petName: string | null
  starters: string[]
  onPick: (question: string) => void
  disabled: boolean
  recent: AiConversation[]
  onOpenThread: (id: string) => void
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
        <Image src="/site/ziggy.webp" alt="" width={190} height={127} className="h-auto w-36" priority />
        <h2 className="mt-4 text-balance text-display text-foreground">
          {petName ? `What would you like to know about ${petName}?` : "What would you like to know?"}
        </h2>
        {/* Says nothing about citations. Whether an answer carries them depends on
            the configured answer model, which this screen cannot see, and copy
            that promises sources the server may never send is how a page starts
            lying on a pet-health screen. */}
        <p className="mt-2 max-w-md text-body text-muted-foreground">
          {petName
            ? `I can see ${petName}'s chart — vaccinations, medications and care log. General guidance only, never a diagnosis.`
            : "Questions about food, behaviour, or preventive care. General guidance only, never a diagnosis."}
        </p>
      </div>

      <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-2 md:px-0">
        {starters.map((starter) => (
          <button
            key={starter}
            onClick={() => onPick(starter)}
            disabled={disabled}
            className="w-48 flex-shrink-0 snap-start rounded-lg card-interactive px-4 py-3 text-left text-meta text-foreground disabled:opacity-50 md:w-auto"
          >
            {starter}
          </button>
        ))}
      </div>

      {/* Past conversations, so "New conversation" never loses one for good. */}
      {recent.length > 0 && (
        <section aria-label="Recent" className="mt-6">
          <h2 className="mb-2 text-meta font-semibold text-muted-foreground">Recent</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {recent.map((thread) => (
              <li key={thread.id}>
                <button
                  type="button"
                  onClick={() => onOpenThread(thread.id)}
                  disabled={disabled}
                  className="flex min-h-11 w-full items-center gap-3 px-4 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body text-foreground">
                      {thread.title?.trim() || "Untitled conversation"}
                    </span>
                    <span className="block text-meta text-muted-foreground">{shortDate(thread.updatedAt)}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
