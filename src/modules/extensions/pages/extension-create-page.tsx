import { Link, useSearch } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { useFirstApprovers } from '@/modules/approvals/hooks/use-first-approvers'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { Button } from '@/shared/components/ui/button'
import {
  DateReasonSection,
  LetterSection,
  ObligationSection,
} from '../components/extension-form-sections'
import { ExtensionSummary } from '../components/extension-summary'
import {
  type ExtensionForm,
  useExtensionForm,
} from '../hooks/use-extension-form'

/** `/extensions/new?obligation=` (design `Per_ExtensionCreate`). */
export function ExtensionCreatePage() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.form',
  })
  const { obligation } = useSearch({ from: '/_app/extensions/new' })
  const canManage = useCan('obligations.manage')
  if (!canManage) return <EmptyState title={k('locked')} />
  return <CreateForm obligationId={obligation} />
}

function CreateForm({ obligationId }: { obligationId?: string }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.form',
  })
  const form = useExtensionForm(obligationId)
  const [confirming, setConfirming] = useState(false)
  const approvers = useFirstApprovers('OBJECTION', confirming)

  return (
    <div className="space-y-5 pb-24">
      <PageHeader title={k('title')} description={k('description')} />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <ObligationSection form={form} />
          <DateReasonSection form={form} />
          <LetterSection form={form} />
        </div>
        <ExtensionSummary form={form} />
      </div>
      <SaveBar form={form} onSend={() => setConfirming(true)} />
      <ConfirmDialog
        open={confirming}
        title={k('sendTitle')}
        text={k('sendText', approvers)}
        confirm={k('submit')}
        busy={form.busy}
        onCancel={() => setConfirming(false)}
        onConfirm={() => form.save(true)}
      />
    </div>
  )
}

/** Sticky bottom bar: what is still missing, cancel, save draft, send. */
function SaveBar({
  form,
  onSend,
}: {
  form: ExtensionForm
  onSend: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.form',
  })
  const missing = form.problems.map((p) => k(`problem.${p}`)).join(', ')
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-6 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
        <span className="mr-auto text-sm">
          {missing ? (
            <span className="text-(--tone-warn)">
              {k('lacking', { list: missing })}
            </span>
          ) : (
            <span className="text-(--tone-ok)">{k('ready')}</span>
          )}
        </span>
        <Button asChild variant="ghost">
          <Link to="/extensions">{k('cancel')}</Link>
        </Button>
        <Button
          variant="outline"
          disabled={!form.canDraft || form.busy}
          onClick={() => form.save(false)}
        >
          {form.busy && <Loader2 className="mr-2 size-4 animate-spin" />}
          {k('saveDraft')}
        </Button>
        <Button disabled={missing !== '' || form.busy} onClick={onSend}>
          {k('submit')}
        </Button>
      </div>
    </div>
  )
}
