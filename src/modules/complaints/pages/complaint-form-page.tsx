import { Link, useParams } from '@tanstack/react-router'
import { Loader2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { Card } from '@/modules/common/components/panel'
import { SaveBar } from '@/modules/common/components/save-bar'
import { dmy } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useComplaint } from '../api/queries'
import { ComplaintLocked } from '../components/complaint-locked'
import {
  BusinessSection,
  ComplainantSection,
  FilesSection,
  SubjectSection,
} from '../components/form-sections'
import { useAbilities } from '../hooks/use-abilities'
import {
  type ComplaintForm,
  useComplaintForm,
} from '../hooks/use-complaint-form'
import type { ComplaintDetail } from '../model/types'

/** `/complaints/new` (design `Cmp_Create`). */
export function ComplaintCreatePage() {
  if (!useAbilities().manage) return <ComplaintLocked />
  return <FormView />
}

/** `/complaints/$complaintId/edit` (design `Cmp_Edit`). */
export function ComplaintEditPage() {
  const can = useAbilities()
  const { complaintId } = useParams({
    from: '/_app/complaints/$complaintId/edit',
  })
  const q = useComplaint(complaintId)
  if (!can.manage) return <ComplaintLocked />
  if (!q.data) return <LoadingState />
  return <FormView editing={q.data} />
}

function FormView({ editing }: { editing?: ComplaintDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const form = useComplaintForm(editing)
  const [tried, setTried] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const missing = form.problems.map((p) => k(`form.missing.${p}`)).join(', ')
  const submit = () => {
    setTried(true)
    if (missing) return
    if (editing) void form.save()
    else setConfirming(true)
  }
  const who = form.f.is_anonymous
    ? k('detail.anonymous')
    : form.f.complainant_name || '—'

  return (
    <div className="space-y-5 pb-24">
      <PageHeader
        title={
          editing
            ? k('form.editTitle', { code: editing.code })
            : k('form.createTitle')
        }
        description={k('form.description')}
      />
      {tried && missing && (
        <Banner tone="bad" icon={TriangleAlert}>
          {k('form.missingBanner', { list: missing })}
        </Banner>
      )}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <ComplainantSection form={form} tried={tried} />
          <SubjectSection form={form} tried={tried} />
          <BusinessSection form={form} tried={tried} />
          <FilesSection form={form} tried={tried} />
        </div>
        <Summary form={form} who={who} />
      </div>
      <SaveBar
        status={
          missing
            ? k('form.stateMissing', { n: form.problems.length })
            : k('form.stateReady')
        }
        ready={!missing}
      >
        <Button asChild variant="ghost">
          {editing ? (
            <Link
              to="/complaints/$complaintId"
              params={{ complaintId: editing.id }}
            >
              {k('dialog.cancel')}
            </Link>
          ) : (
            <Link to="/complaints/list">{k('dialog.cancel')}</Link>
          )}
        </Button>
        {!editing && (
          <Button variant="outline" onClick={form.saveDraft}>
            {k('form.saveDraft')}
          </Button>
        )}
        <Button disabled={form.busy || form.uploading} onClick={submit}>
          {form.busy && <Loader2 className="mr-2 size-4 animate-spin" />}
          {editing ? k('form.submitEdit') : k('form.submit')}
        </Button>
      </SaveBar>
      <ConfirmDialog
        open={confirming}
        title={k('form.confirmTitle')}
        text={k('form.confirmText')}
        confirm={k('form.confirmSave')}
        busy={form.busy}
        onCancel={() => setConfirming(false)}
        onConfirm={form.save}
      >
        <dl className="m-0 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{k('form.cTitle')}</dt>
          <dd className="m-0">{form.f.title}</dd>
          <dt className="text-muted-foreground">{k('form.cCategory')}</dt>
          <dd className="m-0">
            {form.f.category && k(`category.${form.f.category}`)}
          </dd>
          <dt className="text-muted-foreground">{k('form.cPriority')}</dt>
          <dd className="m-0">
            {form.f.priority && k(`priority.${form.f.priority}`)}
          </dd>
          <dt className="text-muted-foreground">{k('form.cBusiness')}</dt>
          <dd className="m-0">
            {form.f.business?.name ?? k('unknownBusiness')}
          </dd>
          <dt className="text-muted-foreground">{k('form.cWho')}</dt>
          <dd className="m-0">{who}</dd>
        </dl>
      </ConfirmDialog>
    </div>
  )
}

/** ສະຫຼຸບ: reference, received date, due date (from the priority), complainant, files. */
function Summary({ form, who }: { form: ComplaintForm; who: string }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.form',
  })
  return (
    <aside>
      <Card title={k('summary')}>
        <dl className="m-0 grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 text-sm">
          <dt className="text-muted-foreground">{k('ref')}</dt>
          <dd className="m-0 font-mono">{form.code ?? k('refNew')}</dd>
          <dt className="text-muted-foreground">{k('receivedOn')}</dt>
          <dd className="m-0 tabular-nums">{dmy(form.received)}</dd>
          <dt className="text-muted-foreground">{k('dueOn')}</dt>
          <dd className="m-0 tabular-nums">{form.due ? dmy(form.due) : '—'}</dd>
          <dt className="text-muted-foreground">{k('who')}</dt>
          <dd className="m-0">{who}</dd>
          <dt className="text-muted-foreground">{k('files')}</dt>
          <dd className="m-0">{k('filesN', { n: form.f.files.length })}</dd>
        </dl>
      </Card>
    </aside>
  )
}
