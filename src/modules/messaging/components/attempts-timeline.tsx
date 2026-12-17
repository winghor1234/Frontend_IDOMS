import { Ban, Check, Clock, PenLine, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { errorKey, laoDate, laoTime } from '../model/messaging.rules'
import type { MessageDetail } from '../model/types'

type Node = 'done' | 'bad' | 'now'
interface Step {
  key: string
  node: Node
  icon: typeof Check
  text: string
  meta: string
}

const NODE: Record<Node, string> = {
  done: 'bg-(--tone-ok-bg) text-(--tone-ok)',
  bad: 'bg-(--tone-bad-bg) text-(--tone-bad)',
  now: 'bg-(--tone-info-bg) text-(--tone-info)',
}

const at = (iso: string) => `${laoDate(iso)} ${laoTime(iso)}`

/** "ການພະຍາຍາມສົ່ງ": created → each try → what it waits for now. */
export function AttemptsTimeline({ m }: { m: MessageDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging',
  })
  const steps: Step[] = [
    {
      key: 'created',
      node: 'done',
      icon: PenLine,
      text: m.template
        ? k('detail.createdFrom', { name: m.template.name })
        : k('detail.created'),
      meta: `${m.created_by?.name ?? k('detail.bySystem')} · ${at(m.created_at)}`,
    },
    ...m.attempts_log.map((a) => ({
      key: a.id,
      node: (a.ok ? 'done' : 'bad') as Node,
      icon: a.ok ? Check : X,
      text: a.ok
        ? k('detail.tryOk')
        : `${k('detail.tryFailed')} · ${k(`error.${errorKey(a.error_code)}`)}`,
      meta: at(a.created_at),
    })),
  ]
  if (m.status === 'SCHEDULED')
    steps.push({
      key: 'wait',
      node: 'now',
      icon: Clock,
      text: k('detail.waitingTime'),
      meta: at(m.scheduled_at),
    })
  if (m.status === 'QUEUED' || m.status === 'SENDING')
    steps.push({
      key: 'queue',
      node: 'now',
      icon: Clock,
      text: k('detail.inQueue'),
      meta: at(m.scheduled_at),
    })
  if (m.status === 'CANCELLED')
    steps.push({
      key: 'cancel',
      node: 'done',
      icon: Ban,
      text: k('detail.cancelled'),
      meta: '',
    })

  return (
    <ol className="m-0 list-none space-y-3 p-0">
      {steps.map((s) => (
        <li key={s.key} className="flex gap-3">
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-full',
              NODE[s.node]
            )}
          >
            <s.icon aria-hidden className="size-3.5" />
          </span>
          <div className="text-sm">
            <b className="block font-medium">{s.text}</b>
            {s.meta && (
              <small className="text-muted-foreground">{s.meta}</small>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
