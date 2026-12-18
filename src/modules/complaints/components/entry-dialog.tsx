import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { todayIso } from '@/modules/common/model/constants'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import {
  COMPLAINT_ACTIVITIES,
  type ComplaintActivity,
  type EntryPayload,
} from '../model/types'
import { FieldError, FormDialog } from './form-dialog'

/** "ບັນທຶກການສືບສວນ": activity, date (not in the future) and what was found. */
export function EntryDialog({
  open,
  busy,
  onCancel,
  onSave,
}: {
  open: boolean
  busy: boolean
  onCancel: () => void
  onSave: (v: EntryPayload) => Promise<boolean>
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const [activity, setActivity] = useState<ComplaintActivity>('SITE_VISIT')
  const [date, setDate] = useState(todayIso())
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const reset = () => {
    setNote('')
    setTried(false)
  }
  const save = async () => {
    if (!note.trim()) return setTried(true)
    if (await onSave({ activity, date, note: note.trim() })) reset()
  }
  return (
    <FormDialog
      open={open}
      title={k('dialog.entryTitle')}
      confirm={k('dialog.save')}
      busy={busy}
      onCancel={() => {
        reset()
        onCancel()
      }}
      onConfirm={save}
    >
      <FormGrid>
        <Field label={k('dialog.activity')} htmlFor="entry-activity">
          <SimpleSelect
            id="entry-activity"
            value={activity}
            onChange={setActivity}
            options={COMPLAINT_ACTIVITIES.map((a) => ({
              value: a,
              label: k(`activity.${a}`),
            }))}
          />
        </Field>
        <Field label={k('dialog.date')} htmlFor="entry-date">
          <Input
            id="entry-date"
            type="date"
            max={todayIso()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
      </FormGrid>
      <Field label={`${k('dialog.found')} *`} htmlFor="entry-note">
        <Textarea
          id="entry-note"
          rows={4}
          aria-invalid={tried && !note.trim()}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      {tried && !note.trim() && (
        <FieldError>{k('dialog.foundRequired')}</FieldError>
      )}
    </FormDialog>
  )
}
