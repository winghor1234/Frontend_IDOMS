import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { formatDateTime } from '@/core/utils/date'
import { useSessionQuery } from '@/modules/platform/me/api/queries'
import type { Session } from '@/modules/platform/me/api/types'
import { useRelativeTime } from '@/modules/platform/me/lib/relative-time'
import {
  clientInfoRows,
  deviceIcon,
  loginMethodLabel,
  revokeReasonLabel,
  STATUS_VARIANT,
} from '@/modules/platform/me/lib/session-format'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { CopyValue } from '@/shared/components/ui/copy-value'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

/** One label/value line. Missing values print an em dash, never an empty row. */
function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 space-y-0.5">
      <p className="text-eyebrow">{label}</p>
      <div className="break-words font-medium text-sm">
        {value ?? <span className="text-muted-foreground">—</span>}
      </div>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {children}
      </div>
    </section>
  )
}

/**
 * Everything recorded about one session, grouped the way a person investigates:
 * what it is → what it runs on → where it connected from → when it happened.
 *
 * Seeded with the row the list already has, then refreshed from the detail endpoint
 * so an open dialog reflects a session that has since moved or been signed out.
 */
export function SessionDetailDialog({
  session,
  open,
  onOpenChange,
  onRevoke,
  revoking,
}: {
  session: Session | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onRevoke: (id: string) => void
  revoking: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.me.sessions',
  })
  const { t: c } = useTranslation(undefined, { keyPrefix: 'modules.me.common' })
  const relativeTime = useRelativeTime()
  const { data } = useSessionQuery(
    open ? (session?.id ?? null) : null,
    session ?? undefined
  )
  const s = data ?? session
  if (!s) return null

  const Icon = deviceIcon(s.device.type)
  const info = clientInfoRows(s.client.info, k)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] gap-0 overflow-y-auto sm:max-w-2xl">
        <DialogHeader className="space-y-3">
          <div className="flex items-start gap-3">
            <span
              className="icon-tile size-10 shrink-0 [&>svg]:size-5"
              aria-hidden
            >
              <Icon />
            </span>
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-pretty">
                {s.device.label}
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-1.5">
                <Badge variant={STATUS_VARIANT[s.status]} size="sm">
                  {k(`status.${s.status}`)}
                </Badge>
                {s.is_current && (
                  <Badge variant="success" size="sm">
                    {c('thisDevice')}
                  </Badge>
                )}
                {s.is_suspicious && (
                  <Badge variant="destructive" size="sm">
                    {k('detail.unusual')}
                  </Badge>
                )}
                {s.client.app_label && (
                  <Badge variant="muted" size="sm">
                    {s.client.app_label}
                  </Badge>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="mt-5 space-y-6">
          <Group title={k('detail.device')}>
            <Fact
              label={k('detail.browser')}
              value={
                [s.device.browser, s.device.browser_version]
                  .filter(Boolean)
                  .join(' ') || null
              }
            />
            <Fact
              label={k('detail.os')}
              value={
                [s.device.os, s.device.os_version].filter(Boolean).join(' ') ||
                null
              }
            />
            <Fact
              label={k('detail.deviceType')}
              value={s.device.type ?? null}
            />
            <Fact label={k('detail.model')} value={s.device.model} />
            <Fact label={k('detail.engine')} value={s.device.engine} />
            <Fact label={k('detail.screen')} value={s.client.screen} />
          </Group>

          {info.length > 0 && (
            <Group title={k('detail.system')}>
              {info.map((row) => (
                <Fact key={row.label} label={row.label} value={row.value} />
              ))}
            </Group>
          )}

          <Group title={k('detail.network')}>
            <Fact
              label={k('panel.ip')}
              value={
                s.network.ip_address ? (
                  <CopyValue value={s.network.ip_address} />
                ) : null
              }
            />
            <Fact label={k('detail.network')} value={s.network.label} />
            <Fact label={k('detail.ipVersion')} value={s.network.ip_version} />
            <Fact label={k('panel.location')} value={s.network.location} />
            {s.network.ip_changed && (
              <Fact
                label={k('detail.lastSeen')}
                value={
                  <span className="text-warning">
                    {s.network.last_ip_address}
                  </span>
                }
              />
            )}
          </Group>

          <Group title={k('detail.session')}>
            <Fact
              label={k('panel.signedInWith')}
              value={loginMethodLabel(s.login_method, k)}
            />
            <Fact label={k('detail.app')} value={s.client.app_label} />
            <Fact label={k('detail.appVersion')} value={s.client.version} />
            <Fact label={k('detail.language')} value={s.client.locale} />
            <Fact label={k('detail.timezone')} value={s.client.timezone} />
            <Fact
              label={k('panel.signedIn')}
              value={
                <span title={formatDateTime(s.created_at)}>
                  {relativeTime(s.created_at)}
                </span>
              }
            />
            <Fact
              label={k('detail.lastActive')}
              value={
                s.last_active_at ? (
                  <span title={formatDateTime(s.last_active_at)}>
                    {relativeTime(s.last_active_at)}
                  </span>
                ) : null
              }
            />
            <Fact
              label={
                s.status === 'ACTIVE' ? k('detail.expires') : k('detail.ended')
              }
              value={
                s.status === 'ACTIVE'
                  ? s.expires_at && formatDateTime(s.expires_at)
                  : (revokeReasonLabel(s.revoked_reason, k) ??
                    (s.expires_at && formatDateTime(s.expires_at)))
              }
            />
          </Group>

          {s.device.user_agent && (
            <section className="space-y-2">
              <h3 className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                {k('detail.rawUa')}
              </h3>
              <div className="rounded-lg bg-muted/60 p-3 font-mono text-[11px] text-muted-foreground leading-relaxed">
                <CopyValue value={s.device.user_agent} />
              </div>
            </section>
          )}
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {c('close')}
          </Button>
          {s.status === 'ACTIVE' && !s.is_current && (
            <Button
              variant="destructive"
              disabled={revoking}
              onClick={() => onRevoke(s.id)}
            >
              {k('detail.signOutDevice')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
