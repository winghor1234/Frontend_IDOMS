import { CalendarClock, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { NoResults } from '@/modules/common/components/no-results'
import { Chip } from '@/modules/common/components/status-chip'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import {
  useDeleteRule,
  useRulesQuery,
  useTemplatesQuery,
  useToggleRule,
} from '../api/queries'
import { MessagingNav } from '../components/messaging-nav'
import { Panel } from '../components/panel'
import { RuleDialog } from '../components/rule-dialog'
import { sortedOffsets } from '../model/messaging.rules'
import type { Rule } from '../model/types'

/** ການແຈ້ງເຕືອນ ▸ ກຳນົດການເຕືອນ: the payment timeline and every rule (on / off, edit, delete). */
export function RulesPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const canManage = useCan('messaging.manage')
  const rules = useRulesQuery()
  const templates = useTemplatesQuery().data?.items ?? []
  const toggle = useToggleRule()
  const remove = useDeleteRule()
  const [editing, setEditing] = useState<Rule | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Rule | null>(null)
  const items = rules.data?.items ?? []
  const fail = (e: unknown) =>
    toast.error(errorText(e, t('modules.common.loadError')))

  const when = (r: Pick<Rule, 'offset_days' | 'days'>) =>
    r.offset_days === 0
      ? k('rules.onDay')
      : k(r.offset_days > 0 ? 'rules.before' : 'rules.after', { count: r.days })
  const marks = sortedOffsets(
    items
      .filter((r) => r.is_active && r.event === 'PAYMENT_DUE')
      .map((r) => r.offset_days)
  )

  const addButton = canManage && (
    <Button onClick={() => setEditing('new')}>
      <Plus className="mr-2 size-4" />
      {k('rules.add')}
    </Button>
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('rules.title')}
        description={k('rules.description')}
        actions={addButton}
      />
      <MessagingNav />
      {!canManage && (
        <Banner tone="info" icon={Lock}>
          {k('readOnlyManage')}
        </Banner>
      )}
      {rules.isLoading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <section className="rounded-lg border bg-card">
          <NoResults
            icon={CalendarClock}
            title={k('rules.emptyTitle')}
            text={k('rules.emptyText')}
            action={addButton}
          />
        </section>
      ) : (
        <>
          <Panel title={k('rules.timeline')}>
            <div className="flex flex-wrap items-center gap-2">
              {marks.map((o) => (
                <Chip key={o} tone={o >= 0 ? 'accent' : 'bad'}>
                  {when({ offset_days: o, days: Math.abs(o) })}
                </Chip>
              ))}
            </div>
            <small className="mt-2 block text-muted-foreground">
              {k('rules.timelineHint')}
            </small>
          </Panel>
          <section className="divide-y rounded-lg border bg-card">
            {items.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <b className="block font-medium">
                    {k(`rules.event.${r.event}`)} · {when(r)}
                  </b>
                  <small className="text-muted-foreground">
                    {k('rules.line', {
                      channels: r.channels
                        .map((c) => k(`channel.${c}`))
                        .join(' + '),
                      template: r.template.name,
                    })}
                    {!r.template.is_active && ` ${k('rules.templateOff')}`}
                  </small>
                </div>
                <Chip tone={r.is_active ? 'ok' : 'muted'}>
                  {k(r.is_active ? 'rules.on' : 'rules.off')}
                </Chip>
                {canManage && (
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={toggle.isPending}
                      onClick={() =>
                        toggle
                          .mutateAsync({ id: r.id, active: !r.is_active })
                          .catch(fail)
                      }
                    >
                      {k(r.is_active ? 'rules.turnOff' : 'rules.turnOn')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditing(r)}
                    >
                      <Pencil className="mr-1 size-3.5" />
                      {k('edit')}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={k('rules.delete')}
                      onClick={() => setDeleting(r)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </section>
          <small className="block text-muted-foreground">
            {k('rules.limits')}
          </small>
        </>
      )}
      <RuleDialog
        open={editing !== null}
        rule={editing === 'new' ? null : editing}
        templates={templates}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={!!deleting}
        title={k('rules.deleteTitle')}
        text={k('rules.deleteText')}
        confirm={k('rules.delete')}
        danger
        busy={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          remove.mutateAsync(deleting.id).then(() => {
            toast.success(k('rules.deleted'))
            setDeleting(null)
          }, fail)
        }
      />
    </div>
  )
}
