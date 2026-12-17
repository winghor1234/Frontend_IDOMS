import { useTranslation } from 'react-i18next'

import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import {
  appendVariable,
  fillSample,
  smsParts,
  VARIABLES,
} from '../model/messaging.rules'

/** "ຂໍ້ຄວາມ *": the text, the SMS counter and the "ແຊກຕົວແປ" chips (compose + template form). */
export function MessageBodyField({
  id,
  value,
  onChange,
  sms,
  invalid,
  disabled,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  /** Count SMS parts (otherwise characters only). */
  sms: boolean
  invalid?: boolean
  disabled?: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.compose',
  })
  const filled = fillSample(value)
  const count = [...filled].length
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="font-semibold">
        {k('body')} *
      </Label>
      <Textarea
        id={id}
        rows={5}
        value={value}
        disabled={disabled}
        aria-invalid={invalid}
        onChange={(e) => onChange(e.target.value)}
      />
      <small className="block text-muted-foreground">
        {sms
          ? k('counterSms', { count, parts: smsParts(filled) })
          : k('counter', { count })}
      </small>
      {!disabled && (
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-muted-foreground">{k('insert')}</span>
          {VARIABLES.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onChange(appendVariable(value, v))}
              className="rounded-full border bg-muted px-2 py-0.5 text-xs hover:bg-accent"
            >
              {v}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
