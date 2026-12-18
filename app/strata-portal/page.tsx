"use client"

import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/error-text"
import { InfoText } from "@/components/ui/info-text"
import { useState } from "react"
import { PasswordField } from "@/components/ui/password-field"
import { PortalShell } from "@/components/portal-shell"
import { AUTH_LABEL, AuthHeader, AuthShell } from "@/components/auth/auth-shell"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { AuthProvider, useAuth } from "@/lib/auth-context"
import { PersonaSwitcher } from "@/components/persona-switcher"
import { canAccessRoute } from "@/lib/rbac"
import { Toaster } from "@/components/ui/sonner"
import { StrataProvider, BuildingSwitcher, useStrata } from "@/components/screens/strata/portal-context"
import { queueBadge } from "@/lib/data/strata-scope"
import { PortfolioOverviewScreen } from "@/components/screens/strata/overview-screen"
import { WorkQueueScreen } from "@/components/screens/strata/queue-screen"
import { BuildingsScreen } from "@/components/screens/strata/buildings-screen"
import { BylawsScreen } from "@/components/screens/strata/bylaws-screen"
import { ReportsScreen } from "@/components/screens/strata/reports-screen"
import { TeamScreen } from "@/components/screens/strata/team-screen"
import { Building2, LayoutDashboard, Inbox, Scale, BarChart3, Users, Loader2, Lock, ArrowLeft } from "lucide-react"

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "queue", label: "Queue", icon: Inbox },
  { id: "buildings", label: "Buildings", icon: Building2 },
  { id: "bylaws", label: "Bylaws", icon: Scale },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "team", label: "Team", icon: Users },
] as const

export default function StrataPortalPage() {
  return (
    <AuthProvider>
      <Gate />
      <Toaster position="top-center" />
    </AuthProvider>
  )
}

function Gate() {
  const { user, isLoading, isAuthenticated, signOut } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (!isAuthenticated) return <StrataLogin />
  if (!canAccessRoute("/strata-portal", { role: user?.role ?? null, isSuperAdmin: user?.isSuperAdmin ?? false })) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <Lock className="h-10 w-10 text-muted-foreground" />
        <p className="text-body font-semibold text-foreground">Not authorized</p>
        <p className="max-w-xs text-meta text-muted-foreground">
          The strata portal is for strata councils and managers. Ask your Pet10x admin if you should have access.
        </p>
        <div className="mt-2 flex gap-2">
          <Button asChild variant="secondary">
            <Link href="/app">Go to app</Link>
          </Button>
          <Button variant="secondary" onClick={() => signOut()}>
            Sign out
          </Button>
        </div>
      </div>
    )
  }
  return (
    <StrataProvider>
      <Portal />
    </StrataProvider>
  )
}

function StrataLogin() {
  const { signInWithPassword, resetPassword } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit() {
    setError(null)
    setInfo(null)
    if (!email || !password) return setError("Enter your email and password.")
    setLoading(true)
    const { error: e } = await signInWithPassword(email.trim(), password)
    setLoading(false)
    if (e) setError(e)
  }
  async function forgot() {
    setError(null)
    setInfo(null)
    if (!email.trim()) return setError("Enter your email first, then tap “Forgot password”.")
    const { error: e } = await resetPassword(email.trim())
    if (e) setError(e)
    else setInfo(`Password reset link sent to ${email.trim()}.`)
  }

  return (
    <AuthShell>
      <AuthHeader title="Strata Portal" sub="One login for your whole portfolio" />
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              void submit()
            }}
            className="flex flex-col gap-5"
          >
            <div>
<label htmlFor="strata-email" className={AUTH_LABEL}>
                Email
              </label>
<Input
                id="strata-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                autoCapitalize="none"
              />
</div>
            <div>
<label htmlFor="strata-password" className={AUTH_LABEL}>
              Password
            </label>
<PasswordField id="strata-password" value={password} onChange={setPassword} autoComplete="current-password" />
</div>
            {error && (
              <ErrorText className="text-meta">{error}</ErrorText>
            )}
            {info && (
              <InfoText>{info}</InfoText>
            )}
            <Button type="submit" size="lg" loading={loading} className="mt-1 w-full">
              Sign in
            </Button>
            <button type="button" onClick={forgot} className="-my-2 flex min-h-11 items-center self-start text-meta font-semibold text-foreground underline underline-offset-4">
              Forgot password?
            </button>
          </form>
      <Link href="/app" className="mt-8 flex min-h-11 w-fit items-center gap-2 text-meta font-semibold text-foreground underline underline-offset-4">
        <ArrowLeft className="h-4 w-4" /> Back to the single-building app
      </Link>
    </AuthShell>
  )
}

function Portal() {
  const { user, signOut } = useAuth()
  const { queue, selectedBuildingId } = useStrata()
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("overview")
  // The building open on the Buildings tab, so an Overview row can open it too.
  const [openBuildingId, setOpenBuildingId] = useState<string | null>(null)
  const items = TABS.map((t) => ({
    ...t,
    badge: t.id === "queue" ? queueBadge(queue.items, selectedBuildingId, queue) : undefined,
  }))

  return (
    <PortalShell
      area="Strata"
      items={items}
      phoneTabs={["overview", "queue", "buildings", "reports"]}
      active={tab}
      onSelect={(id) => {
        if (id === "buildings") setOpenBuildingId(null)
        setTab(id as typeof tab)
      }}
      // Council members use the portal as well as managers, so it names the
      // portal rather than calling everyone a manager.
      user={{ name: user?.name, detail: "Strata", avatar: user?.avatar }}
      onSignOut={signOut}
      // Same reason as /admin: a separate shell needs its own way back.
      navFooter={<PersonaSwitcher className="mb-3 w-full" />}
      more={() => <PersonaSwitcher className="w-full" />}
      title={TABS.find((t) => t.id === tab)?.label}
      actions={<BuildingSwitcher />}
    >
      {tab === "overview" && (
        <PortfolioOverviewScreen
          onOpenTab={setTab}
          onOpenBuilding={(id) => {
            setOpenBuildingId(id)
            setTab("buildings")
          }}
        />
      )}
      {tab === "queue" && <WorkQueueScreen />}
      {tab === "buildings" && <BuildingsScreen openId={openBuildingId} onOpen={setOpenBuildingId} />}
      {tab === "bylaws" && <BylawsScreen />}
      {tab === "reports" && <ReportsScreen />}
      {tab === "team" && <TeamScreen />}
    </PortalShell>
  )
}
