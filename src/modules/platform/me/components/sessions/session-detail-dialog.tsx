import type { ReactNode } from 'react'

import { formatDateTime, formatRelative } from '@/core/utils/date'
import { useSessionQuery } from '@/modules/platform/me/api/queries'
import type { Session } from '@/modules/platform/me/api/types'
import {
  clientInfoRows,
  deviceIcon,
  loginMethodLabel,
  revokeReasonLabel,
  STATUS_META,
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
  const { data } = useSessionQuery(
    open ? (session?.id ?? null) : null,
    session ?? undefined
  )
  const s = data ?? session
  if (!s) return null

  const Icon = deviceIcon(s.device.type)
  const status = STATUS_META[s.status]
  const info = clientInfoRows(s.client.info)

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
                <Badge variant={status.variant} size="sm">
                  {status.label}
                </Badge>
                {s.is_current && (
                  <Badge variant="success" size="sm">
                    This device
                  </Badge>
                )}
                {s.is_suspicious && (
                  <Badge variant="destructive" size="sm">
                    Unusual activity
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
          <Group title="Device">
            <Fact
              label="Browser"
              value={
                [s.device.browser, s.device.browser_version]
                  .filter(Boolean)
                  .join(' ') || null
              }
            />
            <Fact
              label="Operating system"
              value={
                [s.device.os, s.device.os_version].filter(Boolean).join(' ') ||
                null
              }
            />
            <Fact label="Device type" value={s.device.type ?? null} />
            <Fact label="Model" value={s.device.model} />
            <Fact label="Engine" value={s.device.engine} />
            <Fact label="Screen" value={s.client.screen} />
          </Group>

          {info.length > 0 && (
            <Group title="System">
              {info.map((row) => (
                <Fact key={row.label} label={row.label} value={row.value} />
              ))}
            </Group>
          )}

          <Group title="Network">
            <Fact
              label="IP address"
              value={
                s.network.ip_address ? (
                  <CopyValue value={s.network.ip_address} />
                ) : null
              }
            />
            <Fact label="Network" value={s.network.label} />
            <Fact label="IP version" value={s.network.ip_version} />
            <Fact label="Location" value={s.network.location} />
            {s.network.ip_changed && (
              <Fact
                label="Last seen from"
                value={
                  <span className="text-warning">
                    {s.network.last_ip_address}
                  </span>
                }
              />
            )}
          </Group>

          <Group title="Session">
            <Fact
              label="Signed in with"
              value={loginMethodLabel(s.login_method)}
            />
            <Fact label="App" value={s.client.app_label} />
            <Fact label="App version" value={s.client.version} />
            <Fact label="Language" value={s.client.locale} />
            <Fact label="Time zone" value={s.client.timezone} />
            <Fact
              label="Signed in"
              value={
                <span title={formatDateTime(s.created_at)}>
                  {formatRelative(s.created_at)}
                </span>
              }
            />
            <Fact
              label="Last active"
              value={
                s.last_active_at ? (
                  <span title={formatDateTime(s.last_active_at)}>
                    {formatRelative(s.last_active_at)}
                  </span>
                ) : null
              }
            />
            <Fact
              label={s.status === 'ACTIVE' ? 'Expires' : 'Ended'}
              value={
                s.status === 'ACTIVE'
                  ? s.expires_at && formatDateTime(s.expires_at)
                  : (revokeReasonLabel(s.revoked_reason) ??
                    (s.expires_at && formatDateTime(s.expires_at)))
              }
            />
          </Group>

          {s.device.user_agent && (
            <section className="space-y-2">
              <h3 className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                Raw user agent
              </h3>
              <div className="rounded-lg bg-muted/60 p-3 font-mono text-[11px] text-muted-foreground leading-relaxed">
                <CopyValue value={s.device.user_agent} />
              </div>
            </section>
          )}
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {s.status === 'ACTIVE' && !s.is_current && (
            <Button
              variant="destructive"
              disabled={revoking}
              onClick={() => onRevoke(s.id)}
            >
              Sign out this device
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
