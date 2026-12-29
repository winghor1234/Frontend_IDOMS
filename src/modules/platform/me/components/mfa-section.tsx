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
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import {
  useMfaDisableMutation,
  useMfaEnrollMutation,
  useMfaRegenerateRecoveryCodesMutation,
  useMfaVerifyMutation,
} from '@/modules/platform/me/api/mutations'
import { useMfaStatusQuery } from '@/modules/platform/me/api/queries'
import type { MfaEnrollPayload } from '@/modules/platform/me/api/types'
import { useRelativeTime } from '@/modules/platform/me/lib/relative-time'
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

type Tr = (key: string, options?: Record<string, unknown>) => string

function useMfaText(): Tr {
  return useTranslation(undefined, { keyPrefix: 'modules.me.mfa' }).t
}

function copyText(text: string, label: string, k: Tr) {
  void navigator.clipboard.writeText(text)
  toast.success(k('copied', { label }))
}

function downloadRecoveryCodes(codes: string[], k: Tr) {
  const generated = k('fileGenerated', { when: new Date().toISOString() })
  const body = `${k('fileTitle')}\n${generated}\n\n${codes.join('\n')}\n\n${k('fileFooter')}\n`
  const url = URL.createObjectURL(new Blob([body], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'nafri-recovery-codes.txt'
  a.click()
  URL.revokeObjectURL(url)
}

/** The 10-code grid plus copy/download — shared by enrollment and regeneration. */
function RecoveryCodes({ codes }: { codes: string[] }) {
  const k = useMfaText()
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
          onClick={() => copyText(codes.join('\n'), k('codesLabel'), k)}
        >
          <Copy className="mr-1.5 size-3.5" />
          {k('copyAll')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => downloadRecoveryCodes(codes, k)}
        >
          <Download className="mr-1.5 size-3.5" />
          {k('download')}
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
  const k = useMfaText()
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
      onSuccess: () => toast.success(k('enabledToast')),
      onError: (e) =>
        toast.error(e instanceof Error ? e.message : k('badCode')),
    })
  }

  return (
    <div className="space-y-6">
      <ol className="space-y-6">
        <li className="space-y-3">
          <StepHeading n={1} title={k('scan')} />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="grid size-52 shrink-0 place-items-center overflow-hidden rounded-xl border bg-white p-2">
              {qr ? (
                <img src={qr} alt={k('qrAlt')} className="size-full" />
              ) : (
                <span className="text-muted-foreground text-xs">
                  {k('preparing')}
                </span>
              )}
            </div>
            <div className="min-w-0 space-y-1.5 text-sm">
              <p className="text-muted-foreground">{k('apps')}</p>
              <p className="text-muted-foreground">{k('cantScan')}</p>
              <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-2.5 py-1.5">
                <code className="flex-1 truncate font-mono text-xs">
                  {data.secret}
                </code>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => copyText(data.secret, k('keyLabel'), k)}
                  aria-label={k('copyKey')}
                >
                  <Copy className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </li>

        <li className="space-y-3">
          <StepHeading n={2} title={k('saveCodes')} />
          <p className="text-muted-foreground text-sm">{k('saveCodesDesc')}</p>
          <RecoveryCodes codes={data.recovery_codes} />
        </li>

        <li className="space-y-3">
          <StepHeading n={3} title={k('enterCode')} />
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
              {k('verify')}
            </Button>
          </div>
        </li>
      </ol>

      <Button variant="ghost" size="sm" onClick={onCancel}>
        {k('cancelSetup')}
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
  const k = useMfaText()
  const { t: c } = useTranslation(undefined, { keyPrefix: 'modules.me.common' })
  const relativeTime = useRelativeTime()
  const disable = useMfaDisableMutation()
  const regenerate = useMfaRegenerateRecoveryCodesMutation()
  const [disablePassword, setDisablePassword] = useState('')
  const [regenOpen, setRegenOpen] = useState(false)
  const [regenPassword, setRegenPassword] = useState('')
  const [newCodes, setNewCodes] = useState<string[] | null>(null)

  const lastUsed = relativeTime(lastUsedAt)

  function turnOff() {
    if (!disablePassword) {
      toast.error(k('enterPwOff'))
      return
    }
    disable.mutate(disablePassword, {
      onSuccess: () => {
        toast.success(k('offToast'))
        setDisablePassword('')
      },
      onError: (e) =>
        toast.error(e instanceof Error ? e.message : k('disableFail')),
    })
  }

  function runRegenerate() {
    regenerate.mutate(regenPassword, {
      onSuccess: (res) => {
        setNewCodes(res.recovery_codes)
        setRegenPassword('')
        toast.success(k('regenToast'))
      },
      onError: (e) =>
        toast.error(e instanceof Error ? e.message : k('regenFail')),
    })
  }

  const lowCodes = recoveryRemaining <= 3

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm">
        <Check className="size-4 shrink-0 text-success" />
        <span className="font-medium text-success">{k('enabled')}</span>
        {lastUsed && (
          <span className="text-muted-foreground">
            {k('lastUsed', { when: lastUsed })}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <KeyRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-medium text-sm">{k('codesLabel')}</p>
            <p className="text-muted-foreground text-xs">
              <span className={lowCodes ? 'font-medium text-warning' : ''}>
                {k('unused', { n: recoveryRemaining })}
              </span>{' '}
              {k('regenHint')}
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
          {k('regenerate')}
        </Button>
      </div>

      <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
        <div className="flex items-center gap-2">
          <ShieldOff className="size-4 text-destructive" />
          <p className="font-medium text-sm">{k('offTitle')}</p>
        </div>
        <p className="text-muted-foreground text-xs">{k('offDesc')}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            type="password"
            autoComplete="current-password"
            placeholder={c('currentPassword')}
            value={disablePassword}
            onChange={(e) => setDisablePassword(e.target.value)}
            className="sm:max-w-xs"
          />
          <Button
            variant="destructive"
            onClick={turnOff}
            isLoading={disable.isPending}
          >
            {k('disable')}
          </Button>
        </div>
      </div>

      <Dialog open={regenOpen} onOpenChange={setRegenOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{k('regenTitle')}</DialogTitle>
            <DialogDescription>
              {newCodes ? k('regenSaved') : k('regenWarn')}
            </DialogDescription>
          </DialogHeader>

          {newCodes ? (
            <RecoveryCodes codes={newCodes} />
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="regen-pw">{c('currentPassword')}</Label>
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
              <Button onClick={() => setRegenOpen(false)}>{c('done')}</Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setRegenOpen(false)}>
                  {c('cancel')}
                </Button>
                <Button
                  onClick={runRegenerate}
                  isLoading={regenerate.isPending}
                  disabled={!regenPassword}
                >
                  {k('generate')}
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
  const k = useMfaText()
  const { t: c } = useTranslation(undefined, { keyPrefix: 'modules.me.common' })
  const { data: status, isLoading } = useMfaStatusQuery()
  const enroll = useMfaEnrollMutation()
  const [pending, setPending] = useState<MfaEnrollPayload | null>(null)

  function start() {
    enroll.mutate(undefined, {
      onSuccess: (data) => setPending(data),
      onError: (e) =>
        toast.error(e instanceof Error ? e.message : k('startFail')),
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
      title={k('title')}
      description={k('desc')}
      action={
        enabled ? (
          <Badge variant="success" size="sm">
            {c('on')}
          </Badge>
        ) : (
          <Badge variant="outline" size="sm">
            {c('off')}
          </Badge>
        )
      }
    >
      {isLoading ? (
        <p className="text-muted-foreground text-sm">{c('loading')}</p>
      ) : enabled ? (
        <MfaEnabled
          lastUsedAt={status?.last_used_at ?? null}
          recoveryRemaining={status?.recovery_codes_remaining ?? 0}
        />
      ) : showSetup ? (
        <MfaSetup data={pending} onCancel={() => setPending(null)} />
      ) : (
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm">{k('intro')}</p>
          <Button onClick={start} isLoading={enroll.isPending}>
            <ShieldCheck className="mr-1.5 size-4" />
            {k('setUp')}
          </Button>
        </div>
      )}
    </SectionCard>
  )
}
