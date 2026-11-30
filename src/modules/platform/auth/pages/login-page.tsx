import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { queryClient } from '@/app/providers/query-provider'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { useLogin, useLoginMfa } from '@/core/auth/auth-hooks'
import { rememberedIdentifier } from '@/core/auth/remembered-identifier'
import { BiometricSignIn } from '@/modules/platform/auth/components/biometric-sign-in'
import { LoginHero } from '@/modules/platform/auth/components/login-hero'
import {
  loginErrorMessage,
  mfaErrorMessage,
} from '@/modules/platform/auth/lib/login-error'
import {
  ME_PREFERENCES_KEY,
  type MePreferences,
} from '@/modules/platform/me/api/preferences-queries'
import { BrandMark } from '@/shared/components/brand/brand-mark'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'
import {
  InputBase,
  InputBaseControl,
  InputBaseInput,
} from '@/shared/components/ui/input-base'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/shared/components/ui/input-otp'
import {
  PasswordInput,
  PasswordInputAdornmentToggle,
  PasswordInputInput,
} from '@/shared/components/ui/password-input'

// A username OR an email, so nothing beyond "present": the server tells them apart (a
// username never contains `@`), and a malformed one fails like a wrong password would.
const schema = z.object({
  identifier: z.string().trim().min(1, 'login.errors.identifierRequired'),
  password: z.string().min(1),
})

/** Every seeded demo login shares this password; DEV pre-fills it to save typing. */
const DEV_LOGIN = { identifier: 'admin@demo.test', password: 'Password123' }

