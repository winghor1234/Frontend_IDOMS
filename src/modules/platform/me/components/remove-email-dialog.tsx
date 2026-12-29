import { TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ApiError } from '@/core/api/api-error'
import { useRemoveEmailMutation } from '@/modules/platform/me/api/mutations'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

function removeErrorMessage(e: unknown, k: (key: string) => string): string {
  if (ApiError.isApiError(e)) {
    if (e.status === 401) return k('common.wrongPassword')
    if (e.status === 429) return k('common.tooMany')
    // 400: no username to sign in with, or no email left — the server says which.
    return e.errorDetail
  }
  return e instanceof Error ? e.message : k('removeEmail.fail')
}

interface RemoveEmailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  email: string
  /** What the person signs in with afterwards. The section only offers removal with one. */
  username: string
}

/**
 * Take the email off your own account. Offered only when a username is left to sign in
 * with — and it says plainly what goes with it: self-service "Forgot password" mails a
 * link, so after this only a manager can reset the password.
 */
export function RemoveEmailDialog({
  open,
  onOpenChange,
  email,
  username,
}: RemoveEmailDialogProps) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.me' })
  const remove = useRemoveEmailMutation()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setPassword('')
    setError(null)
  }, [open])

  function confirm() {
    if (!password) {
      setError(k('common.enterPassword'))
      return
    }
    remove.mutate(password, {
      onSuccess: () => {
        toast.success(k('removeEmail.removed'))
        onOpenChange(false)
      },
      onError: (e) => setError(removeErrorMessage(e, k)),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{k('removeEmail.title')}</DialogTitle>
          <DialogDescription>
            {k('removeEmail.desc', { email, username })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <p>{k('removeEmail.warn')}</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="remove-email-pw">{k('common.currentPassword')}</Label>
          <Input
            id="remove-email-pw"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirm()
            }}
          />
          {error ? <p className="text-destructive text-xs">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {k('common.cancel')}
          </Button>
          <Button
            variant="destructive"
            onClick={confirm}
            isLoading={remove.isPending}
          >
            {k('email.remove')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
