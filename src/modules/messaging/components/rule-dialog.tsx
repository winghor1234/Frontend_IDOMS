import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { Field, SimpleSelect } from '@/modules/common/components/field'
import { Pills } from '@/modules/common/components/pills'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { useSaveRule } from '../api/queries'
import { toggleChannel } from '../model/messaging.rules'
import {
  CHANNELS,
  EVENTS,
  type Rule,
  type RuleInput,
  type Template,
} from '../model/types'

const BLANK: RuleInput = {
  event: 'PAYMENT_DUE',
  days: 15,
  direction: 'BEFORE',
  channels: ['SMS', 'EMAIL'],
  template_id: '',
  is_active: true,
}

const fromRule = (r: Rule): RuleInput => ({
  event: r.event,
  days: r.days,
  direction: r.direction,
  channels: r.channels,
  template_id: r.template.id,
  is_active: r.is_active,
})

/** "ເພີ່ມ / ແກ້ໄຂກຳນົດການ": event, days, before / after, channels, template. */
export function RuleDialog({
  open,
  rule,
  templates,
  onClose,
}: {
  open: boolean
  rule: Rule | null
  templates: Template[]
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging',
  })
  const save = useSaveRule()
  const [f, setF] = useState<RuleInput>(BLANK)
  const [days, setDays] = useState('15')
  const [tried, setTried] = useState(false)
  useEffect(() => {
    if (!open) return
    const start = rule
      ? fromRule(rule)
      : { ...BLANK, template_id: templates[0]?.id ?? '' }
    setF(start)
    setDays(String(start.days))
    setTried(false)
  }, [open, rule, templates])

  const n = Number(days)
  const valid =
    days !== '' &&
    n >= 0 &&
    n <= 365 &&
    f.channels.length > 0 &&
    !!f.template_id

  async function submit() {
    setTried(true)
    if (!valid) return
    try {
      await save.mutateAsync({ id: rule?.id, input: { ...f, days: n } })
      toast.success(k('rules.savedToast'))
      onClose()
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !save.isPending && onClose()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {k(rule ? 'rules.editTitle' : 'rules.addTitle')}
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <Field label={k('rules.fieldEvent')}>
            <SimpleSelect
              value={f.event}
              onChange={(event) => setF({ ...f, event })}
              options={EVENTS.map((e) => ({
                value: e,
                label: k(`rules.event.${e}`),
              }))}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={`${k('rules.fieldDays')} *`} htmlFor="rule-days">
              <Input
                id="rule-days"
                inputMode="numeric"
                value={days}
                aria-invalid={tried && !valid}
                onChange={(e) =>
                  setDays(e.target.value.replace(/\D/g, '').slice(0, 3))
                }
              />
            </Field>
            <Pills
              label={k('rules.fieldDirection')}
              value={f.direction}
              onChange={(direction) => setF({ ...f, direction })}
              options={[
                { value: 'BEFORE', label: k('rules.dirBefore') },
                { value: 'AFTER', label: k('rules.dirAfter') },
              ]}
            />
          </div>
          <Pills
            label={k('rules.fieldChannels')}
            value={f.channels}
            onChange={(c) =>
              setF({ ...f, channels: toggleChannel(f.channels, c) })
            }
            options={CHANNELS.map((c) => ({
              value: c,
              label: k(`channel.${c}`),
            }))}
          />
          <Field label={k('rules.fieldTemplate')}>
            <SimpleSelect
              value={f.template_id}
              onChange={(template_id) => setF({ ...f, template_id })}
              options={templates.map((x) => ({ value: x.id, label: x.name }))}
            />
          </Field>
          {tried && !valid && (
            <small className="text-destructive">{k('rules.invalid')}</small>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={save.isPending} onClick={onClose}>
            {t('modules.common.cancel')}
          </Button>
          <Button disabled={save.isPending} onClick={submit}>
            {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {t('common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
