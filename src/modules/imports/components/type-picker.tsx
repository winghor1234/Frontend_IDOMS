import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { IMPORT_TYPES, type ImportType } from '../model/types'

/** "ຕ້ອງການນຳເຂົ້າຂໍ້ມູນຫຍັງ?" — one card per kind; kinds the role can't import are disabled. */
export function TypePicker({
  value,
  allowed,
  requiredOf,
  onChange,
}: {
  value: ImportType | undefined
  allowed: (type: ImportType) => boolean
  requiredOf: (type: ImportType) => string
  onChange: (type: ImportType) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  return (
    <fieldset className="m-0 grid gap-3 border-0 p-0 md:grid-cols-3">
      <legend className="mb-3 font-semibold">{k('typeStep.question')}</legend>
      {IMPORT_TYPES.map((type) => {
        const ok = allowed(type)
        return (
          <button
            key={type}
            type="button"
            disabled={!ok}
            aria-pressed={value === type}
            onClick={() => onChange(type)}
            className={cn(
              'flex flex-col gap-1 rounded-lg border bg-card p-4 text-left',
              'aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary/20',
              'disabled:cursor-not-allowed disabled:opacity-60'
            )}
          >
            <strong>{k(`type.${type}`)}</strong>
            <span className="text-muted-foreground text-sm">
              {k(`typeDesc.${type}`)}
            </span>
            <span className="text-muted-foreground text-xs">
              {ok
                ? k('typeStep.required', { fields: requiredOf(type) })
                : k('noRunType')}
            </span>
          </button>
        )
      })}
    </fieldset>
  )
}
