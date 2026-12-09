import { KeyRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useRole } from '@/modules/roles/api/queries'
import { PermissionView } from '@/modules/roles/components/permission-view'
import { useMatrix } from '@/modules/roles/hooks/use-matrix'
import { allCodes, countIn } from '@/modules/roles/model/roles.rules'
import { Button } from '@/shared/components/ui/button'
import type { Member } from '../model/types'

/** What the account may do — its role's permissions, shown with the roles module's matrix. */
export function AccessTab({
  member: m,
  onEditRole,
}: {
  member: Member
  onEditRole?: () => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  const role = useRole(m.role_id ?? undefined).data
  const { matrix, total, ready } = useMatrix()
  const granted = new Set(role?.is_active ? role.permission_codes : [])
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        {role && (
          <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 font-semibold text-primary text-xs">
            {role.name}
          </span>
        )}
        <span className="grow text-muted-foreground text-sm">
          {role && !role.is_active
            ? k('roleInactive')
            : k('permTotal', { n: countIn(allCodes(matrix), granted), total })}
        </span>
        {onEditRole && (
          <Button size="sm" variant="outline" onClick={onEditRole}>
            <KeyRound className="mr-1 size-4" />
            {k('editRole')}
          </Button>
        )}
      </div>
      {ready && <PermissionView matrix={matrix} granted={granted} />}
    </div>
  )
}
