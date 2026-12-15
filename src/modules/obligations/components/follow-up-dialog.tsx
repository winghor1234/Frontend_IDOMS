import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { Field, SimpleSelect } from '@/modules/common/components/field'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { kip, todayIso } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { useObligationAction } from '../api/queries'
import { followUpProblem } from '../model/follow-up.rules'
import {
  FOLLOW_UP_TYPES,
  type FollowUpType,
  type ObligationListItem,
} from '../model/types'

/** "ບັນທຶກການຕິດຕາມ": the channel, what came of it, and when to follow up next. */
export function FollowUpDialog({
  o,
  open,
  onClose,
}: {
  o: ObligationListItem
  open: boolean
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.followUp',
  })
  const act = useObligationAction(o.id)
  const [type, setType] = useState<FollowUpType>('PHONE_CALL')
  const [result, setResult] = useState('')
  const [next, setNext] = useState('')
  const [error, setError] = useState<string>()
  const today = todayIso()

  function close() {
    setResult('')
    setNext('')
    setError(undefined)
    onClose()
  }

  async function save() {
    const problem = followUpProblem({ result, next }, today)
    if (problem) return setError(k(problem))
    try {
      await act.mutateAsync({
        kind: 'followUp',
        body: {
          type,
          result: result.trim(),
          ...(next ? { next_follow_up: next } : {}),
        },
      })
      toast.success(k('saved'))
      close()
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && !act.isPending && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{k('title')}</DialogTitle>
        </DialogHeader>
        <SummaryStrip
          cells={[
            { label: k('company'), value: o.company.name },
            {
              label: k('contact'),
              value: o.contact
                ? [o.contact.name, o.contact.phone].filter(Boolean).join(' · ')
                : '—',
            },
            {
              label: k('owed'),
              value: kip(o.balance),
              className: 'text-(--tone-bad)',
            },
          ]}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={k('channel')} htmlFor="fu-type">
            <SimpleSelect
              id="fu-type"
              value={type}
              onChange={setType}
              options={FOLLOW_UP_TYPES.map((v) => ({
                value: v,
                label: k(`type.${v}`),
              }))}
            />
          </Field>
          <Field label={k('next')} htmlFor="fu-next">
            <Input
              id="fu-next"
              type="date"
              min={today}
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </Field>
          <Field label={k('result')} full htmlFor="fu-result">
            <Textarea
              id="fu-result"
              rows={3}
              maxLength={1000}
              placeholder={k('resultHint')}
              value={result}
              onChange={(e) => setResult(e.target.value)}
            />
          </Field>
        </div>
        {error && <p className="m-0 text-(--tone-bad) text-sm">{error}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={act.isPending} onClick={close}>
            {t('modules.common.cancel')}
          </Button>
          <Button disabled={act.isPending} onClick={save}>
            {act.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {k('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
