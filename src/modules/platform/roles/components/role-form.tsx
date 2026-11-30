import { zodResolver } from '@hookform/resolvers/zod'
import { AlignLeft, Lock, Tag } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import type { PlatformRole } from '@/modules/platform/roles/api/types'
import { PermissionMatrix } from '@/modules/platform/roles/components/permission-matrix'
import {
  moduleOrder,
  parsePermission,
} from '@/modules/platform/roles/lib/permission-catalog'
import { usePermissionLabels } from '@/modules/platform/roles/lib/permission-labels'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'

export type RoleFormValues = {
  name: string
  description?: string
  permission_codes: string[]
}

type RoleFormProps = {
  mode: 'create' | 'edit'
  /** Existing role when editing; seeds defaults and locks system roles. */
  role?: PlatformRole | null
  onSubmit: (values: RoleFormValues) => void | Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

/**
 * Shared role editor used by the create and edit pages. Full-width layout: an
 * identity hero + live summary on top, the accordion permission matrix below,
 * and a sticky action bar. System roles render fully read-only.
 */
export function RoleForm({
  mode,
  role,
  onSubmit,
  onCancel,
  isLoading,
}: RoleFormProps) {
  const { t } = useTranslation()
  const { moduleLabel, moduleIcon } = usePermissionLabels()
  const locked = role?.is_system ?? false

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().min(2, t('roles.form.errName')),
        description: z.string().optional(),
        permission_codes: z
          .array(z.string())
          .min(1, t('roles.form.errPermissions')),
      }),
    [t]
  )

  const { register, control, handleSubmit, watch, formState } =
    useForm<RoleFormValues>({
      resolver: zodResolver(schema),
      defaultValues: {
        name: role?.name ?? '',
        description: role?.description ?? '',
        permission_codes: role?.permission_codes ?? [],
      },
    })

  const codes = watch('permission_codes') ?? []

  const touchedModules = useMemo(() => {
    const counts = new Map<string, number>()
    for (const c of codes) {
      const m = parsePermission(c).module
      counts.set(m, (counts.get(m) ?? 0) + 1)
    }
    return [...counts.entries()].sort(
      (a, b) => moduleOrder(a[0]) - moduleOrder(b[0])
    )
  }, [codes])

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {locked && (
        <div className="surface flex items-start gap-3 p-4">
          <span className="icon-tile size-9">
            <Lock className="size-4" />
          </span>
          <div>
            <p className="font-medium text-sm">{t('roles.form.lockedTitle')}</p>
            <p className="text-muted-foreground text-sm">
              {t('roles.form.lockedDescription')}
            </p>
          </div>
        </div>
      )}

      {/* Identity hero + live summary */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface-hero space-y-4 p-5 lg:col-span-2">
          <div className="space-y-1">
            <p className="text-eyebrow">{t('roles.form.detailsTitle')}</p>
            <p className="text-muted-foreground text-sm">
              {t('roles.form.detailsDescription')}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="role-name">{t('roles.form.nameLabel')}</Label>
            <div className="relative max-w-md">
              <Tag
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                id="role-name"
                placeholder={t('roles.form.namePlaceholder')}
                disabled={locked}
                aria-invalid={Boolean(formState.errors.name)}
                aria-describedby="role-name-hint"
                className="pl-9"
                {...register('name')}
              />
            </div>
            {formState.errors.name ? (
              <p className="text-red-600 text-xs">
                {formState.errors.name.message}
              </p>
            ) : (
              <p id="role-name-hint" className="text-muted-foreground text-xs">
                {t('roles.form.nameHint')}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label htmlFor="role-desc">
                {t('roles.form.descriptionLabel')}
              </Label>
              <Badge
                variant="muted"
                className="px-1.5 py-0 font-medium text-[10px] uppercase tracking-wide"
              >
                {t('roles.form.optional')}
              </Badge>
            </div>
            <div className="relative max-w-md">
              <AlignLeft
                className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground"
                aria-hidden
              />
              <Textarea
                id="role-desc"
                rows={3}
                placeholder={t('roles.form.descriptionPlaceholder')}
                disabled={locked}
                aria-describedby="role-desc-hint"
                className="pl-9"
                {...register('description')}
              />
            </div>
            <p id="role-desc-hint" className="text-muted-foreground text-xs">
              {t('roles.form.descriptionHint')}
            </p>
          </div>
        </div>

        <div className="surface space-y-4 p-5">
          <p className="text-eyebrow">{t('roles.form.summaryTitle')}</p>
          <div className="flex items-end gap-6">
            <div>
              <div className="font-semibold text-3xl tabular-nums">
                {codes.length}
              </div>
              <div className="text-muted-foreground text-xs">
                {t('roles.form.summaryPermissions')}
              </div>
            </div>
            <div>
              <div className="font-semibold text-3xl tabular-nums">
                {touchedModules.length}
              </div>
              <div className="text-muted-foreground text-xs">
                {t('roles.form.summaryModules')}
              </div>
            </div>
          </div>
          {touchedModules.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t('roles.form.summaryEmpty')}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {touchedModules.map(([key, count]) => {
                const Icon = moduleIcon(key)
                return (
                  <li key={key} className="flex items-center gap-2 text-sm">
                    <span className="icon-tile size-6">
                      <Icon className="size-3.5" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {moduleLabel(key)}
                    </span>
                    <Badge variant="secondary" className="tabular-nums">
                      {count}
                    </Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Permissions */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-semibold text-lg">
            {t('roles.form.permissionsTitle')}
          </h2>
          <p className="text-muted-foreground text-sm">
            {t('roles.form.permissionsDescription')}
          </p>
        </div>
        <Controller
          control={control}
          name="permission_codes"
          render={({ field }) => (
            <PermissionMatrix
              value={field.value}
              onChange={field.onChange}
              disabled={locked}
            />
          )}
        />
      </section>

      {/* Sticky action bar — pinned within the scroll container */}
      <div className="-mx-6 sticky bottom-0 z-10 mt-2 border-t bg-background/85 px-6 py-3 backdrop-blur">
        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground text-sm">
            {formState.errors.permission_codes ? (
              <span className="text-red-600">
                {formState.errors.permission_codes.message}
              </span>
            ) : (
              t('roles.form.stickySummary', {
                perms: codes.length,
                modules: touchedModules.length,
              })
            )}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              {t('roles.form.cancel')}
            </Button>
            <Button type="submit" disabled={isLoading || locked}>
              {isLoading
                ? t('roles.form.saving')
                : mode === 'edit'
                  ? t('roles.form.saveChanges')
                  : t('roles.form.createRole')}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
