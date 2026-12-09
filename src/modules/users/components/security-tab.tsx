import { Shield } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { usersApi } from '../api/client'
import { useUserSessions, useUserWrite } from '../api/queries'
import type { useUserActions } from '../hooks/use-user-actions'
import type { Member } from '../model/types'

/** 2FA, password and signed-in devices of one account. */
export function SecurityTab({
  member: m,
  self,
  actions,
}: {
  member: Member
  self: boolean
  actions: ReturnType<typeof useUserActions>
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.security',
  })
  const canSee = useCan('platform.sessions.read_all')
  const canRevoke =
    useCan('platform.sessions.revoke_others') &&
    m.can_manage_credentials &&
    !self
  const sessions = useUserSessions(m.id, canSee).data ?? []
  const revoke = useUserWrite((sid: string) =>
    usersApi.revokeSession(m.id, sid)
  )
  const managed = m.can_manage_credentials && !self

  return (
    <div className="space-y-1 p-4">
      <Row title={k('mfa')} note={k(m.mfa_enabled ? 'mfaOn' : 'mfaOff')}>
        {m.mfa_enabled && managed && (
          <Button
            size="sm"
            variant="outline"
            disabled={actions.busy}
            onClick={() => actions.resetMfa(m)}
          >
            {k('mfaReset')}
          </Button>
        )}
      </Row>
      <Row title={k('password')} note={k('passwordNote')}>
        {managed && m.accepted_at && (
          <Button
            size="sm"
            variant="outline"
            disabled={actions.busy}
            onClick={() => actions.resetLink(m)}
          >
            {k('sendReset')}
          </Button>
        )}
      </Row>
      {canSee && (
        <>
          <h3 className="m-0 pt-4 pb-2 font-bold text-sm">{k('devices')}</h3>
          {sessions.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2.5"
            >
              <Shield aria-hidden className="size-5 text-muted-foreground" />
              <span className="min-w-40 grow">
                <span className="block font-medium text-sm">
                  {s.device.label}
                </span>
                <span className="text-muted-foreground text-xs">
                  {[
                    s.network.location ?? s.network.label,
                    dmy(s.last_active_at ?? s.created_at),
                  ].join(' · ')}
                </span>
              </span>
              {canRevoke && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={revoke.isPending}
                  onClick={async () => {
                    try {
                      await revoke.mutateAsync(s.id)
                      toast.success(k('signedOut'))
                    } catch (e) {
                      toast.error(errorText(e, t('modules.common.loadError')))
                    }
                  }}
                >
                  {k('signOut')}
                </Button>
              )}
            </div>
          ))}
          {sessions.length === 0 && (
            <p className="m-0 text-muted-foreground text-sm">
              {k('noDevices')}
            </p>
          )}
        </>
      )}
    </div>
  )
}

function Row({
  title,
  note,
  children,
}: {
  title: string
  note: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b py-3">
      <span>
        <b className="block text-sm">{title}</b>
        <span className="text-muted-foreground text-xs">{note}</span>
      </span>
      {children}
    </div>
  )
}
