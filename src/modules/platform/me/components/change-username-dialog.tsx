import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { ApiError } from '@/core/api/api-error'
import { useChangeUsernameMutation } from '@/modules/platform/me/api/mutations'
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
import { isValidUsername, normalizeUsername } from '@/shared/lib/username'

const USERNAME_HINT =
  '3–32 characters: letters, numbers, dots, dashes or underscores, starting and ending with a letter or number.'

// The format only — the server alone knows the reserved names, and answers for them.
const schema = z.object({
  username: z.string().refine(isValidUsername, USERNAME_HINT),
  current_password: z.string().min(1, 'Required'),
})

type FormValues = z.infer<typeof schema>

interface ChangeUsernameDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The username today, or null when the account signs in by email only. */
  current: string | null
}

/**
 * Add or change your own username. The current password is re-verified, as for every
 * sign-in detail. A taken name is a 409 `identity_conflict`; when the server offers a free
 * alternative it becomes a one-tap suggestion.
 */
export function ChangeUsernameDialog({
  open,
  onOpenChange,
  current,
}: ChangeUsernameDialogProps) {
  const change = useChangeUsernameMutation()
  const [suggestion, setSuggestion] = useState<string | null>(null)
  const { register, handleSubmit, reset, setError, setValue, formState } =
    useForm<FormValues>({
      resolver: zodResolver(schema),
      defaultValues: { username: current ?? '', current_password: '' },
    })

  // Every opening starts clean — no stale password, error or suggestion from last time.
  useEffect(() => {
    if (!open) return
    reset({ username: current ?? '', current_password: '' })
    setSuggestion(null)
  }, [open, current, reset])

  async function onSubmit(values: FormValues) {
    try {
      await change.mutateAsync({
        username: normalizeUsername(values.username),
        current_password: values.current_password,
      })
      toast.success(current ? 'Username changed' : 'Username added')
      onOpenChange(false)
    } catch (e) {
      const err = e instanceof ApiError ? e : null
      if (err?.status === 401) {
        setError('current_password', {
          message: 'Your current password is incorrect',
        })
      } else if (err?.status === 409) {
        setError('username', { message: 'That username is already taken' })
        setSuggestion(err.meta?.suggestion ?? null)
      } else if (err?.status === 422) {
        // e.g. a reserved name — the server's sentence names the actual problem.
        setError('username', { message: err.errorDetail })
      } else if (err?.status === 429) {
        setError('root', {
          message: 'Too many attempts. Please wait a moment and try again.',
        })
      } else {
        setError('root', {
          message: err?.errorDetail ?? 'Could not save your username',
        })
      }
    }
  }

  const { errors } = formState

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {current ? 'Change username' : 'Add a username'}
            </DialogTitle>
            <DialogDescription>
              Sign in with your username instead of an email, on every NAFRI
              app. It must be unique across NAFRI.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="me-username">Username</Label>
            <Input
              id="me-username"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('username')}
            />
            {errors.username ? (
              <p className="text-destructive text-xs">
                {errors.username.message}
              </p>
            ) : (
              <p className="text-muted-foreground text-xs">{USERNAME_HINT}</p>
            )}
            {suggestion ? (
              <p className="text-muted-foreground text-xs">
                Try{' '}
                <button
                  type="button"
                  className="font-medium text-primary underline-offset-2 hover:underline"
                  onClick={() => {
                    setValue('username', suggestion, { shouldValidate: true })
                    setSuggestion(null)
                  }}
                >
                  {suggestion}
                </button>
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="me-username-pw">Current password</Label>
            <Input
              id="me-username-pw"
              type="password"
              autoComplete="current-password"
              {...register('current_password')}
            />
            {errors.current_password ? (
              <p className="text-destructive text-xs">
                {errors.current_password.message}
              </p>
            ) : null}
          </div>

          {errors.root ? (
            <p className="text-destructive text-sm">{errors.root.message}</p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={change.isPending}>
              {current ? 'Change username' : 'Add username'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
