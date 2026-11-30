import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { usePermissionsQuery } from '@/modules/platform/roles/api/queries'
import {
  moduleOrder,
  parsePermission,
} from '@/modules/platform/roles/lib/permission-catalog'
import { usePermissionLabels } from '@/modules/platform/roles/lib/permission-labels'
import { Badge } from '@/shared/components/ui/badge'

import { PermissionChip } from './permission-chip'

/** Read-only, humanized grouped view of a role's granted permissions. */
export function PermissionSummaryList({ codes }: { codes: string[] }) {
  const { t } = useTranslation()
  const { data: permissions = [] } = usePermissionsQuery()
  const { moduleLabel, moduleIcon } = usePermissionLabels()

  const descByCode = useMemo(
    () => new Map(permissions.map((p) => [p.code, p.description])),
    [permissions]
  )

  const grouped = useMemo(() => {
    const byModule = new Map<string, string[]>()
    for (const c of codes) {
      const m = parsePermission(c).module
      const arr = byModule.get(m)
      if (arr) arr.push(c)
      else byModule.set(m, [c])
    }
    return [...byModule.entries()]
      .map(([key, list]) => ({
        key,
        codes: [...list].sort((a, b) =>
          parsePermission(a).resourceKey.localeCompare(
            parsePermission(b).resourceKey
          )
        ),
      }))
      .sort((a, b) => moduleOrder(a.key) - moduleOrder(b.key))
  }, [codes])

  if (codes.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        {t('roles.detail.noPermissions')}
      </p>
    )
  }

  return (
    <div className="space-y-5">
      {grouped.map(({ key, codes: moduleCodes }) => {
        const Icon = moduleIcon(key)
        return (
          <div key={key}>
            <div className="mb-2 flex items-center gap-2">
              <span className="icon-tile size-7">
                <Icon className="size-3.5" />
              </span>
              <h4 className="font-medium text-sm">{moduleLabel(key)}</h4>
              <Badge variant="secondary" className="tabular-nums">
                {moduleCodes.length}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {moduleCodes.map((code) => (
                <PermissionChip
                  key={code}
                  code={code}
                  description={descByCode.get(code)}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
