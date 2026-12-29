import { zodResolver } from '@hookform/resolvers/zod'
import { User as UserIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'

import { authStore } from '@/core/auth/auth-store'
import {
  useDeleteAvatarMutation,
  useUpdateMeProfileMutation,
  useUploadAvatarMutation,
} from '@/modules/platform/me/api/mutations'
import { ChangeUsernameDialog } from '@/modules/platform/me/components/change-username-dialog'
import { SectionCard } from '@/shared/components/layout/section-card'
import { AvatarUpload } from '@/shared/components/ui/avatar-upload'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import {
  ACCEPTED_FORMATS_LABEL,
  isAcceptedImageFile,
} from '@/shared/lib/image-accept'
import { usernameHandle } from '@/shared/lib/user-label'

const schema = z.object({
  name: z.string().max(120).optional(),
  bio: z.string().max(500).optional(),
  phone: z.string().max(40).optional(),
})

type FormValues = z.infer<typeof schema>

export function ProfileSection() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.me' })
  const user = authStore((s) => s.user)
  const updateProfile = useUpdateMeProfileMutation()
  const uploadAvatar = useUploadAvatarMutation()
  const deleteAvatar = useDeleteAvatarMutation()
  const [usernameOpen, setUsernameOpen] = useState(false)

  const { register, handleSubmit, reset, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', bio: '', phone: '' },
  })

  useEffect(() => {
    if (user)
      reset({
        name: user.name ?? '',
        bio: user.bio ?? '',
        phone: user.phone ?? '',
      })
  }, [user, reset])

  async function onSubmit(values: FormValues) {
    try {
      // A cleared field is sent as null (the service stores null, not "").
      await updateProfile.mutateAsync({
        name: values.name?.trim() ? values.name.trim() : null,
        bio: values.bio?.trim() ? values.bio.trim() : null,
        phone: values.phone?.trim() ? values.phone.trim() : null,
      })
      toast.success(k('profile.saved'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : k('common.failedSave'))
    }
  }

  async function handleRemoveAvatar() {
    try {
      await deleteAvatar.mutateAsync()
      toast.success(k('profile.photoRemoved'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : k('profile.photoRemoveFail'))
    }
  }

  if (!user) return null

  return (
    <SectionCard
      icon={<UserIcon />}
      title={k('profile.title')}
      description={k('profile.desc')}
      contentClassName="space-y-5"
    >
      <div className="space-y-2 border-red-500 border-2">
        <Label>{k('profile.photo')}</Label>
        <AvatarUpload
          value={user.avatar_url}
          onUpload={async (file) => {
            if (!isAcceptedImageFile(file)) {
              throw new Error(
                k('profile.badImage', { formats: ACCEPTED_FORMATS_LABEL })
              )
            }
            const updated = await uploadAvatar.mutateAsync(file)
            toast.success(k('profile.photoUpdated'))
            return updated.avatar_url ?? ''
          }}
          onChange={(next) => {
            if (next === null) void handleRemoveAvatar()
          }}
        k={k}
        />
      </div>

      {/* A sign-in detail, so it changes behind the current password — not in the form below. */}
      <div className=" flex items-center justify-between gap-3 rounded-lg border p-3">
        <div className="min-w-0 space-y-0.5">
          <p className="font-medium text-sm">{k('profile.username')}</p>
          <p className="truncate text-muted-foreground text-sm">
            {usernameHandle(user.username) ?? k('profile.usernameNone')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => setUsernameOpen(true)}
        >
          {user.username ? k('profile.change') : k('profile.addUsername')}
        </Button>
      </div>
      <ChangeUsernameDialog
        open={usernameOpen}
        onOpenChange={setUsernameOpen}
        current={user.username ?? null}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="me-name">{k('profile.name')}</Label>
            <Input id="me-name" {...register('name')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="me-phone">{k('profile.phone')}</Label>
            <Input id="me-phone" {...register('phone')} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="me-bio">{k('profile.bio')}</Label>
          <Textarea
            id="me-bio"
            rows={3}
            placeholder={k('profile.bioPh')}
            {...register('bio')}
          />
          {formState.errors.bio && (
            <p className="text-destructive text-xs">
              {formState.errors.bio.message}
            </p>
          )}
        </div>
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={!formState.isDirty || updateProfile.isPending}
            isLoading={updateProfile.isPending}
          >
            {k('profile.save')}
          </Button>
        </div>
      </form>
    </SectionCard>
  )
}
