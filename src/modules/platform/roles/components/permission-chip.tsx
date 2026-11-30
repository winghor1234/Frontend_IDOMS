import type { ComponentProps } from 'react'

import type {
  ActionTone,
  PermissionTag,
} from '@/modules/platform/roles/lib/permission-catalog'
import { usePermissionLabels } from '@/modules/platform/roles/lib/permission-labels'
import { Badge } from '@/shared/components/ui/badge'

type BadgeVariant = ComponentProps<typeof Badge>['variant']

const TONE_BADGE: Record<ActionTone, BadgeVariant> = {
  neutral: 'muted',
  info: 'info',
  warn: 'warning',
  danger: 'destructive',
}

const TAG_BADGE: Record<Exclude<PermissionTag, 'danger'>, BadgeVariant> = {
  approval: 'info',
  legacy: 'outline',
}

/** One resolved permission code as a resource + action + tag chip. */
export function PermissionChip({
  code,
  description,
}: {
  code: string
  description?: string | null
}) {
  const { resolve, tagLabel } = usePermissionLabels()
  const res = resolve(code, description)

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2 py-1">
      <span className="text-sm">{res.resourceLabel}</span>
      <Badge variant={TONE_BADGE[res.actionTone]} size="sm">
        {res.actionLabel}
      </Badge>
      {res.tags
        .filter((tg): tg is Exclude<PermissionTag, 'danger'> => tg !== 'danger')
        .map((tg) => (
          <Badge key={tg} variant={TAG_BADGE[tg]} size="sm">
            {tagLabel(tg)}
          </Badge>
        ))}
    </span>
  )
}
