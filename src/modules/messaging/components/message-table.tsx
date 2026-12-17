import { Link } from '@tanstack/react-router'
import { Mail, MessageSquare, Pencil, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import { laoDate, laoTime } from '../model/messaging.rules'
import type { Message } from '../model/types'
import { MessageStatusChip } from './message-status-chip'

export const ChannelIcon = ({ channel }: { channel: Message['channel'] }) =>
  channel === 'EMAIL' ? (
    <Mail aria-hidden className="size-4 text-muted-foreground" />
  ) : (
    <MessageSquare aria-hidden className="size-4 text-muted-foreground" />
  )

/** ປະຫວັດການສົ່ງ rows: subject · recipient · channel · time · status · view / retry / edit. */
export function MessageTable({
  items,
  canSend,
  onRetry,
}: {
  items: Message[]
  canSend: boolean
  onRetry: (m: Message) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging',
  })
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">{k('history.colSubject')}</th>
            <th className="px-3 py-2 font-medium">
              {k('history.colRecipient')}
            </th>
            <th className="px-3 py-2 font-medium">{k('history.colChannel')}</th>
            <th className="px-3 py-2 font-medium">{k('history.colTime')}</th>
            <th className="px-3 py-2 font-medium">{k('history.colStatus')}</th>
            <th className="px-3 py-2 text-right font-medium">
              {k('history.colActions')}
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((m) => (
            <tr key={m.id} className="border-t align-top">
              <td className="px-3 py-2.5">
                <Link
                  to="/messaging/history/$messageId"
                  params={{ messageId: m.id }}
                  className="font-medium hover:underline"
                >
                  {m.subject || m.body.slice(0, 60)}
                </Link>
                <small className="block text-muted-foreground">
                  {m.code} · {k(`categoryShort.${m.category}`)}
                  {m.source === 'RULE' && ` · ${k('history.auto')}`}
                </small>
              </td>
              <td className="px-3 py-2.5">
                {m.recipient_name}
                <small className="block text-muted-foreground">
                  {m.address || '—'}
                </small>
              </td>
              <td className="px-3 py-2.5">
                <span className="inline-flex items-center gap-1.5">
                  <ChannelIcon channel={m.channel} />
                  {k(`channel.${m.channel}`)}
                </span>
              </td>
              <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                {laoDate(m.scheduled_at)}
                <small className="block text-muted-foreground">
                  {laoTime(m.scheduled_at)}
                </small>
              </td>
              <td className="px-3 py-2.5">
                <MessageStatusChip status={m.status} />
              </td>
              <td className="px-3 py-2.5">
                <div className="flex justify-end gap-1">
                  <Button asChild size="sm" variant="ghost">
                    <Link
                      to="/messaging/history/$messageId"
                      params={{ messageId: m.id }}
                    >
                      {k('view')}
                    </Link>
                  </Button>
                  {canSend && m.status === 'FAILED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onRetry(m)}
                    >
                      <RotateCcw className="mr-1 size-3.5" />
                      {k('retry')}
                    </Button>
                  )}
                  {canSend && m.status === 'SCHEDULED' && (
                    <Button asChild size="sm" variant="outline">
                      <Link
                        to="/messaging/history/$messageId/edit"
                        params={{ messageId: m.id }}
                      >
                        <Pencil className="mr-1 size-3.5" />
                        {k('edit')}
                      </Link>
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
