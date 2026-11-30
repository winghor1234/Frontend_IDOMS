import { TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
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

function removeErrorMessage(e: unknown): string {
  if (ApiError.isApiError(e)) {
    if (e.status === 401) return 'Your current password is incorrect'
    if (e.status === 429)
      return 'Too many attempts. Please wait a moment and try again.'
    // 400: no username to sign in with, or no email left — the server says which.
    return e.errorDetail
  }
  return e instanceof Error ? e.message : 'Could not remove your email'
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
      setError('Enter your current password')
      return
    }
    remove.mutate(password, {
      onSuccess: () => {
        toast.success('Email removed')
        onOpenChange(false)
      },
      onError: (e) => setError(removeErrorMessage(e)),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove your email?</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{email}</span> will no
            longer sign you in. You'll sign in with{' '}
            <span className="font-medium text-foreground">@{username}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <p>
            "Forgot password" will stop working for you — it sends the reset
            link by email. If you forget your password, only your manager can
            reset it.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="remove-email-pw">Current password</Label>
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
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={confirm}
            isLoading={remove.isPending}
          >
            Remove email
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
