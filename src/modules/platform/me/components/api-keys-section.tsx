import { format } from 'date-fns'
import { Copy, KeyRound, ShieldAlert, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { cn } from '@/core/utils/cn'
import {
  useCreateApiKeyMutation,
  useRevokeApiKeyMutation,
} from '@/modules/platform/me/api/mutations'
import { useApiKeysQuery } from '@/modules/platform/me/api/queries'
import type { ApiKey, ApiKeyCreated } from '@/modules/platform/me/api/types'
import { ConfirmDialog } from '@/shared/components/feedback/confirm-dialog'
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
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'

const SUGGESTED_SCOPES = [
  'users:read',
  'users:write',
  'roles:read',
  'branches:read',
  'branches:write',
  'activity:read',
]

/** `label` = i18n key under `modules.me.apiKeys`. */
const EXPIRY_OPTIONS: { value: string; label: string; days: number | null }[] =
  [
    { value: 'never', label: 'never', days: null },
    { value: '30', label: 'd30', days: 30 },
    { value: '90', label: 'd90', days: 90 },
    { value: '365', label: 'y1', days: 365 },
  ]

function useKeyText() {
  return useTranslation(undefined, { keyPrefix: 'modules.me.apiKeys' }).t
}

function fmtDate(value: string | null): string | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : format(d, 'd MMM yyyy')
}

