import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { usePlatformRolesQuery } from '@/modules/platform/roles/api/queries'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { userLabel } from '@/shared/lib/user-label'

import type { PlatformMember } from '../api/types'

export type ChangeRoleDialogProps = {
  member: PlatformMember | null
  open: boolean
  onOpenChange: (open: boolean) => void
  isPending: boolean
  onConfirm: (member: PlatformMember, roleId: string) => void
}

export function ChangeRoleDialog({
  member,
  open,
  onOpenChange,
  isPending,
  onConfirm,
}: ChangeRoleDialogProps) {
  const { t } = useTranslation()
  const { data: roles = [] } = usePlatformRolesQuery()
  const [roleId, setRoleId] = React.useState('')

  // Seed once per open; ignore `member` identity churn from a background refetch.
  React.useEffect(() => {
    if (open) setRoleId(member?.role?.id ?? '')
  }, [open, member?.role?.id])

  const unchanged = roleId === member?.role?.id
  const valid = !!roleId && !unchanged

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('users.roleDialog.title')}</DialogTitle>
          <DialogDescription>
            {member
              ? t('users.roleDialog.description', {
                  name: userLabel(member),
                })
              : ''}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <label
            htmlFor="change-role"
            className="font-medium text-sm text-foreground"
          >
            {t('users.roleDialog.roleLabel')}
          </label>
          <Select value={roleId} onValueChange={setRoleId}>
            <SelectTrigger id="change-role" className="w-full">
              <SelectValue
                placeholder={t('users.roleDialog.rolePlaceholder')}
              />
            </SelectTrigger>
            <SelectContent>
              {roles.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('users.cancel')}
          </Button>
          <Button
            disabled={!valid || isPending}
            onClick={() => member && onConfirm(member, roleId)}
          >
            {t('users.roleDialog.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
