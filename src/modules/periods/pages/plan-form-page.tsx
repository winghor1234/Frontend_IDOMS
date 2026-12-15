import { Link, useParams } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { usePeriod } from '../api/queries'
import { PlanFormSections } from '../components/plan-form-sections'
import { PlanPreview } from '../components/plan-preview'
import { type PlanFormState, usePlanForm } from '../hooks/use-plan-form'
import { planCycles } from '../model/period.rules'
import type { PeriodDetail } from '../model/types'

/** `/periods/new` (design `Per_Create`). */
export function PlanCreatePage() {
  return <PlanFormView />
}

/** `/periods/$periodId/edit` — edits the plan the period belongs to. */
export function PlanEditPage() {
  const { t } = useTranslation()
  const { periodId } = useParams({ from: '/_app/periods/$periodId/edit' })
  const { data, isLoading, isError, refetch } = usePeriod(periodId)
  if (isLoading) return <LoadingState />
  if (isError || !data)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )
  return <PlanFormView period={data} />
}

function PlanFormView({ period }: { period?: PeriodDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  const s = usePlanForm(period?.plan)
  const readOnly = !useCan('periods.manage')

  return (
    <div className="space-y-5 pb-20">
      <DetailTitle
        listTo="/periods"
        listLabel={k('title')}
        trail={
          period && (
            <Link
              to="/periods/$periodId"
              params={{ periodId: period.id }}
              className="hover:text-foreground"
            >
              {period.code} ›
            </Link>
          )
        }
        current={period ? k('form.crumbEdit') : k('form.crumbCreate')}
        backLabel={t('modules.common.back')}
        title={
          period
            ? k('form.editTitle', { name: period.plan.name })
            : k('form.createTitle')
        }
        sub={k('form.description')}
      />
      {readOnly && (
        <Banner tone="warn" icon={Lock}>
          {k('form.locked')}
        </Banner>
      )}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <PlanFormSections s={s} readOnly={readOnly} />
        <PlanPreview form={s.form} />
      </div>
      {!readOnly && <SaveBar s={s} cancelTo={period?.id} />}
    </div>
  )
}

/** Sticky bar: what is missing, cancel, save as draft (draft plans only) and publish / save. */
function SaveBar({ s, cancelTo }: { s: PlanFormState; cancelTo?: string }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.form',
  })
  const [asking, setAsking] = useState(false)
  const missing = s.problems.map((p) => k(`problem.${p}`)).join(', ')
  const blocked = s.problems.length > 0 || (!s.isNew && !s.dirty)
  const status = s.problems.length
    ? k('lacking', { list: missing })
    : !s.isNew && !s.dirty
      ? k('noChanges')
      : k('ready')

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-4 py-3 backdrop-blur lg:pl-72">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-2">
        <span className="mr-auto text-muted-foreground text-sm">{status}</span>
        <Button asChild variant="ghost">
          {cancelTo ? (
            <Link to="/periods/$periodId" params={{ periodId: cancelTo }}>
              {k('cancel')}
            </Link>
          ) : (
            <Link to="/periods">{k('cancel')}</Link>
          )}
        </Button>
        {!s.active && (
          <Button
            variant="outline"
            disabled={blocked || s.saving}
            onClick={() => s.save(false)}
          >
            {k('saveDraft')}
          </Button>
        )}
        <Button disabled={blocked || s.saving} onClick={() => setAsking(true)}>
          {s.active ? k('saveChanges') : k('publish')}
        </Button>
      </div>
      <ConfirmDialog
        open={asking}
        title={s.active ? k('editTitleConfirm') : k('publishTitle')}
        text={
          s.active
            ? k('editText')
            : k('publishText', {
                n: planCycles(s.form).length,
                sectors: s.form.sectors.length,
              })
        }
        confirm={s.active ? k('confirmSave') : k('confirmPublish')}
        busy={s.saving}
        onCancel={() => setAsking(false)}
        onConfirm={() => s.save(true)}
      />
    </div>
  )
}
