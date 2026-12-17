import { Link, useParams } from '@tanstack/react-router'
import { Ban, Pencil, RotateCcw, UserPen, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useCancelMessage, useMessageQuery } from '../api/queries'
import { AttemptsTimeline } from '../components/attempts-timeline'
import { FixRecipientDialog } from '../components/fix-recipient-dialog'
import { MessageStatusChip } from '../components/message-status-chip'
import { Panel } from '../components/panel'
import { useRetry } from '../hooks/use-retry'
import {
  errorKey,
  laoDate,
  laoTime,
  needsNewAddress,
  smsParts,
} from '../model/messaging.rules'
import type { MessageDetail } from '../model/types'

/** ປະຫວັດການສົ່ງ ▸ one message: content, tries, recipient, info; cancel / edit / fix / retry. */
export function MessageDetailPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const { messageId } = useParams({
    from: '/_app/messaging/history/$messageId/',
  })
  const query = useMessageQuery(messageId)
  const canSend = useCan('messaging.send')
  const retry = useRetry()
  const cancel = useCancelMessage()
  const [asking, setAsking] = useState(false)
  const m = query.data

  if (query.isLoading) return <LoadingState />
  if (!m) return <EmptyState title={k('detail.notFound')} />

  async function doCancel() {
    try {
      await cancel.mutateAsync(messageId)
      toast.success(k('detail.cancelledToast'))
      setAsking(false)
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const actions = canSend && (
    <div className="flex flex-wrap gap-2">
      {m.status === 'SCHEDULED' && (
        <>
          <Button variant="outline" onClick={() => setAsking(true)}>
            <Ban className="mr-2 size-4" />
            {k('detail.cancel')}
          </Button>
          <Button asChild>
            <Link
              to="/messaging/history/$messageId/edit"
              params={{ messageId }}
            >
              <Pencil className="mr-2 size-4" />
              {k('edit')}
            </Link>
          </Button>
        </>
      )}
      {m.status === 'FAILED' && (
        <>
          <Button variant="outline" onClick={() => retry.fix(m)}>
            <UserPen className="mr-2 size-4" />
            {k('detail.fixRecipient')}
          </Button>
          <Button
            disabled={retry.busy || needsNewAddress(m.error_code)}
            onClick={() => retry.many([m.id])}
          >
            <RotateCcw className="mr-2 size-4" />
            {k('retry')}
          </Button>
        </>
      )}
    </div>
  )

  return (
    <div className="space-y-5">
      <DetailTitle
        listTo="/messaging/history"
        listLabel={k('history.title')}
        current={m.code}
        backLabel={t('modules.common.back')}
        title={
          <span className="flex flex-wrap items-center gap-2">
            {m.subject || m.body.slice(0, 60)}
            <MessageStatusChip status={m.status} />
          </span>
        }
        sub={`${m.code} · ${k(`channel.${m.channel}`)} · ${k(`category.${m.category}`)}`}
        actions={actions}
      />
      {m.status === 'FAILED' && (
        <Banner tone="bad" icon={XCircle}>
          {k(`error.${errorKey(m.error_code)}`)}.{' '}
          {k(`hint.${errorKey(m.error_code)}`)}
          {m.error && <small className="block opacity-80">{m.error}</small>}
        </Banner>
      )}
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <ContentCard m={m} />
          <Panel title={k('detail.attempts')}>
            <AttemptsTimeline m={m} />
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title={k('detail.recipient')}>
            <b className="block">{m.recipient_name}</b>
            {m.contact_name && (
              <small className="block text-muted-foreground">
                {m.contact_name}
              </small>
            )}
            <p className="mt-2 mb-0 text-sm">{m.address || '—'}</p>
            {m.company_id && (
              <Button asChild size="sm" variant="link" className="mt-1 px-0">
                <Link to="/projects" search={{ q: m.recipient_name }}>
                  {k('detail.openBusiness')}
                </Link>
              </Button>
            )}
          </Panel>
          <InfoCard m={m} />
        </div>
      </div>
      <ConfirmDialog
        open={asking}
        title={k('detail.cancelTitle', { code: m.code })}
        text={k('detail.cancelText')}
        confirm={k('detail.cancel')}
        danger
        busy={cancel.isPending}
        onCancel={() => setAsking(false)}
        onConfirm={doCancel}
      />
      <FixRecipientDialog
        key={retry.fixing?.id}
        message={retry.fixing}
        onClose={retry.closeFix}
      />
    </div>
  )
}

function ContentCard({ m }: { m: MessageDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.detail',
  })
  const size =
    m.channel === 'SMS'
      ? k('chars', { count: [...m.body].length, parts: smsParts(m.body) })
      : undefined
  return (
    <Panel
      title={k('content')}
      aside={size && <small className="text-muted-foreground">{size}</small>}
    >
      {m.channel === 'EMAIL' && (
        <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md bg-muted/50 p-3 text-sm">
          <dt className="text-muted-foreground">{k('to')}</dt>
          <dd className="m-0">{m.address || '—'}</dd>
          <dt className="text-muted-foreground">{k('subject')}</dt>
          <dd className="m-0 font-medium">{m.subject}</dd>
        </dl>
      )}
      <p className="m-0 whitespace-pre-wrap text-sm">{m.body}</p>
    </Panel>
  )
}

function InfoCard({ m }: { m: MessageDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.detail',
  })
  const rows: [string, React.ReactNode][] = [
    [k('template'), m.template?.name ?? k('noTemplate')],
    [k('ref'), m.ref ?? '—'],
    [k('by'), m.created_by?.name ?? k('bySystem')],
    [k('time'), `${laoDate(m.scheduled_at)} ${laoTime(m.scheduled_at)}`],
    [
      k('sentAt'),
      m.sent_at ? `${laoDate(m.sent_at)} ${laoTime(m.sent_at)}` : '—',
    ],
    [k('tries'), m.attempts],
  ]
  return (
    <Panel title={k('info')}>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="m-0">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}
