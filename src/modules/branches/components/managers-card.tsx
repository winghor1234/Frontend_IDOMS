import { AlertTriangle, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { SimpleSelect } from '@/modules/common/components/field'
import { useUsers } from '@/modules/users/api/queries'
import { displayName, initialOf } from '@/modules/users/model/users.rules'
import { Button } from '@/shared/components/ui/button'
import { branchesApi } from '../api/client'
import { useBranchWrite } from '../api/queries'
import type { BranchDetail, BranchManager } from '../model/types'

type ManagerEdit =
  | { kind: 'add'; userId: string; name: string }
  | { kind: 'remove'; userId: string; name: string }

/** ຫົວໜ້າສາຂາ: the current heads, and a picker of active staff to add one. */
export function ManagersCard({ branch }: { branch: BranchDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches.detail',
  })
  const [pick, setPick] = useState('')
  const staff = useUsers({ limit: 200, offset: 0, status: 'ACTIVE' }).data
  const write = useBranchWrite((e: ManagerEdit) =>
    e.kind === 'add'
      ? branchesApi.addManager(branch.id, e.userId)
      : branchesApi.removeManager(branch.id, e.userId)
  )
  const taken = new Set(branch.managers.map((m) => m.user_id))
  const options = (staff?.items ?? [])
    .filter((m) => m.accepted_at && !taken.has(m.id))
    .map((m) => ({ value: m.id, label: displayName(m) }))

  async function save(e: ManagerEdit) {
    try {
      await write.mutateAsync(e)
      toast.success(
        t(
          `modules.branches.toast.${e.kind === 'add' ? 'mgrAdded' : 'mgrRemoved'}`,
          {
            name: e.name,
          }
        )
      )
      setPick('')
    } catch (err) {
      toast.error(errorText(err, t('modules.common.loadError')))
    }
  }

  const nameOf = (m: BranchManager) => m.name || m.email || '—'
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h3 className="m-0 font-bold text-sm">{k('managers')}</h3>
        <span className="text-muted-foreground text-xs">
          {k('mgrCount', { n: branch.managers.length })}
        </span>
      </div>
      {branch.managers.map((m) => (
        <div
          key={m.user_id}
          className="flex items-center gap-2 border-b px-4 py-2.5 text-sm"
        >
          <span className="grid size-8 place-items-center rounded-full bg-muted font-semibold">
            {initialOf({ name: m.name, username: null, email: m.email })}
          </span>
          <span className="min-w-0 grow truncate font-semibold">
            {nameOf(m)}
          </span>
          <Button
            size="icon"
            variant="ghost"
            aria-label={k('removeMgr', { name: nameOf(m) })}
            disabled={write.isPending}
            onClick={() =>
              save({ kind: 'remove', userId: m.user_id, name: nameOf(m) })
            }
          >
            <X className="size-4" />
          </Button>
        </div>
      ))}
      <div className="space-y-3 px-4 py-3">
        {!branch.managers.length && (
          <Banner tone="warn" icon={AlertTriangle}>
            {k('noManagers')}
          </Banner>
        )}
        <div className="flex gap-2">
          <div className="min-w-0 grow">
            <SimpleSelect
              value={pick}
              placeholder={k('pickUser')}
              options={options}
              onChange={setPick}
            />
          </div>
          <Button
            variant="outline"
            disabled={!pick || write.isPending}
            onClick={() =>
              save({
                kind: 'add',
                userId: pick,
                name: options.find((o) => o.value === pick)?.label ?? '',
              })
            }
          >
            {k('addMgr')}
          </Button>
        </div>
      </div>
    </section>
  )
}
