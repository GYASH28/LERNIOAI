'use client'

import { useAuthHydrated } from '@/components/auth/use-auth-hydrated'

import Link from 'next/link'
import { useEffect, useState, useRef } from 'react'
import { signIn } from 'next-auth/react'
import type { FormEvent } from 'react'
import { LockKeyhole, LogIn, Mail } from 'lucide-react'
import {
  AuthShell,
  authInputClass,
  authPrimaryButtonClass,
} from '@/components/auth/auth-shell'
import { confirmBrowserSession } from '@/lib/auth-browser-session'
import { credentialSignInError, signInRouteError } from '@/lib/auth-feedback'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { safeCallbackPath } from '@/lib/auth-policy'

function routeNotice(verified: string | null, error: string | null) {
  if (verified === 'true') {
    return { status: 'Email verified. You can sign in now.', error: null }
  }
  if (verified === 'false') {
    const message =
      error === 'missing_token'
        ? 'The verification link is missing its token.'
        : error === 'server_error'
          ? 'We could not verify that email. Try the link again.'
          : 'The verification link is invalid or expired.'
    return { status: null, error: message }
  }
  if (!error) return { status: null, error: null }
  return {
    status: null,
    error: signInRouteError(error),
  }
}

export default function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState('')
  const hydrated = useAuthHydrated()
  const pending = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<{ status: string | null; error: string | null }>({ status: null, error: null })

  // Read URL params after mount (not useSearchParams to avoid Suspense).
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const verified = params.get('verified')
      const routeError = params.get('error')
      setNotice(routeNotice(verified, routeError))
    } catch {}
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!hydrated || pending.current) return
    const fields = new FormData(event.currentTarget)
    const submittedEmail = String(fields.get('email') ?? '').trim()
    const submittedPassword = String(fields.get('password') ?? '')
    pending.current = true
    setSubmitting(true)
    setError(null)
    setStatusMessage('Checking your account...')

    try {
      const params = new URLSearchParams(window.location.search)
      const callbackPath = safeCallbackPath(
        params.get('callbackUrl'),
        '/dashboard',
        window.location.origin,
      )
      const callbackUrl = new URL(callbackPath, window.location.origin).toString()

      const result = await signIn('credentials', {
        email: submittedEmail,
        password: submittedPassword,
        redirect: false,
        callbackUrl,
      })

      const signInFailure = credentialSignInError(result)
      if (signInFailure) {
        setError(signInFailure)
        return
      }

      // Do not trust result.url here. NextAuth builds that absolute URL from
      // NEXTAUTH_URL, and a stale deployment hostname previously sent students
      // to a dead Vercel domain after a successful password check.
      const verifiedSession = await confirmBrowserSession(submittedEmail)
      if (!verifiedSession) {
        setError('The session could not be confirmed on this browser. Check your connection and try again.')
        return
      }

      const role = verifiedSession.role
      const roleRedirects: Record<string, string> = {
        admin: '/admin',
        cr: '/cr',
      }

      window.location.assign(roleRedirects[role] || callbackPath)
    } catch {
      setError('Sign in failed. Please try again.')
    } finally {
      pending.current = false
      setSubmitting(false)
      setStatusMessage('')
    }
  }

  const visibleError = error ?? notice.error
  const visibleStatus = statusMessage || notice.status

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to Lernio"
      description="Use your student profile or invited campus role."
      backHref="/"
      backLabel="Intro"
    >
      <form method="post" onSubmit={submit} className="space-y-4" aria-busy={!hydrated || submitting}>
        <fieldset disabled={!hydrated || submitting} className="space-y-4">
        <label className="block">
          <Label htmlFor="email" className="text-sm font-semibold text-foreground">
            Email
          </Label>
          <span className="relative mt-2 block">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="student@lernio.ai"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              className={`${authInputClass} pl-10`}
            />
          </span>
        </label>

        <div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="password" className="text-sm font-semibold text-foreground">
              Password
            </Label>
            <Link href="/forgot-password" className="text-xs font-bold text-primary transition hover:text-foreground">
              Forgot password?
            </Link>
          </div>
          <span className="relative mt-2 block">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              type="password"
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              autoComplete="current-password"
              required
              className={`${authInputClass} pl-10`}
            />
          </span>
        </div>

        {visibleError ? (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
            {visibleError}
          </p>
        ) : null}

        {visibleStatus ? (
          <p role="status" className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
            {visibleStatus}
          </p>
        ) : null}

        <Button type="submit" className={`w-full ${authPrimaryButtonClass}`} disabled={!hydrated || submitting}>
          <LogIn className="h-4 w-4" />
          {submitting ? 'Signing in...' : 'Sign in'}
        </Button>
        </fieldset>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Lernio?{' '}
        <Link href="/sign-up" className="font-bold text-primary hover:text-foreground">
          Create a profile
        </Link>
      </p>
    </AuthShell>
  )
}
