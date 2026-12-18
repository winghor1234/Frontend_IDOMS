import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { Card } from '@/modules/common/components/panel'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { auditsApi } from '../api/client'
import { useCriteriaWrite } from '../api/queries'
import { thresholdsValid } from '../model/audit.rules'
import type { Thresholds } from '../model/types'

const digits = (v: string) => v.replace(/\D/g, '').slice(0, 3)

/** ເກນຕັດສິນຜົນ: two numbers (admin edits, others read) and the mandatory-criterion rule. */
export function ThresholdsForm({
  value,
  canEdit,
}: {
  value: Thresholds
  canEdit: boolean
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.criteria',
  })
  const id = useId()
  const [ok, setOk] = useState(String(value.ok_min))
  const [part, setPart] = useState(String(value.partial_min))
  const next = { ok_min: Number(ok), partial_min: Number(part) }
  const changed =
    next.ok_min !== value.ok_min || next.partial_min !== value.partial_min
  const valid = thresholdsValid(next)
  const save = useCriteriaWrite((t: Thresholds) => auditsApi.saveThresholds(t))
  const submit = async () => {
    try {
      await save.mutateAsync(next)
      toast.success(k('thresholdsSaved'))
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }
  return (
    <Card title={k('thresholds')}>
      <div className="grid gap-4 sm:grid-cols-3">
        <label htmlFor={`${id}-ok`} className="space-y-1.5 text-sm">
          <span className="block font-semibold">{k('okFrom')}</span>
          <Input
            id={`${id}-ok`}
            inputMode="numeric"
            value={ok}
            disabled={!canEdit}
            onChange={(e) => setOk(digits(e.target.value))}
          />
        </label>
        <label htmlFor={`${id}-part`} className="space-y-1.5 text-sm">
          <span className="block font-semibold">{k('partialFrom')}</span>
          <Input
            id={`${id}-part`}
            inputMode="numeric"
            value={part}
            disabled={!canEdit}
            onChange={(e) => setPart(digits(e.target.value))}
          />
        </label>
        <div className="text-sm">
          <span className="block font-semibold">{k('mustRule')}</span>
          <span className="text-muted-foreground">{k('mustRuleText')}</span>
        </div>
      </div>
      {canEdit && (changed || !valid) && (
        <div className="mt-3 flex items-center gap-3">
          {!valid && (
            <small className="text-destructive">{k('thresholdsInvalid')}</small>
          )}
          <Button
            size="sm"
            className="ml-auto"
            disabled={!valid || save.isPending}
            onClick={submit}
          >
            {k('saveThresholds')}
          </Button>
        </div>
      )}
    </Card>
  )
}
