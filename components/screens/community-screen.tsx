"use client"

import { Button } from "@/components/ui/button"
import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { ScopeNotice } from "@/components/screens/manager/scope-notice"
import {
  useCommunityPosts,
  useCommunityScope,
  setCommunityManagerBuilding,
  useLostFound,
  useEvents,
  createCommunityPost,
  togglePostLike,
  fetchPostComments,
  addPostComment,
  deletePostComment,
  pinPost,
  removePost,
  rsvpToEvent,
  createEvent,
  publishEvent,
  reportLostFound,
  resolveLostFound,
  attendancePercent,
  canPostLostFound,
  formatEventDate,
  lostFoundSharePayload,
  POST_CATEGORIES,
  type PostComment,
  type CommunityPost,
  type LostFoundItem,
  type CommunityEvent,
  type Species,
} from "@/lib/data"
import { toast } from "sonner"
import { IOSNavBar } from "@/components/ios-nav-bar"
import {
  CalendarDays,
  Check,
  Heart,
  Loader2,
  MapPin,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Share2,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"
import { InitialAvatar } from "@/components/initial-avatar"
import { SegmentedTabs } from "@/components/ui/segmented-tabs"
import Image from "next/image"
import { canOptimize } from "@/lib/image-src"
import { DialogLayer, DialogTitle } from "@/components/ui/dialog"
import { LoadError } from "@/components/ui/load-error"
import { SkeletonRows } from "@/components/ui/skeleton"
import { undoable } from "@/components/undoable"

type FeedTab = "feed" | "lost" | "events"

/**
 * PHASE 8 BUILT EVERY CONTROL PHASE 3 LEFT DISABLED HERE, plus the one it could
 * not see. (`docs/superpowers/plans/2026-08-22-phase-8-community.md`)
 *
 * Phase 3 found four `toast.success` calls asserting actions that had not
 * happened — "Post pinned", "Link copied", "RSVP confirmed", "More options —
 * coming soon" — and DISABLED them in place rather than deleting them, because
 * Phase 8 was written afterwards and said it would make them real. The comments
 * it left at each site recorded what each one used to claim and why it was a
 * lie; this header is where that history now lives, once, instead of five
 * times.
 *
 * What each of the five became, and what proves it:
 *
 *   Pin      -> `pinPost()`. Rendered only when the viewer MANAGES THIS
 *               BUILDING (`scope.manages`), not on `user?.role`, which is a
 *               claim about the account rather than about this feed — and not
 *               on `scope.via`, which answers a different question and hid
 *               every one of these controls from a manager who also lives in
 *               the building they manage.
 *               `community_posts_guard` (20260826000001) is what actually
 *               authorises it: before that migration `posts_update_own` let the
 *               AUTHOR pin their own post and set `is_official` on it.
 *   More     -> a real sheet with Remove, and nothing else. Not rendered at all
 *               when the viewer can do nothing to the post.
 *   Share    -> REMOVED from posts. There is no per-post route to copy: `/app`
 *               is one client-side screen switcher and `app/emergency/[code]`
 *               is the project's only dynamic route. Share is real on Lost &
 *               Found instead, as share TEXT — see `lostFoundShareText`, whose
 *               test is a security test.
 *   RSVP     -> `rsvpToEvent()`, toggling, with the live count AND the attendee
 *               names. `rsvps_read` (20260826000000) is what makes the count
 *               possible: the only policy on `event_rsvps` was
 *               `profile_id = auth.uid()`, so two RSVPs read as ONE, to the
 *               resident and to the manager alike.
 *   Search   -> a real client-side filter over the loaded list of whichever tab
 *               is open. It was a <span> styled as a text input: never typeable,
 *               no state, no handler, and invisible to both of Phase 3's sweep
 *               greps because it was neither a toast nor an onClick.
 *
 * `Unit {post.unit}` went with the field. It rendered "Unit  · 3h ago" for
 * every post, because `useCommunityPosts` passed the empty string; making it
 * real would have published a neighbour's ADDRESS on every post they wrote.
 */

function EmptyState({
  icon: Icon,
  title,
  subtext,
  cta,
  onCta,
}: {
  icon: LucideIcon
  title: string
  subtext: string
  cta?: string
  onCta?: () => void
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-8 text-center">
      <Icon className="mx-auto h-7 w-7 text-foreground" />
      <h3 className="mt-3 text-title text-foreground">{title}</h3>
      <p className="mx-auto mt-1 max-w-80 text-body text-muted-foreground">{subtext}</p>
      {cta && onCta && (
        <Button onClick={onCta} className="mt-4">
          {cta}
        </Button>
      )}
    </div>
  )
}

/** One sheet shell, so every composer clears the fixed tab bar the same way. */
function Sheet({
  title,
  onClose,
  busy,
  children,
}: {
  title: string
  onClose: () => void
  busy?: boolean
  children: React.ReactNode
}) {
  return (
    // Mounted only while open. Escape and a tap outside close it like X —
    // never while a post is saving.
    /* max-h + its own scroll: a composer taller than the viewport must
       scroll INSIDE the sheet, not push its buttons under the tab bar.
       pb-[max(1.25rem,env(safe-area-inset-bottom))] keeps the last control
       above the home indicator on a notched phone. */
    <DialogLayer
      open
      onOpenChange={(next) => {
        if (!next && !busy) onClose()
      }}
      overlayClassName="flex items-end justify-center bg-black/40 sm:items-center sm:px-6"
      className="flex max-h-[85vh] w-full max-w-sm flex-col rounded-t-lg bg-card sm:rounded-lg"
    >
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <DialogTitle className="text-title font-semibold leading-normal text-foreground">{title}</DialogTitle>
            <button onClick={onClose} disabled={busy} className="p-1 disabled:opacity-50" aria-label="Close">
              <X className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            </button>
          </div>
          <div className="ios-scroll flex-1 overflow-y-auto px-5 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
    </DialogLayer>
  )
}

const FIELD =
  "mt-1.5 w-full rounded-md border border-input bg-card px-3.5 py-3 text-body focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"

export function CommunityScreen({
  initialTab,
}: {
  /** A `FeedTab`; anything else opens the feed. Home's Pet Events tile asks
      for "events" — it used to land on the feed and leave you to find them. */
  initialTab?: string
}) {
  const { viewAs, activeBuildingId, personasStatus } = useAuth()
  /* Worn as a manager, the feed is the ACTIVE building's (BM-11), not whatever
     a resident link or a lone manager row resolves to. The body is rendered
     only once that choice is registered with the data layer (an effect, since
     children's effects run first and their first read must already see it),
     and is keyed by it so its feeds re-read when the manager switches building
     or persona. Cleared on unmount so a resident's feed never sees it. */
  const managerBuilding = viewAs === "building-manager" ? activeBuildingId : null
  const [applied, setApplied] = useState<{ id: string | null } | null>(null)
  useEffect(() => {
    setCommunityManagerBuilding(managerBuilding)
    setApplied({ id: managerBuilding })
    return () => setCommunityManagerBuilding(null)
  }, [managerBuilding])
  const asManager = viewAs === "building-manager"
  /* A manager waits for their buildings. If they never load, say so rather than
     fall back to a resident link's feed — that would post into the wrong
     building. */
  if (asManager && personasStatus === "loading") {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (asManager && (personasStatus === "error" || !activeBuildingId)) {
    return (
      <div className="px-4 pt-6">
        <ScopeNotice notice="Couldn't load your buildings. Try again in a moment." />
      </div>
    )
  }
  if (applied === null || applied.id !== managerBuilding) return null
  return <CommunityScreenBody key={managerBuilding ?? "own"} initialTab={initialTab} />
}

function CommunityScreenBody({ initialTab }: { initialTab?: string }) {
  const { user } = useAuth()
  const { data: scope } = useCommunityScope()
  /* Whether the viewer manages THIS FEED's building — not whether their account
   * has the manager role. A manager of another building reading this feed as a
   * resident is a resident here.
   *
   * `scope.manages`, NOT `scope.via === "manager"`. `via` says how the building
   * was RESOLVED and the resident link is checked first by design, so a person
   * who both lives in a building and manages it resolved as "resident" and saw
   * zero Pin buttons and no moderation sheet — while `manages_building()` in
   * the database said they may use both. Two questions, two fields; see
   * CommunityScope in lib/data/live.ts. */
  const managesThis = scope?.manages === true

  const { data: posts, isLoading: postsLoading, refetch: refetchPosts } = useCommunityPosts()
  const {
    data: lostFound,
    isLoading: lostFoundLoading,
    error: lostFoundError,
    refetch: refetchLostFound,
  } = useLostFound()
  const { data: events, isLoading: eventsLoading, error: eventsError, refetch: refetchEvents } = useEvents()

  /* Lost pets are the most urgent thing in Community, so the ones still
     missing sit at the top of the Feed, and the tab carries a count. No count
     at all until the list has loaded cleanly — never a "0" that is really a
     failure. */
  const lostNow = useMemo(() => lostFound.filter((i) => i.type === "lost"), [lostFound])
  const lostFoundCount = !lostFoundLoading && !lostFoundError && lostFound.length > 0 ? lostFound.length : undefined

  const [activeTab, setActiveTab] = useState<FeedTab>(
    initialTab === "lost" || initialTab === "events" ? initialTab : "feed",
  )
  const [query, setQuery] = useState("")
  const [busyId, setBusyId] = useState<string | null>(null)

  const [composerOpen, setComposerOpen] = useState(false)
  const [composerContent, setComposerContent] = useState("")
  const [composerCategory, setComposerCategory] = useState("General")
  const [composerImage, setComposerImage] = useState<File | null>(null)
  const [posting, setPosting] = useState(false)

  const [commentsFor, setCommentsFor] = useState<string | null>(null)
  const [comments, setComments] = useState<PostComment[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  /* Comments taken out of view while their Undo window runs. */
  const [hiddenComments, setHiddenComments] = useState<string[]>([])
  const [newComment, setNewComment] = useState("")
  const [commenting, setCommenting] = useState(false)

  const [menuFor, setMenuFor] = useState<CommunityPost | null>(null)

  const [lfOpen, setLfOpen] = useState(false)
  const [lfBusy, setLfBusy] = useState(false)
  const [lfKind, setLfKind] = useState<"lost" | "found">("lost")
  const [lfName, setLfName] = useState("")
  const [lfSpecies, setLfSpecies] = useState<Species>("dog")
  const [lfBreed, setLfBreed] = useState("")
  const [lfColor, setLfColor] = useState("")
  const [lfLastSeen, setLfLastSeen] = useState("")
  const [lfReward, setLfReward] = useState("")
  const [lfImage, setLfImage] = useState<File | null>(null)

  const [evOpen, setEvOpen] = useState(false)
  const [evBusy, setEvBusy] = useState(false)
  const [evTitle, setEvTitle] = useState("")
  const [evCategory, setEvCategory] = useState("Social")
  const [evStartsAt, setEvStartsAt] = useState("")
  const [evLocation, setEvLocation] = useState("")
  const [evCap, setEvCap] = useState("")

  /* The search box, finally real. A client-side filter over the LOADED list of
   * the open tab — nothing is refetched, so it is instant and it never shows a
   * neighbour a row RLS would not have handed them. */
  const needle = query.trim().toLowerCase()
  const shownPosts = useMemo(
    () =>
      needle
        ? posts.filter(
            (p) =>
              p.content.toLowerCase().includes(needle) ||
              p.author.toLowerCase().includes(needle) ||
              p.category.toLowerCase().includes(needle),
          )
        : posts,
    [posts, needle],
  )
  const shownLostFound = useMemo(
    () =>
      needle
        ? lostFound.filter((i) =>
            [i.petName, i.breed, i.color, i.lastSeen].some((f) => (f ?? "").toLowerCase().includes(needle)),
          )
        : lostFound,
    [lostFound, needle],
  )
  const shownEvents = useMemo(
    () =>
      needle
        ? events.filter((e) =>
            [e.title, e.location, e.category].some((f) => (f ?? "").toLowerCase().includes(needle)),
          )
        : events,
    [events, needle],
  )

  const toggleLike = async (postId: string, liked: boolean) => {
    if (busyId) return
    setBusyId(postId)
    const { error } = await togglePostLike(postId, liked)
    setBusyId(null)
    if (error) return toast.error("Couldn't update like", { description: error })
    refetchPosts()
  }

  const handleCreatePost = async () => {
    if (!composerContent.trim()) return
    setPosting(true)
    const { error } = await createCommunityPost({
      content: composerContent.trim(),
      category: composerCategory,
      imageFile: composerImage ?? undefined,
    })
    setPosting(false)
    if (error) return toast.error("Couldn't post", { description: error })
    toast.success("Posted to your building")
    setComposerContent("")
    setComposerImage(null)
    setComposerCategory("General")
    setComposerOpen(false)
    refetchPosts()
  }

  const openComments = async (postId: string) => {
    setCommentsFor(postId)
    setCommentsLoading(true)
    const rows = await fetchPostComments(postId)
    setComments(rows)
    setCommentsLoading(false)
  }

  const handleAddComment = async () => {
    if (!commentsFor || !newComment.trim()) return
    setCommenting(true)
    const { error } = await addPostComment(commentsFor, newComment.trim())
    setCommenting(false)
    if (error) return toast.error("Couldn't add comment", { description: error })
    setNewComment("")
    setComments(await fetchPostComments(commentsFor))
    refetchPosts()
  }

  /* The comment leaves the list at once and is only deleted when the Undo
     window runs out, so a mis-tap costs nothing. Closing the sheet inside the
     window still deletes it. */
  const handleDeleteComment = (id: string) => {
    undoable("Comment removed", {
      hide: () => setHiddenComments((h) => [...h, id]),
      restore: () => setHiddenComments((h) => h.filter((x) => x !== id)),
      commit: async () => {
        const result = await deletePostComment(id)
        if (!result.error) refetchPosts()
        return result.error ? { error: `Couldn't remove that comment. ${result.error}` } : result
      },
    })
  }

  const handlePin = async (post: CommunityPost) => {
    if (busyId) return
    setBusyId(post.id)
    const { error } = await pinPost(post.id, !post.isPinned)
    setBusyId(null)
    if (error) return toast.error("Couldn't pin that post", { description: error })
    toast.success(post.isPinned ? "Unpinned" : "Pinned to the top of the feed")
    refetchPosts()
  }

  const handleRemovePost = async (post: CommunityPost) => {
    setMenuFor(null)
    const mine = !!post.authorId && post.authorId === user?.id
    const { error } = await removePost(post.id, { mine })
    if (error) return toast.error("Couldn't remove that post", { description: error })
    toast.success("Post removed")
    refetchPosts()
  }

  const handleRsvp = async (event: CommunityEvent) => {
    if (busyId) return
    setBusyId(event.id)
    const { error } = await rsvpToEvent(event.id, !event.going)
    setBusyId(null)
    if (error) return toast.error("Couldn't update your RSVP", { description: error })
    refetchEvents()
  }

  const handlePublish = async (event: CommunityEvent) => {
    if (busyId) return
    setBusyId(event.id)
    const { error } = await publishEvent(event.id)
    setBusyId(null)
    if (error) return toast.error("Couldn't announce that event", { description: error })
    toast.success("Announced to the building")
  }

  const visibleComments = comments.filter((c) => !hiddenComments.includes(c.id))

  const lfReady = canPostLostFound({ kind: lfKind, name: lfName, lastSeen: lfLastSeen })

  const handleReportLostFound = async () => {
    if (!lfReady) return
    setLfBusy(true)
    const cents = lfReward.trim() ? Math.round(Number(lfReward) * 100) : null
    const { error } = await reportLostFound({
      kind: lfKind,
      petName: lfName.trim() || undefined,
      species: lfSpecies,
      breed: lfBreed.trim() || undefined,
      color: lfColor.trim() || undefined,
      lastSeen: lfLastSeen.trim() || undefined,
      rewardCents: cents && cents > 0 ? cents : null,
      imageFile: lfImage ?? undefined,
    })
    setLfBusy(false)
    if (error) return toast.error("Couldn't post that report", { description: error })
    toast.success("Your neighbours have been notified")
    setLfOpen(false)
    setLfName("")
    setLfBreed("")
    setLfColor("")
    setLfLastSeen("")
    setLfReward("")
    setLfImage(null)
    refetchLostFound()
  }

  const handleResolve = async (item: LostFoundItem) => {
    if (busyId) return
    setBusyId(item.id)
    const { error } = await resolveLostFound(item.id)
    setBusyId(null)
    if (error) return toast.error("Couldn't resolve that report", { description: error })
    toast.success("Marked resolved")
    refetchLostFound()
  }

  /* navigator.share with a clipboard fallback, both guarded by
   * `typeof navigator !== "undefined"` — the pattern onboarding-flow.tsx
   * already uses. NO `url` IS PASSED: there is no public page for a lost pet,
   * and a signed storage URL carries the object path — including an auth uid —
   * verbatim. */
  const handleShareLostFound = async (item: LostFoundItem) => {
    /* THE WHOLE OBJECT comes from the tested function, `title` included. It
     * used to be `{ title: item.petName ?? "Pet10x", text }` — the text was
     * asserted and the title was not, so half the payload left the app past
     * the security test rather than through it. */
    const payload = lostFoundSharePayload({
      type: item.type,
      petName: item.petName,
      species: item.species,
      breed: item.breed,
      color: item.color,
      lastSeen: item.lastSeen,
      buildingName: item.buildingName,
      rewardCents: item.rewardCents,
    })
    const { text } = payload
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share(payload)
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text)
        toast.success("Copied", { description: "Paste it wherever it will reach people." })
      } else {
        toast.error("Sharing isn't available on this device")
      }
    } catch {
      /* the person dismissed the share sheet */
    }
  }

  const handleCreateEvent = async () => {
    if (!evTitle.trim() || !evStartsAt) return
    setEvBusy(true)
    const cap = evCap.trim() ? Number(evCap) : null
    const { error } = await createEvent({
      title: evTitle.trim(),
      category: evCategory,
      /* `datetime-local` gives a zoneless "2026-06-27T18:00". new Date() reads
       * that as LOCAL time, which is what the organiser typed, and toISOString
       * converts it to the instant the timestamptz column wants. */
      startsAt: new Date(evStartsAt).toISOString(),
      location: evLocation.trim() || null,
      maxAttendees: cap && cap > 0 ? Math.round(cap) : null,
    })
    setEvBusy(false)
    if (error) return toast.error("Couldn't create that event", { description: error })
    toast.success("Event added to the calendar")
    setEvOpen(false)
    setEvTitle("")
    setEvLocation("")
    setEvCap("")
    setEvStartsAt("")
    refetchEvents()
  }

  const composerTitle = managesThis ? "Post an announcement" : "New post"

  /* One create button, in the header, and it follows the tab. The tabs used to
     add a second (and on Lost & Found a third) button for much the same thing. */
  const openComposer = (category = "General") => {
    setComposerCategory(category)
    setComposerOpen(true)
  }
  const openLostFound = (kind: "lost" | "found") => {
    setLfKind(kind)
    setLfOpen(true)
  }
  const createAction =
    activeTab === "lost"
      ? { label: "Report lost or found", onClick: () => openLostFound("lost") }
      : activeTab === "events"
        ? { label: "Suggest an event", onClick: () => setEvOpen(true) }
        : { label: "New post", onClick: () => openComposer() }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <IOSNavBar
        title="Community"
        largeTitle={false}
        rightAction={
          <Button variant="secondary" size="sm" onClick={createAction.onClick}>
            <Plus className="h-3.5 w-3.5" /> {createAction.label}
          </Button>
        }
      />

      <div className="sticky top-16 z-30 bg-background px-4 pb-4">
        <SegmentedTabs
          label="Community"
          active={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "feed", label: "Feed" },
            { id: "lost", label: "Lost & Found", count: lostFoundCount },
            { id: "events", label: "Events" },
          ]}
        />

        <div className="mt-4 flex h-12 items-center gap-2.5 rounded-full border border-input bg-card px-4 focus-within:border-foreground">
          <Search className="h-4 w-4 flex-shrink-0 text-foreground" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search community..."
            aria-label="Search the community"
            className="min-w-0 flex-1 bg-transparent text-body text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear search" className="-mr-2 flex h-9 w-9 flex-shrink-0 items-center justify-center">
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      <main className="ios-scroll flex-1 px-4 pb-24">
        {/* Feed Tab */}
        {activeTab === "feed" && (
          <div className="max-w-2xl">
            {!needle && lostNow.length > 0 && (
              <section aria-label="Lost near you" className="mb-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h2 className="text-title text-foreground">Lost near you</h2>
                  <Button variant="link" size="sm" onClick={() => setActiveTab("lost")}>
                    See all
                  </Button>
                </div>
                <ul className="flex flex-col gap-2">
                  {lostNow.slice(0, 3).map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setActiveTab("lost")}
                        className="flex min-h-11 w-full items-center gap-3 rounded-lg card-interactive p-3 text-left"
                      >
                        <span className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt=""
                              fill
                              sizes="48px"
                              className="object-cover"
                              unoptimized={!canOptimize(item.image)}
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center">
                              <span className="h-2 w-2 rounded-full bg-destructive" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-body font-semibold text-foreground">
                            {item.petName ?? "A pet"}
                          </span>
                          <span className="block truncate text-meta text-muted-foreground">
                            {[item.lastSeen ? `Last seen: ${item.lastSeen}` : null, item.time].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {managesThis && (
              <button
                onClick={() => openComposer("Building")}
                className="mb-4 flex w-full items-center gap-3 rounded-lg card-interactive p-4 text-left"
              >
                <Megaphone className="h-5 w-5 flex-shrink-0 text-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold text-foreground">Post Official Announcement</span>
                  <span className="block text-meta text-muted-foreground">
                    Broadcast to all {scope?.buildingName ?? "building"} residents
                  </span>
                </span>
              </button>
            )}
            {!postsLoading && shownPosts.length === 0 && (
              <EmptyState
                icon={Users}
                title={needle ? "Nothing matches that" : "No posts yet"}
                subtext={
                  needle
                    ? "Try a different word, or clear the search to see the whole feed."
                    : "The community feed is quiet for now. Share an update, a tip, or a hello with your neighbours."
                }
                cta={needle ? undefined : "Be the first to share"}
                onCta={needle ? undefined : () => openComposer()}
              />
            )}
            {shownPosts.map((post) => {
              const mine = !!post.authorId && post.authorId === user?.id
              const canRemove = mine || managesThis
              return (
                /* A neighbour's post sits on the page between hairlines. What
                   the building pins or announces gets the white card. */
                <article
                  key={post.id}
                  className={
                    post.isPinned || post.isOfficial
                      ? "mb-4 rounded-lg border border-border bg-card p-4"
                      : "border-b border-border py-5 last:border-b-0"
                  }
                >
                  {/* items-start: with both a Pin button and a More button here
                      the name can wrap, and an avatar centred against two lines
                      reads as a misalignment. */}
                  <div className="flex items-start gap-3">
                    {post.isOfficial ? (
                      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-muted">
                        <Megaphone className="h-5 w-5 text-foreground" />
                      </span>
                    ) : (
                      <InitialAvatar name={post.author} src={post.avatar} />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-body font-semibold text-foreground">{post.author}</p>
                      <p className="text-meta text-muted-foreground">
                        {[post.time, post.category, post.isOfficial ? "Official" : null, post.isPinned ? "Pinned" : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    {managesThis && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handlePin(post)}
                        disabled={busyId === post.id}
                        className="flex-shrink-0"
                      >
                        {post.isPinned ? "Unpin" : "Pin"}
                      </Button>
                    )}
                    {/* Not rendered at all when the viewer can do nothing to
                        this post. A menu whose only state is "you may not" is
                        the toast this replaced, with extra steps. */}
                    {canRemove && (
                      <button
                        onClick={() => setMenuFor(post)}
                        className="-mr-2 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full hover:bg-muted"
                        aria-label={`More options for ${post.author}'s post`}
                      >
                        <MoreHorizontal className="h-5 w-5 text-foreground" />
                      </button>
                    )}
                  </div>
                  {/* break-words, and not decoration: one long unbroken token
                      would put a resident's text out of view. */}
                  <p className="mt-3 whitespace-pre-wrap break-words text-body text-foreground">
                    {post.content}
                  </p>
                  {post.image && (
                    <div className="relative mt-3 aspect-[3/2] w-full overflow-hidden rounded-lg bg-muted">
                      <Image src={post.image} alt="" fill sizes="(max-width: 640px) 100vw, 672px" className="object-cover" unoptimized={!canOptimize(post.image)} />
                    </div>
                  )}
                  <div className="-mb-2 mt-1 flex items-center gap-5">
                    <button
                      onClick={() => toggleLike(post.id, post.liked)}
                      disabled={busyId === post.id}
                      className="flex min-h-11 items-center gap-2 disabled:opacity-60"
                      aria-label={post.liked ? "Unlike" : "Like"}
                      aria-pressed={post.liked}
                    >
                      <Heart
                        className={`h-5 w-5 transition-colors ${post.liked ? "fill-destructive text-destructive" : "text-foreground"}`}
                      />
                      <span className="text-meta tabular-nums text-foreground">{post.likes}</span>
                    </button>
                    <button
                      onClick={() => openComments(post.id)}
                      className="flex min-h-11 items-center gap-2"
                      aria-label={`Comments, ${post.comments}`}
                    >
                      <MessageCircle className="h-5 w-5 text-foreground" />
                      <span className="text-meta tabular-nums text-foreground">{post.comments}</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {/* Lost & Found Tab */}
        {activeTab === "lost" && (
          <div className="flex flex-col gap-4">
            {/* Reporting starts from the header button, which follows the tab.
                The form itself asks "I lost a pet" or "I found a pet". */}
            {lostFoundLoading && <SkeletonRows rows={3} />}
            {!lostFoundLoading && lostFoundError && (
              <LoadError message={lostFoundError} onRetry={refetchLostFound} />
            )}
            {!lostFoundLoading && !lostFoundError && shownLostFound.length === 0 && (
              <EmptyState
                icon={MapPin}
                title={needle ? "Nothing matches that" : "Nothing lost or found"}
                subtext={
                  needle
                    ? "Try a different word, or clear the search."
                    : "No active reports right now. If a pet goes missing or you spot one wandering, post here to reach the whole building fast."
                }
              />
            )}
            <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 empty:hidden">
            {shownLostFound.map((item) => {
              const lost = item.type === "lost"
              return (
                /* Set like the poster you would put by the mailboxes: picture,
                   name, where, when. */
                <article key={item.id} className="overflow-hidden rounded-lg border border-border bg-card">
                  <div className={`relative w-full bg-muted ${item.image ? "aspect-[4/3]" : "h-14"}`}>
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.petName ?? "Pet"}
                        fill
                        sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
                        className="object-cover"
                        unoptimized={!canOptimize(item.image)}
                      />
                    )}
                    <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-meta font-semibold text-foreground">
                      <span className={`h-2 w-2 rounded-full ${lost ? "bg-destructive" : "bg-success"}`} aria-hidden="true" />
                      {lost ? "Lost Pet" : "Found Pet"}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="break-words text-title text-foreground">{item.petName ?? "A pet"}</h3>
                    <p className="break-words text-body text-muted-foreground">
                      {[item.breed, item.color].filter(Boolean).join(" · ") || "No description given"}
                    </p>
                    {item.lastSeen && (
                      <p className="mt-2 break-words text-body text-foreground">
                        {`${lost ? "Last seen" : "Found"}: ${item.lastSeen}`}
                      </p>
                    )}
                    {item.reward && (
                      <p className="mt-1 text-body font-semibold text-foreground">{`Reward: ${item.reward}`}</p>
                    )}
                    <p className="mt-1 text-meta text-muted-foreground">{item.time}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" onClick={() => handleShareLostFound(item)}>
                        <Share2 className="h-4 w-4" /> Share
                      </Button>
                      {(item.mine || managesThis) && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleResolve(item)}
                          disabled={busyId === item.id}
                        >
                          Mark resolved
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
            </div>
          </div>
        )}

        {/* Events Tab */}
        {activeTab === "events" && (
          <div className="max-w-2xl">
            {eventsLoading && <SkeletonRows rows={3} />}
            {!eventsLoading && eventsError && <LoadError message={eventsError} onRetry={refetchEvents} />}
            {!eventsLoading && !eventsError && shownEvents.length === 0 && (
              <EmptyState
                icon={CalendarDays}
                title={needle ? "Nothing matches that" : "No upcoming events"}
                subtext={
                  needle
                    ? "Try a different word, or clear the search."
                    : "Nothing on the calendar yet. Meetups, play dates and building gatherings will show up here once they're scheduled."
                }
              />
            )}
            {shownEvents.map((event) => {
              const when = formatEventDate(event.startsAt)
              const pct = attendancePercent(event.attendees, event.maxAttendees)
              return (
                /* The date first, like a ticket. */
                <article key={event.id} className="flex items-start gap-4 border-b border-border py-5 last:border-b-0">
                  <div className="flex w-14 flex-shrink-0 flex-col items-center rounded-md border border-border bg-card py-2">
                    <span className="text-caption text-muted-foreground">{when.month}</span>
                    <span className="font-headline text-heading font-semibold leading-none text-foreground">{when.date}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words text-title text-foreground">{event.title}</h3>
                        <p className="break-words text-meta text-muted-foreground">
                          {[when.full, event.location].filter(Boolean).join(". ")}
                        </p>
                        {event.category && <p className="text-meta text-muted-foreground">{event.category}</p>}
                      </div>
                      <Button
                        variant={event.going ? "secondary" : "primary"}
                        size="sm"
                        onClick={() => handleRsvp(event)}
                        disabled={busyId === event.id}
                        aria-pressed={event.going}
                        className="flex-shrink-0"
                      >
                        {event.going && <Check className="h-4 w-4" />}
                        {event.going ? "Going" : "RSVP"}
                      </Button>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <span className="text-meta text-foreground">
                        {event.maxAttendees === null
                          ? `${event.attendees} going`
                          : `${event.attendees}/${event.maxAttendees} going`}
                      </span>
                      {/* No bar at all when there is no cap. */}
                      {pct !== null && (
                        <div className="h-1.5 w-24 flex-shrink-0 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-foreground transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      )}
                    </div>
                    {/* The names, not just a number. `rsvps_read` is what makes
                        the count possible and it necessarily discloses WHO, so
                        the disclosure is shown rather than implied. */}
                    {event.attendeeNames.length > 0 && (
                      <p className="mt-1 break-words text-caption text-muted-foreground">{event.attendeeNames.join(", ")}</p>
                    )}
                    {managesThis && (
                      <button
                        onClick={() => handlePublish(event)}
                        disabled={busyId === event.id}
                        className="mt-1 flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4 disabled:opacity-50"
                      >
                        Announce to the building
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>

      {composerOpen && (
        <Sheet title={composerTitle} onClose={() => setComposerOpen(false)} busy={posting}>
          {/* The words first, then what kind of post it is. */}
          <label className="block text-meta font-semibold text-foreground" htmlFor="post-content">
            What&apos;s happening?
          </label>
          <textarea
            id="post-content"
            value={composerContent}
            onChange={(e) => setComposerContent(e.target.value)}
            placeholder="Share an update, a tip, or a hello with your neighbours..."
            rows={4}
            /* Matches community_posts_content_len (20260826000006). Every other
             * field on this screen was bounded and these two were not; the
             * database now refuses over the bound rather than truncating, the
             * same call report_lost_found makes, so the maxLength is a courtesy
             * that keeps a person from typing past a refusal — not the defence. */
            maxLength={5000}
            className={`${FIELD} resize-none`}
          />
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="post-category">
            Category
          </label>
          <select
            id="post-category"
            value={composerCategory}
            onChange={(e) => setComposerCategory(e.target.value)}
            className={FIELD}
          >
            {POST_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="post-photo">
            Photo (optional)
          </label>
          <input
            id="post-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            onChange={(e) => setComposerImage(e.target.files?.[0] ?? null)}
            className="mt-1 w-full text-meta text-muted-foreground"
          />
          <div className="mt-5 flex gap-2">
            <Button
              variant="secondary"
              onClick={() => setComposerOpen(false)}
              disabled={posting}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreatePost}
              disabled={posting || !composerContent.trim()}
              className="flex-1"
            >
              {posting && <Loader2 className="h-4 w-4 animate-spin" />} Post
            </Button>
          </div>
        </Sheet>
      )}

      {lfOpen && (
        <Sheet title="Report a pet" onClose={() => setLfOpen(false)} busy={lfBusy}>
          <div className="flex rounded-full border border-border bg-background p-1">
            {(["lost", "found"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setLfKind(k)}
                className={`flex-1 rounded-full py-2 text-meta font-semibold ${
                  lfKind === k ? "bg-foreground text-background" : "text-muted-foreground"
                }`}
              >
                {k === "lost" ? "I lost a pet" : "I found a pet"}
              </button>
            ))}
          </div>
          {/* What a neighbour needs first: a picture, then where, then what
              kind of animal. The name comes after — whoever finds a stray
              rarely knows it — and the rest waits under "More details". */}
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="lf-photo">
            Photo (optional)
          </label>
          <input
            id="lf-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            onChange={(e) => setLfImage(e.target.files?.[0] ?? null)}
            className="mt-1 w-full text-meta text-muted-foreground"
          />
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="lf-seen">
            {lfKind === "lost" ? "Last seen" : "Where you found them"}
          </label>
          <textarea
            id="lf-seen"
            value={lfLastSeen}
            onChange={(e) => setLfLastSeen(e.target.value)}
            maxLength={500}
            rows={2}
            className={`${FIELD} resize-none`}
          />
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="lf-species">
            Species
          </label>
          <select
            id="lf-species"
            value={lfSpecies}
            onChange={(e) => setLfSpecies(e.target.value as Species)}
            className={FIELD}
          >
            {(["dog", "cat", "bird", "small_mammal", "fish", "reptile", "other"] as Species[]).map((s) => (
              <option key={s} value={s}>
                {s === "small_mammal" ? "Small mammal" : s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="lf-name">
            {lfKind === "lost" ? "Pet name" : "Name, if known"}
          </label>
          <input id="lf-name" value={lfName} onChange={(e) => setLfName(e.target.value)} maxLength={80} className={FIELD} />
          <details className="mt-4 rounded-md border border-border px-3.5 py-2">
            <summary className="flex min-h-11 cursor-pointer items-center text-meta font-semibold text-foreground">
              More details
            </summary>
            <div className="pb-2">
              <label className="mt-2 block text-meta font-semibold text-foreground" htmlFor="lf-breed">
                Breed
              </label>
              <input id="lf-breed" value={lfBreed} onChange={(e) => setLfBreed(e.target.value)} maxLength={80} className={FIELD} />
              <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="lf-color">
                Colour
              </label>
              <input id="lf-color" value={lfColor} onChange={(e) => setLfColor(e.target.value)} maxLength={40} className={FIELD} />
              {lfKind === "lost" && (
                <>
                  <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="lf-reward">
                    Reward in dollars (optional)
                  </label>
                  <input
                    id="lf-reward"
                    type="number"
                    min="0"
                    step="1"
                    value={lfReward}
                    onChange={(e) => setLfReward(e.target.value)}
                    className={FIELD}
                  />
                </>
              )}
            </div>
          </details>
          <p className="mt-4 text-meta text-muted-foreground">
            Everyone in your building gets a notification. You can post up to three reports a day.
          </p>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" onClick={() => setLfOpen(false)} disabled={lfBusy} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleReportLostFound} disabled={lfBusy || !lfReady} className="flex-1">
              {lfBusy && <Loader2 className="h-4 w-4 animate-spin" />} Post report
            </Button>
          </div>
        </Sheet>
      )}

      {evOpen && (
        <Sheet title="Suggest an event" onClose={() => setEvOpen(false)} busy={evBusy}>
          <label className="block text-meta font-semibold text-foreground" htmlFor="ev-title">
            Title
          </label>
          <input id="ev-title" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} maxLength={120} className={FIELD} />
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="ev-category">
            Category
          </label>
          <select id="ev-category" value={evCategory} onChange={(e) => setEvCategory(e.target.value)} className={FIELD}>
            {POST_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="ev-when">
            Starts
          </label>
          <input
            id="ev-when"
            type="datetime-local"
            value={evStartsAt}
            onChange={(e) => setEvStartsAt(e.target.value)}
            className={FIELD}
          />
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="ev-where">
            Location
          </label>
          <input id="ev-where" value={evLocation} onChange={(e) => setEvLocation(e.target.value)} maxLength={120} className={FIELD} />
          <label className="mt-4 block text-meta font-semibold text-foreground" htmlFor="ev-cap">
            Maximum attendees (optional)
          </label>
          <input
            id="ev-cap"
            type="number"
            min="1"
            step="1"
            value={evCap}
            onChange={(e) => setEvCap(e.target.value)}
            className={FIELD}
          />
          <p className="mt-4 text-meta text-muted-foreground">
            {managesThis
              ? "It appears in the Events tab straight away. Use Announce to notify every resident."
              : "It appears in the Events tab for everyone in your building. Your building manager can announce it to everyone's notifications."}
          </p>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" onClick={() => setEvOpen(false)} disabled={evBusy} className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleCreateEvent}
              disabled={evBusy || !evTitle.trim() || !evStartsAt}
              className="flex-1"
            >
              {evBusy && <Loader2 className="h-4 w-4 animate-spin" />} Add event
            </Button>
          </div>
        </Sheet>
      )}

      {menuFor && (
        <Sheet title="Post options" onClose={() => setMenuFor(null)}>
          <button
            onClick={() => handleRemovePost(menuFor)}
            className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left text-body font-medium text-foreground"
          >
            <Trash2 className="h-5 w-5 text-destructive" />
            {menuFor.authorId === user?.id ? "Remove my post" : "Remove this post"}
          </button>
          <p className="mt-1 px-2 text-meta text-muted-foreground">
            {menuFor.authorId === user?.id
              ? "It disappears from the feed. Comments and reactions go with it."
              : "Removing a neighbour's post is recorded in the building's audit log, with your name on it."}
          </p>
        </Sheet>
      )}

      {commentsFor && (
        <DialogLayer
          open
          onOpenChange={(next) => {
            if (!next) setCommentsFor(null)
          }}
          overlayClassName="flex items-end justify-center bg-black/40 sm:items-center sm:px-6"
          className="flex max-h-[70vh] w-full max-w-sm flex-col rounded-t-lg bg-card sm:rounded-lg"
        >
              <div className="flex items-center justify-between border-b border-border py-2 pl-4 pr-2">
                <DialogTitle className="text-title font-semibold leading-normal text-foreground">Comments</DialogTitle>
                <button
                  onClick={() => setCommentsFor(null)}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-muted"
                  aria-label="Close"
                >
                  <X className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </button>
              </div>
              <div className="ios-scroll flex-1 overflow-y-auto p-4">
                {commentsLoading && (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                )}
                {!commentsLoading && visibleComments.length === 0 && (
                  <p className="py-6 text-center text-meta text-muted-foreground">
                    No comments yet — say something!
                  </p>
                )}
                <div className="flex flex-col gap-4">
                  {visibleComments.map((c) => (
                    <div key={c.id} className="flex gap-2.5">
                      <InitialAvatar name={c.author} src={c.avatar} size={32} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-meta font-semibold text-foreground break-words">{c.author}</span>
                          <span className="text-caption text-muted-foreground">{c.time}</span>
                          {(c.authorId === user?.id || managesThis) && (
                            <button
                              onClick={() => handleDeleteComment(c.id)}
                              className="-my-3 -mr-2 ml-auto flex min-h-11 min-w-11 flex-shrink-0 items-center justify-center rounded-full hover:bg-muted"
                              aria-label={`Remove ${c.author}'s comment`}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                            </button>
                          )}
                        </div>
                        <p className="mt-0.5 whitespace-pre-wrap break-words text-body text-foreground">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                  placeholder="Add a comment..."
                  aria-label="Add a comment"
                  /* Matches post_comments_content_len (20260826000006). */
                  maxLength={1000}
                  className="min-w-0 flex-1 rounded-full border border-input bg-card px-3.5 py-2 text-body focus:border-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                />
                <button
                  onClick={handleAddComment}
                  disabled={commenting || !newComment.trim()}
                  className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary disabled:opacity-60"
                  aria-label="Send comment"
                >
                  {commenting ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary-foreground" />
                  ) : (
                    <Send className="h-4 w-4 text-primary-foreground" />
                  )}
                </button>
              </div>
        </DialogLayer>
      )}
    </div>
  )
}
