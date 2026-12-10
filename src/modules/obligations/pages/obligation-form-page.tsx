import { Link, useParams, useSearch } from '@tanstack/react-router'
import { Loader2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useObligationQuery } from '../api/queries'
import {
  NoticeAside,
  noticeFacts,
  SubmitObligationDialog,
} from '../components/form/notice-preview'
import {
  AmountSection,
  BusinessSection,
  EvidenceSection,
} from '../components/form/obl-form-sections'
import { useObligationForm } from '../hooks/use-obligation-form'
import { returnEntry } from '../model/detail.rules'
import type { ObligationDetail } from '../model/types'

/** `/obligations/new?project=` — design `Obl` create. */
export function ObligationCreatePage() {
  const { project } = useSearch({ from: '/_app/obligations/new' })
  return <ObligationForm projectId={project} />
}

/** `/obligations/$id/edit` — the same form for a DRAFT / RETURNED obligation. */
export function ObligationEditPage() {
  const { t } = useTranslation()
  const { obligationId } = useParams({
    from: '/_app/obligations/$obligationId/edit',
  })
  const canManage = useCan('obligations.manage')
  const {
    data: o,
    isLoading,
    isError,
    refetch,
  } = useObligationQuery(obligationId)

  if (isLoading) return <LoadingState />
  if (isError || !o)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )
  if (!canManage || !o.editable)
    return (
      <EmptyState
        title={t('modules.obligations.form.locked')}
        action={
          <Button asChild variant="outline">
            <Link
              to="/obligations/$obligationId"
              params={{ obligationId: o.id }}
            >
              {t('modules.obligations.view')}
            </Link>
          </Button>
        }
      />
    )
  return <ObligationForm o={o} />
}

function ObligationForm({
  o,
  projectId,
}: {
  o?: ObligationDetail
  projectId?: string
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.form',
  })
  const form = useObligationForm(o, projectId)
  const [confirming, setConfirming] = useState(false)
  const facts = noticeFacts({
    business: form.business,
    type: form.type?.name,
    period: form.period,
    amount: form.values.amount,
    due: form.values.due_date,
  })

  return (
    <div className="space-y-5 pb-24">
      <PageHeader
        title={o ? k('editTitle', { code: o.code }) : k('createTitle')}
        description={k('description')}
      />
      {o && <ReturnedBanner o={o} />}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <BusinessSection form={form} locked={Boolean(o || projectId)} />
          <AmountSection form={form} />
          <EvidenceSection form={form} canRemove={!o || o.editable} />
        </div>
        <NoticeAside facts={facts} />
      </div>
      <SaveBar
        form={form}
        returned={o?.status === 'RETURNED'}
        cancelTo={o?.id}
        onSend={() => setConfirming(true)}
      />
      <SubmitObligationDialog
        facts={facts}
        open={confirming}
        busy={form.busy}
        onCancel={() => setConfirming(false)}
        onConfirm={form.saveAndSend}
      />
    </div>
  )
}

/** RETURNED: who sent it back and why. */
function ReturnedBanner({ o }: { o: ObligationDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.detail',
  })
  const entry = returnEntry(o)
  if (!entry) return null
  return (
    <Banner tone="warn" icon={Undo2}>
      <b>{k('returnedBy', { who: entry.actor?.name ?? k('someone') })}</b>{' '}
      {entry.note}
    </Banner>
  )
}

/** Sticky bottom bar: what is still missing, cancel, save draft, save and send. */
function SaveBar({
  form,
  returned,
  cancelTo,
  onSend,
}: {
  form: ReturnType<typeof useObligationForm>
  returned: boolean
  /** The obligation to go back to (edit); the list otherwise. */
  cancelTo: string | undefined
  onSend: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.form',
  })
  const missing = form.problems.map((p) => k(`problem.${p}`)).join(', ')
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-6 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
        <span className="mr-auto text-sm">
          {missing ? (
            <span className="text-(--tone-warn)">
              {k('missing', { list: missing })}
            </span>
          ) : (
            <span className="text-(--tone-ok)">{k('ready')}</span>
          )}
        </span>
        <Button asChild variant="ghost">
          {cancelTo ? (
            <Link
              to="/obligations/$obligationId"
              params={{ obligationId: cancelTo }}
            >
              {t('modules.common.cancel')}
            </Link>
          ) : (
            <Link to="/obligations">{t('modules.common.cancel')}</Link>
          )}
        </Button>
        <Button
          variant="outline"
          disabled={!form.canSaveDraft || form.busy}
          onClick={form.saveDraft}
        >
          {form.busy && <Loader2 className="mr-2 size-4 animate-spin" />}
          {k('saveDraft')}
        </Button>
        <Button disabled={missing !== '' || form.busy} onClick={onSend}>
          {returned ? k('resend') : k('saveSend')}
        </Button>
      </div>
    </div>
  )
}
