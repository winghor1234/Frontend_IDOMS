import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { useAssign, useComplaintOptions } from '../api/queries'
import { initialOf } from '../model/complaint.rules'
import { FieldError, FormDialog, RadioCard } from './form-dialog'

/** "ມອບໝາຍເຈົ້າໜ້າທີ່" for one complaint or the ticked rows; officers show their open load. */
export function AssignDialog({
  open,
  ids,
  target,
  current,
  onClose,
  onDone,
}: {
  open: boolean
  ids: string[]
  /** "CMP-… · title" or "3 ລາຍການທີ່ເລືອກ". */
  target: string
  current?: string | null
  onClose: () => void
  onDone?: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const officers = useComplaintOptions('', open).data?.officers ?? []
  const [picked, setPicked] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const assign = useAssign()
  const officer = picked ?? current ?? null

  const close = () => {
    setPicked(null)
    setNote('')
    setTried(false)
    onClose()
  }
  const save = async () => {
    if (!officer) return setTried(true)
    try {
      await assign.mutateAsync({
        ids,
        officer_id: officer,
        note: note.trim() || null,
      })
      const name = officers.find((o) => o.officer.id === officer)?.officer.name
      toast.success(k('detail.toast.assigned', { name }))
      close()
      onDone?.()
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <FormDialog
      open={open}
      wide
      title={k('dialog.assignTitle')}
      confirm={k('dialog.assignBtn')}
      busy={assign.isPending}
      onCancel={close}
      onConfirm={save}
    >
      <SummaryStrip
        cells={[{ label: k('dialog.assignTarget'), value: target }]}
      />
      <div className="space-y-2">
        <p className="m-0 font-semibold text-sm">
          {k('dialog.pickOfficer')} <span className="text-(--tone-bad)">*</span>
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {officers.map(({ officer: o, open: n }) => (
            <RadioCard
              key={o.id}
              pressed={officer === o.id}
              onClick={() => setPicked(o.id)}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted font-semibold">
                {initialOf(o.name)}
              </span>
              <span className="min-w-0">
                <b className="block truncate">{o.name}</b>
                <small
                  className={
                    n >= 3 ? 'text-(--tone-warn)' : 'text-muted-foreground'
                  }
                >
                  {k('dialog.openJobs', { n })}
                </small>
              </span>
            </RadioCard>
          ))}
        </div>
        {tried && !officer && (
          <FieldError>{k('dialog.pickOfficerFirst')}</FieldError>
        )}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="assign-note" className="font-semibold">
          {k('dialog.assignNote')}
        </Label>
        <Textarea
          id="assign-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </FormDialog>
  )
}
