import { Link } from '@tanstack/react-router'
import { Info, ListChecks, Plus, Scale } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { auditsApi } from '../api/client'
import { useCriteria, useCriteriaWrite } from '../api/queries'
import { CriteriaTable } from '../components/criteria-table'
import { ThresholdsForm } from '../components/thresholds-form'
import { byCategory } from '../model/audit.rules'
import type { Criterion } from '../model/types'

/** ເກນການປະເມີນ (design `Aud_Criteria`): thresholds, the library by category; admin edits. */
export function CriteriaPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.criteria',
  })
  const canEdit = useCan('audits.criteria')
  const lib = useCriteria()
  const [off, setOff] = useState<Criterion | null>(null)
  const toggle = useCriteriaWrite((v: { id: string; active: boolean }) =>
    auditsApi.setCriterionActive(v.id, v.active)
  )
  const setActive = async (c: Criterion, active: boolean) => {
    try {
      await toggle.mutateAsync({ id: c.id, active })
      toast.success(k(active ? 'onToast' : 'offToast', { code: c.code }))
      setOff(null)
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }
  if (lib.isLoading) return <LoadingState />
  const data = lib.data
  if (!data)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => lib.refetch()}>
            {t('modules.common.retry')}
          </Button>
        }
      />
    )
  const active = data.items.filter((c) => c.is_active).length

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description', { n: active, w: data.weight_total })}
        actions={
          canEdit && (
            <Button asChild>
              <Link to="/audits/criteria/new">
                <Plus className="mr-2 size-4" />
                {k('add')}
              </Link>
            </Button>
          )
        }
      />
      {!canEdit && (
        <Banner tone="info" icon={Info}>
          {k('readOnly')}
        </Banner>
      )}
      {data.weight_total !== 100 && active > 0 && (
        <Banner tone="warn" icon={Scale}>
          {k('weightOff', { w: data.weight_total })}
        </Banner>
      )}
      <ThresholdsForm
        key={`${data.thresholds.ok_min}-${data.thresholds.partial_min}`}
        value={data.thresholds}
        canEdit={canEdit}
      />
      {data.items.length === 0 ? (
        <div className="rounded-lg border bg-card">
          <EmptyState
            icon={<ListChecks className="size-6" />}
            title={k('empty')}
            description={k('emptyHint')}
          />
        </div>
      ) : (
        byCategory(data.items).map((g) => (
          <CriteriaTable
            key={g.category}
            category={g.category}
            items={g.items}
            canEdit={canEdit}
            onToggle={(c) => (c.is_active ? setOff(c) : setActive(c, true))}
          />
        ))
      )}
      <ConfirmDialog
        open={off !== null}
        danger
        title={k('offTitle', { code: off?.code ?? '' })}
        text={k('offText')}
        confirm={k('turnOff')}
        busy={toggle.isPending}
        onCancel={() => setOff(null)}
        onConfirm={() => off && setActive(off, false)}
      />
    </div>
  )
}
