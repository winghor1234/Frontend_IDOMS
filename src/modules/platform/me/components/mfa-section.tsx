import { formatDistanceToNow } from 'date-fns'
import {
  Check,
  Copy,
  Download,
  KeyRound,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import {
  useMfaDisableMutation,
  useMfaEnrollMutation,
  useMfaRegenerateRecoveryCodesMutation,
  useMfaVerifyMutation,
} from '@/modules/platform/me/api/mutations'
import { useMfaStatusQuery } from '@/modules/platform/me/api/queries'
import type { MfaEnrollPayload } from '@/modules/platform/me/api/types'
import { SectionCard } from '@/shared/components/layout/section-card'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/shared/components/ui/input-otp'
import { Label } from '@/shared/components/ui/label'

function copyText(text: string, label: string) {
  void navigator.clipboard.writeText(text)
  toast.success(`${label} copied`)
}

function downloadRecoveryCodes(codes: string[]) {
  const body = `NAFRI — two-factor recovery codes\nGenerated ${new Date().toISOString()}\n\n${codes.join('\n')}\n\nEach code works once. Keep them somewhere safe.\n`
  const url = URL.createObjectURL(new Blob([body], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'nafri-recovery-codes.txt'
  a.click()
  URL.revokeObjectURL(url)
}

/** The 10-code grid plus copy/download — shared by enrollment and regeneration. */
function RecoveryCodes({ codes }: { codes: string[] }) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg border bg-muted/40 p-3 font-mono text-sm">
        {codes.map((c) => (
          <div key={c} className="tabular-nums tracking-wide">
            {c}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => copyText(codes.join('\n'), 'Recovery codes')}
        >
          <Copy className="mr-1.5 size-3.5" />
          Copy all
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => downloadRecoveryCodes(codes)}
        >
          <Download className="mr-1.5 size-3.5" />
          Download
        </Button>
      </div>
    </div>
  )
}

/** Enrollment flow: scan → save codes → confirm a code. */
function MfaSetup({
  data,
  onCancel,
}: {
  data: MfaEnrollPayload
  onCancel: () => void
}) {
  const verify = useMfaVerifyMutation()
  const [code, setCode] = useState('')
  const [qr, setQr] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    QRCode.toDataURL(data.otpauth_uri, { margin: 1, width: 208 })
      .then((url) => alive && setQr(url))
      .catch(() => alive && setQr(null))
    return () => {
      alive = false
    }
  }, [data.otpauth_uri])

  function confirm() {
    verify.mutate(code.trim(), {
      onSuccess: () => toast.success('Two-factor authentication is on'),
      onError: (e) =>
        toast.error(e instanceof Error ? e.message : 'That code is not valid'),
    })
  }

  return (
    <div className="space-y-6">
      <ol className="space-y-6">
        <li className="space-y-3">
          <StepHeading n={1} title="Scan with your authenticator app" />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="grid size-52 shrink-0 place-items-center overflow-hidden rounded-xl border bg-white p-2">
              {qr ? (
                <img src={qr} alt="Two-factor QR code" className="size-full" />
              ) : (
                <span className="text-muted-foreground text-xs">
                  Preparing QR…
                </span>
              )}
            </div>
            <div className="min-w-0 space-y-1.5 text-sm">
              <p className="text-muted-foreground">
                Use Google Authenticator, 1Password, Authy or similar.
              </p>
              <p className="text-muted-foreground">
                Can't scan? Enter this key manually:
              </p>
              <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-2.5 py-1.5">
                <code className="flex-1 truncate font-mono text-xs">
                  {data.secret}
                </code>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => copyText(data.secret, 'Setup key')}
                  aria-label="Copy setup key"
                >
                  <Copy className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </li>

        <li className="space-y-3">
          <StepHeading n={2} title="Save your recovery codes" />
          <p className="text-muted-foreground text-sm">
            Each code works once if you lose your device. We won't show them
            again.
          </p>
          <RecoveryCodes codes={data.recovery_codes} />
        </li>

        <li className="space-y-3">
          <StepHeading n={3} title="Enter the 6-digit code to confirm" />
          <div className="flex flex-wrap items-center gap-3">
            <InputOTP
              maxLength={6}
              value={code}
              onChange={(v) => setCode(v.replace(/\D/g, ''))}
              onComplete={confirm}
            >
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} className="size-10" />
                ))}
              </InputOTPGroup>
            </InputOTP>
            <Button
              onClick={confirm}
              isLoading={verify.isPending}
              disabled={code.length !== 6}
            >
              Verify &amp; enable
            </Button>
          </div>
        </li>
      </ol>

      <Button variant="ghost" size="sm" onClick={onCancel}>
        Cancel setup
      </Button>
    </div>
  )
}

function StepHeading({ n, title }: { n: number; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary text-xs">
        {n}
      </span>
      <h4 className="font-medium text-sm">{title}</h4>
    </div>
  )
}