function KeyRow({
  apiKey,
  onRevoke,
}: {
  apiKey: ApiKey
  onRevoke: (id: string) => void
}) {
  const k = useKeyText()
  const created = fmtDate(apiKey.created_at)
  const expires = fmtDate(apiKey.expires_at)
  const expired =
    apiKey.expires_at && new Date(apiKey.expires_at).getTime() < Date.now()
  const lastUsed = fmtDate(apiKey.last_used_at)

  return (
    <li className="flex items-start justify-between gap-3 p-3">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-sm">{apiKey.name}</span>
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-muted-foreground text-xs">
            {apiKey.key_prefix}…
          </code>
          {apiKey.revoked_at ? (
            <Badge variant="outline" size="sm">
              {k('revoked')}
            </Badge>
          ) : expired ? (
            <Badge variant="warning" size="sm">
              {k('expired')}
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1">
          {apiKey.scopes.length === 0 ? (
            <Badge variant="secondary" size="sm">
              {k('fullAccess')}
            </Badge>
          ) : (
            apiKey.scopes.map((s) => (
              <Badge key={s} variant="outline" size="sm" className="font-mono">
                {s}
              </Badge>
            ))
          )}
        </div>
        <div className="text-muted-foreground text-xs">
          {lastUsed ? k('lastUsed', { when: lastUsed }) : k('neverUsed')}
          {apiKey.last_used_ip ? k('from', { ip: apiKey.last_used_ip }) : ''}
          {created ? k('created', { when: created }) : ''}
          {expires ? k('expires', { when: expires }) : k('noExpiry')}
        </div>
      </div>
      {!apiKey.revoked_at && (
        <Button
          size="icon"
          variant="ghost"
          className="shrink-0 text-muted-foreground hover:text-destructive"
          onClick={() => onRevoke(apiKey.id)}
          aria-label={k('revokeLabel', { name: apiKey.name })}
        >
          <Trash2 className="size-4" />
        </Button>
      )}
    </li>
  )
}

export function ApiKeysSection() {
  const k = useKeyText()
  const { t: c } = useTranslation(undefined, { keyPrefix: 'modules.me.common' })
  const { data: keys = [] } = useApiKeysQuery()
  const create = useCreateApiKeyMutation()
  const revoke = useRevokeApiKeyMutation()

  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<string[]>([])
  const [expiry, setExpiry] = useState('never')
  const [revealed, setRevealed] = useState<ApiKeyCreated | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<string | null>(null)

  function resetForm() {
    setName('')
    setScopes([])
    setExpiry('never')
  }

  function toggleScope(scope: string) {
    setScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    )
  }

  async function onCreate() {
    if (!name.trim()) {
      toast.error(k('needName'))
      return
    }
    const days = EXPIRY_OPTIONS.find((o) => o.value === expiry)?.days ?? null
    const expires_at = days
      ? new Date(Date.now() + days * 86_400_000).toISOString()
      : null
    try {
      const res = await create.mutateAsync({
        name: name.trim(),
        scopes,
        expires_at,
      })
      setRevealed(res)
      resetForm()
      setOpen(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : k('createFail'))
    }
  }

  return (
    <SectionCard
      icon={<KeyRound />}
      title={k('title')}
      description={k('desc')}
      action={
        <Button size="sm" onClick={() => setOpen(true)}>
          {k('create')}
        </Button>
      }
      contentClassName="p-0 sm:p-0"
    >
      {keys.length === 0 ? (
        <div className="flex flex-col items-center gap-1 border-t px-6 py-10 text-center">
          <KeyRound className="size-6 text-muted-foreground/60" />
          <p className="font-medium text-sm">{k('emptyTitle')}</p>
          <p className="text-muted-foreground text-xs">{k('emptyDesc')}</p>
        </div>
      ) : (
        <ul className="divide-y border-t">
          {keys.map((key) => (
            <KeyRow key={key.id} apiKey={key} onRevoke={setRevokeTarget} />
          ))}
        </ul>
      )}

      {/* Create dialog */}
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          if (!o) resetForm()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{k('createTitle')}</DialogTitle>
            <DialogDescription>{k('createDesc')}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="key-name">{k('name')}</Label>
              <Input
                id="key-name"
                placeholder={k('namePh')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label>{k('scopes')}</Label>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_SCOPES.map((s) => {
                  const on = scopes.includes(s)
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleScope(s)}
                      className={cn(
                        'rounded-full border px-2.5 py-1 font-mono text-xs transition-colors',
                        on
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground hover:bg-muted'
                      )}
                    >
                      {s}
                    </button>
                  )
                })}
              </div>
              <p className="text-muted-foreground text-xs">{k('scopesHint')}</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="key-expiry">{k('expiry')}</Label>
              <Select value={expiry} onValueChange={setExpiry}>
                <SelectTrigger id="key-expiry" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPIRY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {k(o.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {c('cancel')}
            </Button>
            <Button onClick={onCreate} isLoading={create.isPending}>
              {k('create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reveal-once dialog */}
      <Dialog open={!!revealed} onOpenChange={(o) => !o && setRevealed(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{k('copyTitle')}</DialogTitle>
            <DialogDescription>{k('copyDesc')}</DialogDescription>
          </DialogHeader>
          {revealed && (
            <>
              <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2">
                <code className="flex-1 truncate font-mono text-xs">
                  {revealed.secret}
                </code>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    void navigator.clipboard.writeText(revealed.secret)
                    toast.success(k('copied'))
                  }}
                  aria-label={k('copyLabel')}
                >
                  <Copy className="size-4" />
                </Button>
              </div>
              <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
                <ShieldAlert className="size-3.5" />
                {k('treat')}
              </p>
            </>
          )}
          <DialogFooter>
            <Button onClick={() => setRevealed(null)}>{c('done')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!revokeTarget}
        onOpenChange={(o) => !o && setRevokeTarget(null)}
        title={k('revokeTitle')}
        description={k('revokeDesc')}
        confirmLabel={k('revoke')}
        isLoading={revoke.isPending}
        onConfirm={async () => {
          if (!revokeTarget) return
          try {
            await revoke.mutateAsync(revokeTarget)
            toast.success(k('revokedToast'))
            setRevokeTarget(null)
          } catch (e) {
            toast.error(e instanceof Error ? e.message : c('failed'))
          }
        }}
      />
    </SectionCard>
  )
}