type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const login = useLogin()
  const loginMfa = useLoginMfa()

  // Why we are on this screen, when the app bounced here rather than being asked for.
  // Read once: it must survive the user retyping their password, but not a later visit.
  const [signedOut] = useState<'revoked' | 'expired' | null>(() => {
    const value = new URLSearchParams(window.location.search).get('reason')
    return value === 'revoked' || value === 'expired' ? value : null
  })

  // Set once the password step returns a 2FA challenge; swaps the card to code entry.
  const [mfaToken, setMfaToken] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [useRecovery, setUseRecovery] = useState(false)
  /**
   * The sign-in ID that passed the password step, held so the code step can record it once
   * the sign-in is actually complete. Kept in state rather than read back off the form
   * because the identifier input is unmounted while the 2FA card is showing.
   */
  const [pendingIdentifier, setPendingIdentifier] = useState('')

  /**
   * "Keep me signed in", ticked by default — this is an opt-OUT. Sessions here have always
   * survived a browser restart; the new thing is being able to say they shouldn't.
   *
   * Held in `useState` rather than as a form field on purpose: it is a preference, not
   * something to validate, so the schema stays exactly `{ identifier, password }`.
   */
  const [remember, setRemember] = useState(true)

  // Read once, at mount: the pre-fill must not shift under the user mid-typing. DEV fills
  // in the demo login unless this device remembers someone else — the accept-invite
  // hand-off writes the new username there, and it has to show on a dev server too.
  const [defaults] = useState(() => {
    const remembered = rememberedIdentifier.read()
    if (
      import.meta.env.DEV &&
      (!remembered || remembered === DEV_LOGIN.identifier)
    )
      return DEV_LOGIN
    return { identifier: remembered ?? '', password: '' }
  })
  // Land the cursor where there is actually something to type.
  const identifierIsPrefilled = defaults.identifier !== ''

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  })

  // Watched rather than read on click: it is only a HINT that lets the server name this
  // account's credentials, and an empty value is perfectly valid — that is the
  // usernameless path, where the authenticator itself chooses the passkey.
  const typedIdentifier = watch('identifier')

  // Redirect priority: ?returnTo (a bounce from the fetcher's refresh-failure path) →
  // the user's saved landing_route → /dashboard. Shared by the one-step and 2FA paths.
  async function redirectAfterSignIn() {
    const params = new URLSearchParams(window.location.search)
    const raw = params.get('returnTo')
    const returnTo = raw?.startsWith('/') && !raw.startsWith('//') ? raw : null

    let target = returnTo
    if (!target) {
      try {
        const prefs = await apiClient.get<MePreferences>(
          endpoints.me.preferences
        )
        queryClient.setQueryData(ME_PREFERENCES_KEY, prefs)
        const landing = prefs?.landing_route
        target =
          typeof landing === 'string' &&
          landing.startsWith('/') &&
          !landing.startsWith('//')
            ? landing
            : '/dashboard'
      } catch {
        target = '/dashboard'
      }
    }

    // SPA navigation, never `location.assign`. A hard page load here re-boots the whole
    // app (fresh AuthProvider, fresh /me, fresh service-worker check) at the exact moment
    // the tokens were written — which is where the post-re-login reload loop used to start.
    // `href` is TanStack's escape hatch for a path string that isn't a typed route literal.
    if (target === '/dashboard') {
      void navigate({ to: '/dashboard' })
    } else {
      void navigate({ href: target })
    }
  }

  const onSubmit = handleSubmit((values) => {
    login.mutate(
      { ...values, remember_me: remember },
      {
        onSuccess: (result) => {
          if (result.mfaRequired) {
            // The password was right, but there is no session yet — so nothing is recorded
            // here. That happens once the code step succeeds.
            setPendingIdentifier(values.identifier)
            setMfaToken(result.mfaToken)
            setCode('')
            setUseRecovery(false)
          } else {
            rememberedIdentifier.apply(values.identifier, remember)
            void redirectAfterSignIn()
          }
        },
      }
    )
  })

  function submitMfa(value: string) {
    if (!mfaToken) return
    loginMfa.mutate(
      { mfaToken, code: value.trim(), remember },
      {
        onSuccess: () => {
          rememberedIdentifier.apply(pendingIdentifier, remember)
          void redirectAfterSignIn()
        },
      }
    )
  }

  const showMfa = mfaToken !== null

  return (
    // Full-bleed two-column screen, as in the prototype's `.auth`: the form on the left, the
    // teal aside (LoginHero) on the right. Fixed over AuthLayout's centred canvas.
    <div className="fixed inset-0 grid overflow-y-auto bg-background lg:grid-cols-2">
      <div className="grid">
        <section className="mx-auto flex w-full max-w-150 flex-col justify-center px-[clamp(20px,6vw,72px)] py-10">
          <div className="mb-7 flex items-center gap-2.5 font-bold text-[17px]">
            <BrandMark className="size-7" />
            <span>{t('sidebar.brand')}</span>
          </div>
          <Card className="w-full gap-0 border-0 bg-transparent py-0 shadow-none">
            <CardHeader className="space-y-1 px-0 pt-0 pb-5">
              {showMfa ? (
                <>
                  <span className="icon-tile size-10 [&>svg]:size-5">
                    <ShieldCheck />
                  </span>
                  <CardTitle className="text-2xl font-semibold tracking-tight">
                    {t('login.mfa.title')}
                  </CardTitle>
                  <CardDescription className="text-sm">
                    {useRecovery
                      ? t('login.mfa.subtitleRecovery')
                      : t('login.mfa.subtitleApp')}
                  </CardDescription>
                </>
              ) : (
                <>
                  <CardTitle className="text-2xl font-semibold tracking-tight">
                    {t('login.title')}
                  </CardTitle>
                  <CardDescription className="text-sm">
                    {t('login.subtitle')}
                  </CardDescription>
                </>
              )}
            </CardHeader>
            <CardContent className="px-0">
              {signedOut && !showMfa ? (
                <div className="mb-5 flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-500" />
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">
                      {t(`login.signedOut.${signedOut}Title`)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t(`login.signedOut.${signedOut}Hint`)}
                    </p>
                  </div>
                </div>
              ) : null}
              {showMfa ? (
                <form
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault()
                    submitMfa(code)
                  }}
                >
                  {useRecovery ? (
                    <Input
                      autoFocus
                      autoComplete="one-time-code"
                      placeholder={t('login.mfa.recoveryPlaceholder')}
                      className="h-11 text-center font-mono tracking-widest"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                  ) : (
                    <div className="flex justify-center">
                      <InputOTP
                        autoFocus
                        maxLength={6}
                        value={code}
                        onChange={(v) => setCode(v.replace(/\D/g, ''))}
                        onComplete={(v) => submitMfa(v)}
                        containerClassName="gap-2.5"
                      >
                        <InputOTPGroup className="gap-2.5">
                          {[0, 1, 2, 3, 4, 5].map((i) => (
                            <InputOTPSlot
                              key={i}
                              index={i}
                              className="h-12 w-11 rounded-md border text-lg"
                            />
                          ))}
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                  )}

                  {loginMfa.isError ? (
                    <p className="text-center text-sm text-destructive">
                      {mfaErrorMessage(loginMfa.error, t)}
                    </p>
                  ) : null}

                  <Button
                    type="submit"
                    className="h-11 w-full font-medium"
                    isLoading={loginMfa.isPending}
                    disabled={
                      useRecovery ? code.trim().length < 8 : code.length !== 6
                    }
                  >
                    {t('login.mfa.verify')}
                  </Button>

                  <div className="flex items-center justify-between text-sm">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setUseRecovery((v) => !v)
                        setCode('')
                      }}
                    >
                      <KeyRound className="size-3.5" />
                      {useRecovery
                        ? t('login.mfa.useApp')
                        : t('login.mfa.useRecovery')}
                    </button>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setMfaToken(null)
                        setCode('')
                      }}
                    >
                      {t('login.mfa.back')}
                    </button>
                  </div>
                </form>
              ) : (
                <form className="space-y-5" onSubmit={onSubmit}>
                  <div className="space-y-2">
                    <label className="text-sm font-medium" htmlFor="identifier">
                      {t('login.identifier')}
                    </label>
                    <InputBase
                      error={Boolean(errors.identifier)}
                      className="min-h-11 px-3 py-2"
                    >
                      <InputBaseControl>
                        <InputBaseInput
                          id="identifier"
                          type="text"
                          autoFocus={!identifierIsPrefilled}
                          placeholder={t('login.identifierPlaceholder')}
                          autoComplete="username"
                          autoCapitalize="none"
                          spellCheck={false}
                          {...register('identifier')}
                        />
                      </InputBaseControl>
                    </InputBase>
                    {errors.identifier?.message ? (
                      <p className="text-xs text-destructive">
                        {t(errors.identifier.message)}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <label className="text-sm font-medium" htmlFor="password">
                        {t('login.password')}
                      </label>
                      <Link
                        className="text-xs text-muted-foreground hover:text-foreground"
                        to="/forgot-password"
                      >
                        {t('login.forgotPassword')}
                      </Link>
                    </div>
                    <PasswordInput
                      error={Boolean(errors.password)}
                      className="min-h-11 px-3 py-2"
                    >
                      <PasswordInputInput
                        id="password"
                        autoFocus={identifierIsPrefilled}
                        placeholder={t('login.passwordPlaceholder')}
                        autoComplete="current-password"
                        {...register('password')}
                      />
                      <PasswordInputAdornmentToggle
                        aria-label={t('login.togglePasswordVisibility')}
                      />
                    </PasswordInput>
                    {errors.password ? (
                      <p className="text-xs text-destructive">
                        {errors.password.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <Checkbox
                        checked={remember}
                        id="remember-me"
                        onCheckedChange={(value) => setRemember(value === true)}
                      />
                      <label
                        className="cursor-pointer select-none text-sm font-medium leading-none"
                        htmlFor="remember-me"
                      >
                        {t('login.rememberMe')}
                      </label>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t('login.rememberMeHint')}
                    </p>
                  </div>

                  {login.isError ? (
                    <p className="text-sm text-destructive">
                      {loginErrorMessage(login.error, t)}
                    </p>
                  ) : null}

                  <Button
                    type="submit"
                    className="h-11 w-full font-medium"
                    isLoading={login.isPending}
                  >
                    {t('login.submit')}
                  </Button>

                  <BiometricSignIn
                    identifier={typedIdentifier?.trim() || undefined}
                    remember={remember}
                    onSuccess={() => {
                      if (typedIdentifier)
                        rememberedIdentifier.apply(typedIdentifier, remember)
                      void redirectAfterSignIn()
                    }}
                  />
                </form>
              )}
            </CardContent>
            <CardFooter className="mt-7 flex-col gap-1 border-t px-0 py-4">
              <p className="w-full text-center text-xs text-muted-foreground">
                {t('login.protectedAccess')}
              </p>
            </CardFooter>
          </Card>
        </section>
      </div>
      <LoginHero />
    </div>
  )
}