/** Enabled state: status, regenerate recovery codes, and a guarded disable. */
function MfaEnabled({
  lastUsedAt,
  recoveryRemaining,
}: {
  lastUsedAt: string | null
  recoveryRemaining: number
}) {
  const disable = useMfaDisableMutation()
  const regenerate = useMfaRegenerateRecoveryCodesMutation()
  const [disablePassword, setDisablePassword] = useState('')
  const [regenOpen, setRegenOpen] = useState(false)
  const [regenPassword, setRegenPassword] = useState('')
  const [newCodes, setNewCodes] = useState<string[] | null>(null)

  const lastUsed =
    lastUsedAt && !Number.isNaN(new Date(lastUsedAt).getTime())
      ? formatDistanceToNow(new Date(lastUsedAt), { addSuffix: true })
      : null

  function turnOff() {
    if (!disablePassword) {
      toast.error('Enter your password to turn off 2FA')
      return
    }
    disable.mutate(disablePassword, {
      onSuccess: () => {
        toast.success('Two-factor authentication turned off')
        setDisablePassword('')
      },
      onError: (e) =>
        toast.error(e instanceof Error ? e.message : 'Could not disable 2FA'),
    })
  }

  function runRegenerate() {
    regenerate.mutate(regenPassword, {
      onSuccess: (res) => {
        setNewCodes(res.recovery_codes)
        setRegenPassword('')
        toast.success('New recovery codes generated')
      },
      onError: (e) =>
        toast.error(e instanceof Error ? e.message : 'Could not regenerate'),
    })
  }

  const lowCodes = recoveryRemaining <= 3

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm">
        <Check className="size-4 shrink-0 text-success" />
        <span className="font-medium text-success">Enabled</span>
        {lastUsed && (
          <span className="text-muted-foreground">· last used {lastUsed}</span>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <KeyRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-medium text-sm">Recovery codes</p>
            <p className="text-muted-foreground text-xs">
              <span className={lowCodes ? 'font-medium text-warning' : ''}>
                {recoveryRemaining} unused
              </span>{' '}
              — regenerate to replace the whole set.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => {
            setNewCodes(null)
            setRegenPassword('')
            setRegenOpen(true)
          }}
        >
          Regenerate
        </Button>
      </div>

      <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
        <div className="flex items-center gap-2">
          <ShieldOff className="size-4 text-destructive" />
          <p className="font-medium text-sm">Turn off two-factor</p>
        </div>
        <p className="text-muted-foreground text-xs">
          Confirm your password. Your account will rely on its password alone.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="Current password"
            value={disablePassword}
            onChange={(e) => setDisablePassword(e.target.value)}
            className="sm:max-w-xs"
          />
          <Button
            variant="destructive"
            onClick={turnOff}
            isLoading={disable.isPending}
          >
            Disable
          </Button>
        </div>
      </div>

      <Dialog open={regenOpen} onOpenChange={setRegenOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Regenerate recovery codes</DialogTitle>
            <DialogDescription>
              {newCodes
                ? "Save these now — your old codes no longer work and we won't show these again."
                : 'Your existing recovery codes will stop working. Confirm your password to continue.'}
            </DialogDescription>
          </DialogHeader>

          {newCodes ? (
            <RecoveryCodes codes={newCodes} />
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="regen-pw">Current password</Label>
              <Input
                id="regen-pw"
                type="password"
                autoComplete="current-password"
                value={regenPassword}
                onChange={(e) => setRegenPassword(e.target.value)}
              />
            </div>
          )}

          <DialogFooter>
            {newCodes ? (
              <Button onClick={() => setRegenOpen(false)}>Done</Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setRegenOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={runRegenerate}
                  isLoading={regenerate.isPending}
                  disabled={!regenPassword}
                >
                  Generate new codes
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function MfaSection() {
  const { data: status, isLoading } = useMfaStatusQuery()
  const enroll = useMfaEnrollMutation()
  const [pending, setPending] = useState<MfaEnrollPayload | null>(null)

  function start() {
    enroll.mutate(undefined, {
      onSuccess: (data) => setPending(data),
      onError: (e) =>
        toast.error(e instanceof Error ? e.message : 'Could not start setup'),
    })
  }

  const enabled = status?.enabled ?? false

  // Once 2FA is confirmed on, drop the enrollment payload — otherwise a later disable
  // would fall back into the setup wizard primed with a now-invalid secret.
  useEffect(() => {
    if (enabled) setPending(null)
  }, [enabled])

  const showSetup = pending !== null && !enabled

  return (
    <SectionCard
      icon={<ShieldCheck />}
      title="Two-factor authentication"
      description="Require a one-time code from your authenticator app at sign-in."
      action={
        enabled ? (
          <Badge variant="success" size="sm">
            On
          </Badge>
        ) : (
          <Badge variant="outline" size="sm">
            Off
          </Badge>
        )
      }
    >
      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading…</p>
      ) : enabled ? (
        <MfaEnabled
          lastUsedAt={status?.last_used_at ?? null}
          recoveryRemaining={status?.recovery_codes_remaining ?? 0}
        />
      ) : showSetup ? (
        <MfaSetup data={pending} onCancel={() => setPending(null)} />
      ) : (
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm">
            Two-factor authentication adds a second step at sign-in, so a leaked
            password alone can't get into your account.
          </p>
          <Button onClick={start} isLoading={enroll.isPending}>
            <ShieldCheck className="mr-1.5 size-4" />
            Set up two-factor authentication
          </Button>
        </div>
      )}
    </SectionCard>
  )
}
