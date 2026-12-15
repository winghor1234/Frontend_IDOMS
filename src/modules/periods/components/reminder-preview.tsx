import { Mail, MessageSquare, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { pointLabel } from '@/modules/reminders/model/settings.rules'
import type {
  ReminderRule,
  ReminderSettings,
} from '@/modules/reminders/model/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'

/** Aside: the chosen point's SMS and email as they would read, filled with a sample. */
export function ReminderPreview({
  rule,
  previews,
}: {
  rule: ReminderRule
  previews: ReminderSettings['previews']
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.reminders',
  })
  const text = previews[rule.template_code]?.[String(rule.offset_days)]
  const point = pointLabel(rule.offset_days)
  if (!text) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {k('previewTitle', { point: k(point.key, { count: point.count }) })}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <section className="space-y-1">
          <h3 className="m-0 flex items-center gap-1.5 font-semibold">
            <MessageSquare aria-hidden className="size-4" />
            {k('channel.SMS')}
          </h3>
          <p className="m-0 rounded-lg bg-muted p-3">{text.short}</p>
          <small className="text-muted-foreground">
            {k('chars', { count: text.short.length })}
          </small>
        </section>
        <section className="space-y-1">
          <h3 className="m-0 flex items-center gap-1.5 font-semibold">
            <Mail aria-hidden className="size-4" />
            {k('channel.EMAIL')}
          </h3>
          <div className="rounded-lg border p-3">
            <strong className="block">{text.subject}</strong>
            <p className="m-0 mt-1 text-muted-foreground">{text.short}</p>
          </div>
        </section>
        <small className="block text-muted-foreground">{k('sample')}</small>
      </CardContent>
    </Card>
  )
}

/** Who gets the messages and what limits them (business section 6). */
export function RecipientsCard() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.reminders',
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users aria-hidden className="size-4" />
          {k('recipients')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="m-0 list-disc space-y-1 pl-5 text-sm">
          <li>{k('recipientContact')}</li>
          <li>{k('recipientLimit')}</li>
          <li>{k('recipientTime')}</li>
          <li>{k('recipientStaff')}</li>
        </ul>
      </CardContent>
    </Card>
  )
}
