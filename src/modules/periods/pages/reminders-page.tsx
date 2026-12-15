import { Info, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { RecipientsCard, ReminderPreview } from '../components/reminder-preview'
import { ReminderRuleCard } from '../components/reminder-rule-card'
import {
  type ReminderRulesForm,
  useReminderRulesForm,
} from '../hooks/use-reminder-rules-form'

/** ຕັ້ງຄ່າການເຕືອນກຳນົດຊຳລະ (design `Per_Reminders`): the five points | preview + recipients. */
export function RemindersPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.reminders',
  })
  const form = useReminderRulesForm()
  const canEdit = useCan('periods.manage')
  const data = form.settings.data
  if (form.settings.isLoading) return <LoadingState />
  if (!data)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => form.settings.refetch()}>
            {t('modules.common.retry')}
          </Button>
        }
      />
    )
  const focused = form.rules.find((r) => r.offset_days === form.focus)

  return (
    <div className="space-y-5 pb-24">
      <PageHeader title={k('title')} description={k('description')} />
      {!canEdit && (
        <Banner tone="info" icon={Info}>
          {k('readOnly')}
        </Banner>
      )}
      {!data.saved && canEdit && (
        <Banner tone="info" icon={Info}>
          {k('defaults')}
        </Banner>
      )}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          {form.rules.map((r) => (
            <ReminderRuleCard
              key={r.offset_days}
              rule={r}
              templates={data.templates}
              readOnly={!canEdit}
              focused={r.offset_days === form.focus}
              onChange={(patch) => form.update(r.offset_days, patch)}
              onPreview={() => form.setFocus(r.offset_days)}
            />
          ))}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-4">
          {focused && (
            <ReminderPreview rule={focused} previews={data.previews} />
          )}
          <RecipientsCard />
        </aside>
      </div>
      {canEdit && <SaveBar form={form} />}
    </div>
  )
}

/** Sticky bottom bar: unsaved / problem note, reset, save. */
function SaveBar({ form }: { form: ReminderRulesForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.reminders',
  })
  const blocked = form.silent.length > 0
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-6 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
        <span className="mr-auto text-sm">
          {blocked ? (
            <span className="text-(--tone-bad)">{k('fixChannels')}</span>
          ) : form.dirty ? (
            <span className="text-(--tone-warn)">{k('unsaved')}</span>
          ) : (
            <span className="text-muted-foreground">{k('upToDate')}</span>
          )}
        </span>
        <Button
          variant="outline"
          disabled={!form.dirty || form.saving}
          onClick={form.reset}
        >
          {k('reset')}
        </Button>
        <Button
          disabled={!form.dirty || blocked || form.saving}
          onClick={form.submit}
        >
          {form.saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {k('save')}
        </Button>
      </div>
    </div>
  )
}
