"use client"

import { useEffect, useState } from "react"
import { PasswordField } from "@/components/ui/password-field"
import { AUTH_LABEL, AuthHeader, AuthShell } from "@/components/auth/auth-shell"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { AuthProvider, useAuth } from "@/lib/auth-context"
import { Toaster } from "@/components/ui/sonner"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/error-text"
import { InfoText } from "@/components/ui/info-text"
import { Loader2 } from "lucide-react"

export default function ManagerPage() {
  return (
    <AuthProvider>
      <Gate />
      <Toaster position="top-center" />
    </AuthProvider>
  )
}

function Gate() {
  const { isAuthenticated, isLoading } = useAuth()
  useEffect(() => {
    // A hard navigation, not router.replace: this page's own "Pet owner?
    // Sign in here" link (below) prefetches /app while signed out, and the
    // client Router Cache then serves that stale unauthenticated redirect
    // back to /login forever after a real sign-in — only a full page load
    // re-hits the server/middleware with the now-valid session.
    if (isAuthenticated) window.location.href = "/app"
  }, [isAuthenticated])

  if (isLoading || isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }
  return <ManagerLogin />
}

function ManagerLogin() {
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
      <AuthHeader title="Building Manager" sub="Sign in to manage your building" />
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
          className="flex flex-col gap-5"
        >
          <div>
<label htmlFor="manager-email" className={AUTH_LABEL}>
              Email
            </label>
<Input
              id="manager-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoCapitalize="none"
            />
</div>
          <div>
<label htmlFor="manager-password" className={AUTH_LABEL}>
            Password
          </label>
<PasswordField id="manager-password" value={password} onChange={setPassword} autoComplete="current-password" />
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
      <p className="mt-7 text-meta text-muted-foreground">
        Managers are added by invitation. Ask your Pet10x admin if you don&apos;t have an account.
      </p>
      <div className="mt-4 flex flex-col items-start border-t border-border pt-3">
        <Link
          href="/strata-portal"
          className="flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4"
        >
          Manage multiple buildings? Open the Strata Portal
        </Link>
        <Link href="/app" className="flex min-h-11 items-center text-meta font-semibold text-foreground underline underline-offset-4">
          Pet owner? Sign in here
        </Link>
      </div>
    </AuthShell>
  )
}
