import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { authStore } from '@/core/auth/auth-store'
import { useBranchOptions } from '@/modules/branches/api/queries'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { useRoles } from '@/modules/roles/api/queries'
import { Button } from '@/shared/components/ui/button'
import { usersApi } from '../api/client'
import { useUser, useUsernameCheck, useUserWrite } from '../api/queries'
import { Avatar } from '../components/user-chips'
import { type Created, UserCreated } from '../components/user-created'
import {
  FirstSignInSection,
  RoleSection,
  WhoSection,
} from '../components/user-form-sections'
import type { Member } from '../model/types'
import {
  accountPatch,
  changedFields,
  draftOf,
  EMPTY_DRAFT,
  invitePayload,
  statusLock,
  type UserDraft,
  userProblems,
} from '../model/users.rules'

/** "ເພີ່ມຜູ້ໃຊ້" — then the "ເພີ່ມຜູ້ໃຊ້ແລ້ວ" panel. */
export function UserCreatePage() {
  const [created, setCreated] = useState<Created | null>(null)
  if (created)
    return <UserCreated created={created} onNext={() => setCreated(null)} />
  return <UserForm base={EMPTY_DRAFT} onCreated={setCreated} />
}

/** "ແກ້ໄຂຜູ້ໃຊ້" — account, unit and role of an existing member. */
export function UserEditPage() {
  const { userId } = useParams({ from: '/_app/platform/users/$userId/edit' })
  const member = useUser(userId).data
  if (!member) return null
  return <UserForm key={member.id} base={draftOf(member)} editing={member} />
}

