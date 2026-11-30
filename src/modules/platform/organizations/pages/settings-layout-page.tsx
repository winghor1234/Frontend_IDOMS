import { zodResolver } from '@hookform/resolvers/zod'
import { Outlet, useNavigate, useParams } from '@tanstack/react-router'
import { Building2 } from 'lucide-react'
import * as React from 'react'
import type { FieldErrors } from 'react-hook-form'
import { type Resolver, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { PERMISSIONS } from '@/core/constants/permissions'
import { useCan } from '@/core/permissions/permission-hooks'
import { useUpdateOrganizationMutation } from '@/modules/platform/organizations/api/mutations'
import {
  type PlatformOrganization,
  usePlatformOrganizationQuery,
} from '@/modules/platform/organizations/api/queries'
import { OrganizationHero } from '@/modules/platform/organizations/components/editor/organization-hero'
import { SettingsNavRail } from '@/modules/platform/organizations/components/settings/settings-nav-rail'
import {
  mapOrganizationToForm,
  toOrganizationApiPayload,
} from '@/modules/platform/organizations/model/mappers'
import {
  buildOrganizationFormSchema,
  type OrganizationFormValues,
} from '@/modules/platform/organizations/model/schema'
import { firstSectionWithError } from '@/modules/platform/organizations/settings/section-fields'
import {
  resolveSectionSlug,
  type SettingsSectionId,
} from '@/modules/platform/organizations/settings/sections'
import { useSettingsStatus } from '@/modules/platform/organizations/settings/settings-status'
import { FormProvider } from '@/shared/components/form'
import { PageHeader } from '@/shared/components/layout/page-header'
import { ErrorState } from '@/shared/components/states/error-state'
import { NoAccessState } from '@/shared/components/states/no-access-state'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { useLeaveGuard } from '@/shared/hooks/use-leave-guard'

/**
 * The merged Settings page — organization identity, regional defaults, tax & billing,
 * account facts, and language, behind one vertical tab rail.
 *
 * The form lives HERE, in the
 * layout route, rather than in the per-section route: section routes unmount on tab change
 * (`<Outlet/>` swaps them), so a form living there would discard edits on every tab switch.
 * Every card reads the form via `useFormContext`, so re-parenting them into tabs needs no
 * edits to the cards themselves.
 */
export function SettingsLayoutPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { section: rawSection } = useParams({ strict: false })
  const activeSection: SettingsSectionId = resolveSectionSlug(rawSection ?? '')

  const canManage = useCan(PERMISSIONS.ORGS_MANAGE)
  const {
    data: org,
    isLoading,
    isError,
    refetch,
  } = usePlatformOrganizationQuery()
  const update = useUpdateOrganizationMutation()

  const schema = React.useMemo(() => buildOrganizationFormSchema(t), [t])
  const methods = useForm<OrganizationFormValues>({
    resolver: zodResolver(
      schema
    ) as unknown as Resolver<OrganizationFormValues>,
    defaultValues: mapOrganizationToForm(org),
  })

  // Re-seed when the query refetches (another tab saved, or the logo dialog wrote a fresh
  // org into the cache). `reset` also clears `isDirty`, which is what re-disables Save
  // after a successful write.
  React.useEffect(() => {
    if (org) methods.reset(mapOrganizationToForm(org))
  }, [org, methods])

  const isDirty = methods.formState.isDirty
  const busy = update.isPending

  useLeaveGuard({
    when: isDirty,
    // Switching between Settings tabs is not "leaving" the unsaved form — only a navigation
    // that actually exits `/platform/settings/*` should prompt.
    ignore: ({ next }) => next.pathname.startsWith('/platform/settings'),
  })

  const onValid = React.useCallback(
    async (values: OrganizationFormValues) => {
      try {
        await update.mutateAsync(toOrganizationApiPayload(values))
        toast.success(t('organization.page.saved'))
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : t('organization.page.saveFailed')
        )
      }
    },
    [update, t]
  )

  const onInvalid = React.useCallback(
    (errors: FieldErrors<OrganizationFormValues>) => {
      const target = firstSectionWithError(errors)
      if (target && target !== activeSection) {
        navigate({
          to: '/platform/settings/$section',
          params: { section: target },
        })
      }
      toast.error(t('organization.settings.fixErrors'))
    },
    [navigate, activeSection, t]
  )

  // ⌘/Ctrl+S submits the form from anywhere on the page, matching the shortcut an operator
  // already expects from every native settings dialog.
  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (isDirty && !busy) void methods.handleSubmit(onValid, onInvalid)()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [methods, isDirty, busy, onValid, onInvalid])

  if (!canManage) {
    return <NoAccessState message={t('organization.page.noAccess')} />
  }

  return (
    <div className="mx-auto max-w-[70rem] pb-10">
      <PageHeader
        icon={<Building2 aria-hidden />}
        eyebrow={t('organization.settings.eyebrow')}
        title={t('organization.settings.pageTitle')}
        description={t('organization.settings.pageDescription')}
      />

      {isLoading || !org ? (
        <SettingsPageSkeleton />
      ) : isError ? (
        <ErrorState
          title={t('organization.settings.loadErrorTitle')}
          message={t('organization.settings.loadErrorMessage')}
          retryLabel={t('organization.settings.retry')}
          onRetry={() => refetch()}
        />
      ) : (
        <FormProvider
          methods={methods}
          onSubmit={onValid}
          onInvalid={onInvalid}
        >
          <OrganizationHero org={org} />
          <SettingsBody org={org} activeSection={activeSection} />

          <div className="-mx-1 sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-2 border-border/60 border-t bg-background/95 px-1 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
            <p className="px-1 text-muted-foreground text-sm">
              {isDirty ? t('organization.settings.unsaved') : null}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                disabled={!isDirty || busy}
                onClick={() => methods.reset(mapOrganizationToForm(org))}
              >
                {t('organization.form.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={!isDirty || busy}
                isLoading={busy}
              >
                {t('organization.form.save')}
              </Button>
            </div>
          </div>
        </FormProvider>
      )}
    </div>
  )
}

function SettingsBody({
  org,
  activeSection,
}: {
  org: PlatformOrganization
  activeSection: SettingsSectionId
}) {
  const status = useSettingsStatus(org)
  return (
    <div className="mt-6 flex flex-wrap items-start gap-6">
      <SettingsNavRail active={activeSection} status={status} />
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}

function SettingsPageSkeleton() {
  return (
    <div className="mt-6 space-y-6">
      <Skeleton className="h-48 w-full rounded-2xl" />
      <div className="flex flex-wrap items-start gap-6">
        <Skeleton className="h-96 w-full rounded-2xl lg:w-[264px] lg:shrink-0" />
        <Skeleton className="h-96 min-w-0 flex-1 rounded-xl" />
      </div>
    </div>
  )
}
