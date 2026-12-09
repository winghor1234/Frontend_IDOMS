import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { usersApi } from '../api/client'
import { useUserWrite } from '../api/queries'
import { LinkDialog } from '../components/link-dialog'
import { SuspendDialog } from '../components/suspend-dialog'
import type { Member } from '../model/types'
import { displayName, statusLock } from '../model/users.rules'

type Run = () => Promise<unknown>

/**
 * Account actions behind the design's toasts and dialogs (suspend reason, a link to copy when
 * it was not emailed). Render `dialogs` once in the page.
 */
export function useUserActions(selfId?: string) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  const write = useUserWrite((run: Run) => run())
  const [suspending, setSuspending] = useState<Member | null>(null)
  const [link, setLink] = useState<string | null>(null)

  async function act(run: Run, done: string) {
    try {
      await write.mutateAsync(run)
      toast.success(done)
      return true
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
      return false
    }
  }

  const name = (m: Member) => ({ name: displayName(m) })

  const activate = (m: Member) =>
    act(() => usersApi.setStatus(m.id, 'ACTIVE'), k('toast.activated', name(m)))
  const deactivate = (m: Member) =>
    act(
      () => usersApi.setStatus(m.id, 'INACTIVE'),
      k('toast.deactivated', name(m))
    )
  const lift = (m: Member) =>
    act(() => usersApi.setStatus(m.id, 'ACTIVE'), k('toast.lifted', name(m)))

  async function resend(m: Member) {
    let url: string | null = null
    const ok = await act(
      async () => {
        const r = await usersApi.resendInvite(m.member_id)
        if (!r.invite_emailed) url = r.invite_url
      },
      k('toast.resent', { to: m.email ?? displayName(m) })
    )
    if (ok && url) setLink(url)
  }

  async function resetLink(m: Member) {
    let url: string | null = null
    const ok = await act(
      async () => {
        const r = await usersApi.sendPasswordReset(m.id)
        if (!r.emailed) url = r.reset_url
      },
      k('toast.resetSent', { to: m.email ?? displayName(m) })
    )
    if (ok && url) setLink(url)
  }

  const resetMfa = (m: Member) =>
    act(() => usersApi.resetMfa(m.id), k('toast.mfaReset', name(m)))

  /** Bulk (de)activate: skips yourself, the owner and rows already in that state. */
  async function bulk(members: Member[], on: boolean) {
    const from = on ? 'INACTIVE' : 'ACTIVE'
    const todo = members.filter(
      (m) => m.status === from && !statusLock(m, selfId)
    )
    const word = k(on ? 'activate' : 'deactivate')
    await act(
      () =>
        Promise.all(
          todo.map((m) => usersApi.setStatus(m.id, on ? 'ACTIVE' : 'INACTIVE'))
        ),
      k('toast.bulk', {
        word,
        n: todo.length,
        skipped: members.length - todo.length,
      })
    )
  }

  const dialogs = (
    <>
      <SuspendDialog
        member={suspending}
        busy={write.isPending}
        onCancel={() => setSuspending(null)}
        onConfirm={async (reason) => {
          const m = suspending
          if (!m) return
          await act(
            () => usersApi.setStatus(m.id, 'SUSPENDED', reason),
            k('toast.suspended', name(m))
          )
          setSuspending(null)
        }}
      />
      <LinkDialog url={link} onClose={() => setLink(null)} />
    </>
  )

  return {
    activate,
    deactivate,
    lift,
    resend,
    resetLink,
    resetMfa,
    bulk,
    askSuspend: setSuspending,
    dialogs,
    busy: write.isPending,
  }
}