function UserForm({
  base,
  editing,
  onCreated,
}: {
  base: UserDraft
  editing?: Member
  onCreated?: (c: Created) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  const navigate = useNavigate()
  const selfId = authStore((s) => s.user?.id)
  const roles = useRoles().data ?? []
  const branchOptions = useBranchOptions().data ?? []
  const [d, setD] = useState<UserDraft>(base)
  const [tried, setTried] = useState(false)
  const set = (patch: Partial<UserDraft>) => setD({ ...d, ...patch })
  const save = useUserWrite(async () => {
    if (!editing) return saveCreate()
    return saveEdit(editing)
  })

  const sameName = d.username.trim() === base.username.trim()
  const check = useUsernameCheck(d.username, sameName).data
  const usernameState =
    sameName || !check || check.username !== d.username.trim().toLowerCase()
      ? null
      : check.available
        ? 'free'
        : 'taken'
  const problems = userProblems(d, {
    creating: !editing,
    usernameTaken: usernameState === 'taken',
  })
  const changes = changedFields(base, d).length
  const title = k(editing ? 'form.editTitle' : 'form.createTitle')
  const roleName = roles.find((r) => r.id === d.role_id)?.name
  const branchName =
    branchOptions.find((b) => b.id === d.branch_id)?.name ??
    (editing?.branch?.id === d.branch_id ? editing.branch.name : undefined)
  const problemText = problems.map((p) => k(`problem.${p}`)).join(', ')

  async function saveCreate() {
    const r = await usersApi.invite(invitePayload(d))
    if (d.phone.trim())
      await usersApi.update(r.user.id, { phone: d.phone.trim() })
    return r
  }

  async function saveEdit(m: Member) {
    const patch = accountPatch(base, d)
    if (Object.keys(patch).length) await usersApi.update(m.id, patch)
    if (d.unit !== base.unit || d.branch_id !== base.branch_id)
      await usersApi.profile(m.id, {
        staff_id: m.staff_id,
        staff_title: m.staff_title,
        staff_note: m.staff_note,
        unit: d.unit || null,
        branch_id: d.branch_id || null,
      })
    if (d.role_id !== base.role_id) await usersApi.assignRole(m.id, d.role_id)
  }

  async function submit() {
    if (problems.length) return setTried(true)
    try {
      const r = await save.mutateAsync(undefined)
      if (editing) {
        toast.success(k('toast.saved', { name: d.name.trim() }))
        navigate({
          to: '/platform/users/$userId',
          params: { userId: editing.id },
        })
      } else if (r && typeof r === 'object') {
        onCreated?.({
          id: r.user.id,
          name: d.name.trim(),
          username: d.username.trim(),
          email: d.email.trim(),
          method: d.method,
          link: r.invite_emailed ? null : r.invite_url,
        })
      }
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const cancel = () =>
    editing
      ? navigate({
          to: '/platform/users/$userId',
          params: { userId: editing.id },
        })
      : navigate({ to: '/platform/users' })

  return (
    <div className="space-y-5 pb-20">
      <DetailTitle
        listTo="/platform/users"
        listLabel={k('title')}
        current={title}
        backLabel={k('back')}
        title={title}
        sub={editing ? `${d.name} · @${base.username}` : k('form.createDesc')}
      />
      {tried && problems.length > 0 && (
        <Banner tone="bad" icon={AlertTriangle}>
          {k('form.cantSave', { list: problemText })}
        </Banner>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <WhoSection
            d={d}
            set={set}
            tried={tried}
            username={usernameState}
            lockIdentity={Boolean(editing && !editing.can_manage_credentials)}
            savedBranch={editing?.branch}
          />
          <RoleSection
            d={d}
            set={set}
            roles={roles}
            tried={tried}
            locked={Boolean(editing && statusLock(editing, selfId))}
          />
          {!editing && <FirstSignInSection d={d} set={set} tried={tried} />}
        </div>
        <aside
          className="h-fit space-y-3 rounded-lg border bg-card p-4"
          aria-live="polite"
        >
          <h3 className="m-0 font-bold text-sm">{k('form.review')}</h3>
          <div className="flex items-center gap-2.5">
            <Avatar initial={(d.name || '?').slice(0, 1)} large />
            <span>
              <b className="block">{d.name || k('form.newUser')}</b>
              <span className="text-muted-foreground text-sm">
                @{d.username || '—'}
              </span>
            </span>
          </div>
          <dl className="m-0 space-y-1 text-sm">
            <dt className="text-muted-foreground">{k('form.contact')}</dt>
            <dd className="m-0 mb-2">
              {[d.email, d.phone].filter((x) => x.trim()).join(' · ') || '—'}
            </dd>
            <dt className="text-muted-foreground">{k('field.role')}</dt>
            <dd className="m-0 mb-2">{roleName ?? '—'}</dd>
            <dt className="text-muted-foreground">{k('field.unit')}</dt>
            <dd className="m-0 mb-2">{d.unit ? k(`unit.${d.unit}`) : '—'}</dd>
            <dt className="text-muted-foreground">{k('field.branch')}</dt>
            <dd className="m-0 mb-2">{branchName ?? k('allBranches')}</dd>
            <dt className="text-muted-foreground">{k('form.firstSignIn')}</dt>
            <dd className="m-0">
              {editing
                ? k('form.unchanged')
                : k(d.method === 'link' ? 'form.linkTitle' : 'form.pwShort')}
            </dd>
          </dl>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-between gap-2 border-t bg-card px-6 py-3 md:left-(--sidebar-width)">
        <span className="flex items-center gap-2 text-sm">
          {problems.length ? (
            <AlertTriangle aria-hidden className="size-4 text-(--tone-warn)" />
          ) : (
            <CheckCircle2 aria-hidden className="size-4 text-(--tone-ok)" />
          )}
          {problems.length
            ? k('form.missing', { list: problemText })
            : editing
              ? changes
                ? k('form.changes', { n: changes })
                : k('form.noChanges')
              : k('form.ready')}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={cancel}>
            {k('form.cancel')}
          </Button>
          <Button
            onClick={submit}
            disabled={save.isPending || (Boolean(editing) && !changes)}
          >
            {k(editing ? 'form.save' : 'form.create')}
          </Button>
        </div>
      </div>
    </div>
  )
}
