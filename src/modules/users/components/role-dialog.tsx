import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import type { Role } from '@/modules/roles/model/types'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

/**
 * One role per account (the backend keeps a single `role_id`); inactive roles cannot be
 * assigned, so they are not offered.
 */
export function RoleChips({
  roles,
  value,
  onChange,
  label,
}: {
  roles: Role[]
  value: string
  onChange: (id: string) => void
  label: string
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  return (
    <fieldset aria-label={label} className="m-0 flex flex-wrap gap-2">
      {roles
        .filter((r) => r.is_active)
        .map((r) => (
          <button
            key={r.id}
            type="button"
            aria-pressed={value === r.id}
            onClick={() => onChange(r.id)}
            className={cn(
              'rounded-full border px-3 py-1 text-sm',
              'aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary'
            )}
          >
            {r.name}{' '}
            <span className="text-muted-foreground text-xs">
              {k('permCount', { n: r.permission_codes.length })}
            </span>
          </button>
        ))}
    </fieldset>
  )
}

export function RoleDialog({
  open,
  name,
  roles,
  current,
  busy,
  onCancel,
  onSave,
}: {
  open: boolean
  name: string
  roles: Role[]
  current: string
  busy: boolean
  onCancel: () => void
  onSave: (roleId: string) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.roleDialog',
  })
  const [pick, setPick] = useState(current)
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{k('title', { name })}</DialogTitle>
          <DialogDescription>{k('hint')}</DialogDescription>
        </DialogHeader>
        <RoleChips
          roles={roles}
          value={pick}
          onChange={setPick}
          label={k('title', { name })}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {k('cancel')}
          </Button>
          <Button
            disabled={busy || !pick || pick === current}
            onClick={() => onSave(pick)}
          >
            {k('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
