import { Link, useParams, useSearch } from '@tanstack/react-router'
import { Loader2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { Card } from '@/modules/common/components/panel'
import { SaveBar } from '@/modules/common/components/save-bar'
import { dmy } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useAudit } from '../api/queries'
import {
  ScopeSection,
  TeamSection,
  WhoSection,
} from '../components/audit-form-sections'
import { AuditLocked } from '../components/audit-locked'
import { type AuditForm, useAuditForm } from '../hooks/use-audit-form'
import type { AuditDetail, AuditNewSearch } from '../model/types'

/** `/audits/new` (design `Aud_Create`). */
export function AuditCreatePage() {
  const canManage = useCan('audits.manage')
  const prefill = useSearch({ from: '/_app/audits/new' })
  if (!canManage) return <AuditLocked />
  return <AuditFormView prefill={prefill} />
}

/** `/audits/$auditId/edit` (design `Aud_Edit`). */
export function AuditEditPage() {
  const canManage = useCan('audits.manage')
  const { auditId } = useParams({ from: '/_app/audits/$auditId/edit' })
  const audit = useAudit(auditId)
  if (!canManage) return <AuditLocked />
  if (!audit.data) return <LoadingState />
  return <AuditFormView editing={audit.data} />
}

function AuditFormView({
  editing,
  prefill,
}: {
  editing?: AuditDetail
  prefill?: AuditNewSearch
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.form',
  })
  const form = useAuditForm(editing, prefill)
  const [tried, setTried] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const missing = form.problems.map((p) => k(`problem.${p}`)).join(', ')
  const submit = () => {
    setTried(true)
    if (missing) return
    if (editing) void form.save()
    else setConfirming(true)
  }

  return (
    <div className="space-y-5 pb-24">
      <PageHeader
        title={editing ? k('editTitle', { code: editing.code }) : k('title')}
        description={editing ? editing.business.name : k('description')}
      />
      {tried && missing && (
        <Banner tone="bad" icon={TriangleAlert}>
          {k('lacking', { list: missing })}
        </Banner>
      )}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <WhoSection form={form} tried={tried} />
          <TeamSection form={form} tried={tried} />
          <ScopeSection form={form} tried={tried} />
        </div>
        <Summary form={form} />
      </div>
      <SaveBar
        status={
          missing ? k('missingN', { n: form.problems.length }) : k('ready')
        }
        ready={!missing}
      >
        <Button asChild variant="ghost">
          {editing ? (
            <Link to="/audits/$auditId" params={{ auditId: editing.id }}>
              {k('cancel')}
            </Link>
          ) : (
            <Link to="/audits/list">{k('cancel')}</Link>
          )}
        </Button>
        {!editing && (
          <Button variant="outline" onClick={form.saveDraft}>
            {k('saveDraft')}
          </Button>
        )}
        <Button disabled={form.busy} onClick={submit}>
          {form.busy && <Loader2 className="mr-2 size-4 animate-spin" />}
          {editing ? k('saveChanges') : k('submit')}
        </Button>
      </SaveBar>
      <ConfirmDialog
        open={confirming}
        title={k('confirmTitle')}
        text={k('confirmText')}
        confirm={k('submit')}
        busy={form.busy}
        onCancel={() => setConfirming(false)}
        onConfirm={form.save}
      >
        <dl className="m-0 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{k('sumBusiness')}</dt>
          <dd className="m-0">{form.f.project_label}</dd>
          <dt className="text-muted-foreground">{k('visitDate')}</dt>
          <dd className="m-0">{dmy(form.f.visit_date)}</dd>
          <dt className="text-muted-foreground">{k('lead')}</dt>
          <dd className="m-0">{form.leadName}</dd>
          <dt className="text-muted-foreground">{k('sumCriteria')}</dt>
          <dd className="m-0">{k('criteriaN', { n: form.scope.count })}</dd>
        </dl>
      </ConfirmDialog>
    </div>
  )
}

/** ສະຫຼຸບ + the business's last result. */
function Summary({ form }: { form: AuditForm }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const last = form.project?.last
  return (
    <aside className="space-y-4">
      <Card title={k('form.summary')}>
        <dl className="m-0 grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1.5 text-sm">
          <dt className="text-muted-foreground">{k('form.sumBusiness')}</dt>
          <dd className="m-0">{form.f.project_label || k('form.notPicked')}</dd>
          <dt className="text-muted-foreground">{k('form.sumCriteria')}</dt>
          <dd className="m-0">
            {k('form.scopeLine', { n: form.scope.count, w: form.scope.weight })}
          </dd>
          <dt className="text-muted-foreground">{k('form.sumTeam')}</dt>
          <dd className="m-0">{k('form.people', { n: form.teamSize })}</dd>
        </dl>
      </Card>
      {last && (
        <Card title={k('form.lastAudit')}>
          <p className="m-0 text-sm">
            {k('form.lastLine', {
              year: last.year,
              score: last.score ?? '—',
              verdict: k(`verdict.${last.verdict ?? 'WAIT'}`),
            })}
          </p>
        </Card>
      )}
    </aside>
  )
}
