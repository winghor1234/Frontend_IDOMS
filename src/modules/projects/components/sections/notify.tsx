import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pills } from '@/modules/common/components/pills'
import { usePutSchedule } from '../../api/queries'
import {
  NOTIFY_CHANNELS,
  NOTIFY_DAYS,
  type ProjectSchedule,
} from '../../model/types'
import { SectionForm, type SectionProps, useSectionSave } from './shared'

type Channel = ProjectSchedule['notify_channels'][number]

/**
 * 6. ການແຈ້ງເຕືອນ — how far ahead the reminders start (30 → 30/15/7, 15 → 15/7, 7 → 7, plus
 * the due day and one day late) and on which channels.
 */
export function NotifySection({ project, formId, onSaved }: SectionProps) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.schedule',
  })
  const s = project.schedule
  const [days, setDays] = useState(s?.notify_days ?? 30)
  const [channels, setChannels] = useState<Channel[]>(
    s?.notify_channels.length ? s.notify_channels : ['EMAIL', 'APP']
  )
  const put = usePutSchedule(project.id)
  const { error, fail, run } = useSectionSave(onSaved)

  const toggle = (c: Channel) =>
    setChannels((cur) =>
      cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]
    )

  function save() {
    if (!channels.length) return fail(k('channelRequired'))
    return run(() =>
      put.mutateAsync({ notify_days: days, notify_channels: channels })
    )
  }

  return (
    <SectionForm id={formId} onSubmit={save} error={error}>
      <Pills
        label={k('notifyDays')}
        value={days}
        onChange={setDays}
        hint={k('notifyHint')}
        options={NOTIFY_DAYS.map((d) => ({
          value: d,
          label: k('daysBefore', { count: d }),
        }))}
      />
      <Pills
        label={k('notifyChannels')}
        value={channels}
        onChange={toggle}
        options={NOTIFY_CHANNELS.map((v) => ({
          value: v,
          label: k(`notify.${v}`),
        }))}
      />
    </SectionForm>
  )
}
