import { useTranslation } from 'react-i18next'

import { dayLabel } from '../model/messaging.rules'
import type { MessagingSummary } from '../model/types'

const HEIGHT = 120

/** "ການສົ່ງ 7 ມື້ຫຼ້າສຸດ": stacked bars, sent (brand) under failed (red), with the total on top. */
export function DailyBars({ days }: { days: MessagingSummary['days'] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.dashboard',
  })
  const max = Math.max(1, ...days.map((d) => d.sent + d.failed))
  const px = (n: number) => Math.round((n / max) * HEIGHT)
  return (
    <div>
      <div className="mb-3 flex gap-4 text-muted-foreground text-xs">
        <span className="flex items-center gap-1.5">
          <i className="size-2.5 rounded-sm bg-primary" />
          {k('legendSent')}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2.5 rounded-sm bg-(--tone-bad)" />
          {k('legendFailed')}
        </span>
      </div>
      <ol
        className="m-0 flex list-none items-end gap-2 p-0"
        style={{ height: HEIGHT + 40 }}
      >
        {days.map((d) => (
          <li
            key={d.date}
            className="flex flex-1 flex-col items-center justify-end gap-1"
            aria-label={`${dayLabel(d.date)}: ${k('legendSent')} ${d.sent}, ${k('legendFailed')} ${d.failed}`}
          >
            <small className="text-muted-foreground tabular-nums">
              {d.sent + d.failed}
            </small>
            <div className="flex w-full max-w-10 flex-col overflow-hidden rounded-t">
              <div
                className="bg-(--tone-bad)"
                style={{ height: px(d.failed) }}
              />
              <div className="bg-primary" style={{ height: px(d.sent) }} />
            </div>
            <small className="text-muted-foreground tabular-nums">
              {dayLabel(d.date)}
            </small>
          </li>
        ))}
      </ol>
    </div>
  )
}
