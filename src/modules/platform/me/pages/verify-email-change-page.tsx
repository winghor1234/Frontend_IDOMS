import { Link } from '@tanstack/react-router'
import {
  CheckCircle2,
  Clock,
  Loader2,
  MailX,
  TriangleAlert,
  XCircle,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { ApiError } from '@/core/api/api-error'
import { endpoints } from '@/core/api/endpoints'
import { authStore } from '@/core/auth/auth-store'
import { tokenStorage } from '@/core/auth/token'
import { postSensitive } from '@/modules/platform/me/api/me-request'
import type { EmailChangeVerified } from '@/modules/platform/me/api/types'
import { BrandMark } from '@/shared/components/brand/brand-mark'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'

type VerifyState =
  | { kind: 'loading' }
  | { kind: 'success'; email: string }
  | { kind: 'expired' }
  | { kind: 'used' }
  | { kind: 'taken' }
  | { kind: 'invalid' }
  | { kind: 'missing' }

function resolveErrorState(e: unknown): VerifyState {
  if (ApiError.isApiError(e)) {
    if (e.status === 409) return { kind: 'taken' }
    const hint = `${e.code ?? ''} ${e.errorDetail}`.toLowerCase()
    if (e.status === 400) {
      if (hint.includes('used') || hint.includes('claimed'))
        return { kind: 'used' }
      if (hint.includes('expired')) return { kind: 'expired' }
      return { kind: 'invalid' }
    }
  }
  return { kind: 'invalid' }
}

export function VerifyEmailChangePage({ token }: { token?: string }) {
  const [state, setState] = useState<VerifyState>(
    token ? { kind: 'loading' } : { kind: 'missing' }
  )
  // Guard against StrictMode's double-invoke consuming the one-time token twice.
  const startedRef = useRef(false)

  useEffect(() => {
    if (!token || startedRef.current) return
    startedRef.current = true
    ;(async () => {
      try {
        const res = await postSensitive<EmailChangeVerified>(
          endpoints.me.emailChangeVerify,
          { token }
        )
        setState({ kind: 'success', email: res.email })
        // The server just revoked EVERY session, including this device's if it was
        // signed in — clear local tokens rather than refreshing /me, which would only
        // 401 and risk the guest guard bouncing the redirect below back into the app.
        if (tokenStorage.getAccessToken()) {
          authStore.getState().logout()
        }
      } catch (e) {
        setState(resolveErrorState(e))
      }
    })()
  }, [token])

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <BrandMark className="size-10" />
        </div>
        <StateCard state={state} />
      </div>
    </div>
  )
}

function StateCard({ state }: { state: VerifyState }) {
  const view = VIEWS[state.kind]
  const email = state.kind === 'success' ? state.email : undefined
  return (
    <Card>
      <CardHeader className="items-center text-center">
        <div className={view.tint}>{view.icon}</div>
        <CardTitle>{view.title}</CardTitle>
        <CardDescription>{view.description(email)}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-2">
        {state.kind !== 'loading' && (
          <Button asChild className="w-full">
            <Link to="/login">Continue to sign in</Link>
          </Button>
        )}
        {(state.kind === 'expired' ||
          state.kind === 'invalid' ||
          state.kind === 'used') && (
          <p className="text-center text-xs text-muted-foreground">
            You can start a new email change from your account settings.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

type ViewDef = {
  icon: ReactNode
  tint: string
  title: string
  description: (email?: string) => string
}

const iconClass = 'h-8 w-8'

const VIEWS: Record<VerifyState['kind'], ViewDef> = {
  loading: {
    icon: <Loader2 className={`${iconClass} animate-spin`} />,
    tint: 'text-muted-foreground',
    title: 'Confirming your email…',
    description: () => 'Hang tight while we verify the link.',
  },
  success: {
    icon: <CheckCircle2 className={iconClass} />,
    tint: 'text-success',
    title: 'Email confirmed',
    description: (email) =>
      email
        ? `Your sign-in email is now ${email}.`
        : 'Your email address has been updated.',
  },
  expired: {
    icon: <Clock className={iconClass} />,
    tint: 'text-warning',
    title: 'This link has expired',
    description: () =>
      'Confirmation links are only valid for a short time. Request a new one.',
  },
  used: {
    icon: <MailX className={iconClass} />,
    tint: 'text-muted-foreground',
    title: 'This link was already used',
    description: () => 'This email change has already been confirmed.',
  },
  taken: {
    icon: <TriangleAlert className={iconClass} />,
    tint: 'text-destructive',
    title: 'Address no longer available',
    description: () =>
      'That email address has since been claimed by another account.',
  },
  invalid: {
    icon: <XCircle className={iconClass} />,
    tint: 'text-destructive',
    title: 'Invalid confirmation link',
    description: () => "We couldn't verify this link. It may be malformed.",
  },
  missing: {
    icon: <XCircle className={iconClass} />,
    tint: 'text-destructive',
    title: 'Missing confirmation token',
    description: () =>
      'This page needs a confirmation link from your email to continue.',
  },
}
