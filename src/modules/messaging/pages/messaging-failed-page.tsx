import { Link } from '@tanstack/react-router'
import { CheckCircle2, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { NoResults } from '@/modules/common/components/no-results'
import { SelectionBar } from '@/modules/common/components/selection-bar'
import { useRowSelection } from '@/modules/common/hooks/use-row-selection'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { useMessagesQuery } from '../api/queries'
import { FixRecipientDialog } from '../components/fix-recipient-dialog'
import { MessagingNav } from '../components/messaging-nav'
import { useRetry } from '../hooks/use-retry'
import { errorKey, laoDate } from '../model/messaging.rules'

const SHOWN = 200

/** ການແຈ້ງເຕືອນ ▸ ບໍ່ສຳເລັດ: why each send failed; fix the recipient, retry one / selected / all. */
export function MessagingFailedPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const canSend = useCan('messaging.send')
  const list = useMessagesQuery({ tab: 'failed', limit: SHOWN })
  const retry = useRetry()
  const sel = useRowSelection()
  const rows = list.data?.items ?? []
  const ids = rows.map((r) => r.id)
  const allTicked = rows.length > 0 && ids.every((id) => sel.selected.has(id))

  const retryIds = async (list: string[]) => {
    await retry.many(list)
    sel.clear()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('failed.title')}
        description={k('failed.description')}
        actions={
          canSend &&
          rows.length > 0 && (
            <Button disabled={retry.busy} onClick={() => retryIds(ids)}>
              <RotateCcw className="mr-2 size-4" />
              {k('failed.retryAll', { count: list.data?.total ?? rows.length })}
            </Button>
          )
        }
      />
      <MessagingNav />
      <section className="overflow-hidden rounded-lg border bg-card">
        {list.isLoading ? (
          <LoadingState />
        ) : rows.length === 0 ? (
          <NoResults
            icon={CheckCircle2}
            title={k('failed.emptyTitle')}
            text={k('failed.emptyText')}
            action={
              <Button asChild variant="outline">
                <Link to="/messaging/history">{k('failed.toHistory')}</Link>
              </Button>
            }
          />
        ) : (
          <>
            {canSend && (
              <SelectionBar count={sel.selected.size} onClear={sel.clear}>
                <Button
                  size="sm"
                  disabled={retry.busy}
                  onClick={() => retryIds([...sel.selected])}
                >
                  {k('failed.retrySelected')}
                </Button>
              </SelectionBar>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-muted-foreground">
                  <tr>
                    {canSend && (
                      <th className="w-10 px-3 py-2">
                        <Checkbox
                          aria-label={k('failed.selectAll')}
                          checked={allTicked}
                          onCheckedChange={() => sel.toggleAll(ids, !allTicked)}
                        />
                      </th>
                    )}
                    <th className="px-3 py-2 font-medium">
                      {k('history.colRecipient')}
                    </th>
                    <th className="px-3 py-2 font-medium">
                      {k('failed.colMessage')}
                    </th>
                    <th className="px-3 py-2 font-medium">
                      {k('failed.colReason')}
                    </th>
                    <th className="px-3 py-2 font-medium">
                      {k('failed.colTries')}
                    </th>
                    <th className="px-3 py-2 text-right font-medium">
                      {k('history.colActions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((m) => (
                    <tr
                      key={m.id}
                      className="border-t align-top aria-selected:bg-muted/40"
                      aria-selected={sel.selected.has(m.id)}
                    >
                      {canSend && (
                        <td className="px-3 py-2.5">
                          <Checkbox
                            aria-label={m.code}
                            checked={sel.selected.has(m.id)}
                            onCheckedChange={() => sel.toggle(m.id)}
                          />
                        </td>
                      )}
                      <td className="px-3 py-2.5">
                        <b className="font-medium">{m.recipient_name}</b>
                        <small className="block text-muted-foreground">
                          {k(`channel.${m.channel}`)} · {m.address || '—'}
                        </small>
                      </td>
                      <td className="px-3 py-2.5">
                        <Link
                          to="/messaging/history/$messageId"
                          params={{ messageId: m.id }}
                          className="hover:underline"
                        >
                          {m.subject || m.body.slice(0, 50)}
                        </Link>
                        <small className="block text-muted-foreground">
                          {m.code} · {laoDate(m.scheduled_at)}
                        </small>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="text-(--tone-bad)">
                          {k(`error.${errorKey(m.error_code)}`)}
                        </span>
                        <small className="block text-muted-foreground">
                          {k(`hint.${errorKey(m.error_code)}`)}
                        </small>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{m.attempts}</td>
                      <td className="px-3 py-2.5">
                        {canSend && (
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => retry.fix(m)}
                            >
                              {k('fixRecipient')}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={retry.busy}
                              onClick={() => retry.one(m)}
                            >
                              {k('retry')}
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      <FixRecipientDialog
        key={retry.fixing?.id}
        message={retry.fixing}
        onClose={retry.closeFix}
      />
    </div>
  )
}
