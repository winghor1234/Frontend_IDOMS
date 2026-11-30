import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ImageInput } from '@/shared/components/image-editor'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { formatMaxImageSize } from '@/shared/lib/image-accept'

import {
  useDeleteOrganizationLogoMutation,
  useUploadOrganizationLogoMutation,
} from '../api/mutations'

interface OrganizationLogoDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Signed URL from `/organizations/me`; null when the org has no logo. */
  logoUrl: string | null | undefined
  /** First letter of the org name, shown while there is no logo. */
  fallbackInitial?: string
}

/**
 * Upload / replace / remove the organization logo.
 *
 * Both writes hit the server immediately (no draft state to lose) and return the
 * full org row with a freshly-signed `logo_url`, which the mutations fold into the
 * `['organizations']` cache and the auth store — so the hero behind this dialog
 * updates the moment it closes, with no refetch.
 */
export function OrganizationLogoDialog({
  open,
  onOpenChange,
  logoUrl,
  fallbackInitial,
}: OrganizationLogoDialogProps) {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)

  const upload = useUploadOrganizationLogoMutation()
  const remove = useDeleteOrganizationLogoMutation()
  const busy = upload.isPending || remove.isPending

  // A validation message from the previous visit is stale the next time the dialog
  // opens — the file it referred to was never sent anywhere.
  useEffect(() => {
    if (open) setError(null)
  }, [open])

  // Type and size are validated inside `ImageInput` against the same shared constants, so this
  // only has to handle the network failure.
  async function onFile(file: File) {
    setError(null)
    try {
      await upload.mutateAsync(file)
      toast.success(t('organization.logo.uploaded'))
    } catch (e) {
      const message =
        e instanceof Error ? e.message : t('organization.logo.uploadFailed')
      setError(message)
      toast.error(message)
    }
  }

  async function onRemove() {
    setError(null)
    try {
      await remove.mutateAsync()
      toast.success(t('organization.logo.removed'))
    } catch (e) {
      const message =
        e instanceof Error ? e.message : t('organization.logo.removeFailed')
      setError(message)
      toast.error(message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('organization.logo.title')}</DialogTitle>
          <DialogDescription>
            {t('organization.logo.description')}
          </DialogDescription>
        </DialogHeader>

        {/*
          The logo renders `object-cover` in a square everywhere it appears, so a 1:1 crop is
          exactly what the user should be choosing — this is the call site that gains most from
          the editor. `fallbackInitial` is no longer drawn here: the dropzone's own empty state
          says what to do, where a grey letter said nothing.
        */}
        <ImageInput
          value={null}
          existingUrl={logoUrl ?? null}
          existingFileName={
            fallbackInitial ? `${fallbackInitial}-logo` : 'logo'
          }
          aspect={1}
          fit="cover"
          disabled={busy}
          onChange={({ file, removed }) => {
            if (file) void onFile(file)
            else if (removed) void onRemove()
          }}
        />
        <p className="text-muted-foreground text-xs">
          {t('organization.logo.hint', { size: formatMaxImageSize() })}
        </p>
        {error && <p className="text-destructive text-xs">{error}</p>}

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {t('organization.logo.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
