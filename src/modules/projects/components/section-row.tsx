import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { Chip } from './status-chip'

/**
 * One row of the registration hub (prototype `.srow`): number / tick, title + hint, a chip
 * (complete / required / optional) and the fill-in button.
 */
export function SectionRow({
  index,
  title,
  hint,
  complete,
  required,
  disabled,
  disabledHint,
  onOpen,
}: {
  index: number
  title: string
  hint: string
  complete: boolean
  required: boolean
  disabled?: boolean
  disabledHint?: string
  onOpen?: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="mb-2.5 grid grid-cols-[36px_1fr] items-center gap-3.5 rounded-xl border bg-card px-4 py-3 sm:grid-cols-[36px_1fr_auto_auto]">
      <span
        className={cn(
          'grid h-9 w-9 place-items-center rounded-full font-bold',
          complete
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
            : 'bg-muted text-muted-foreground'
        )}
      >
        {complete ? <Check className="h-4 w-4" /> : index}
      </span>
      <div>
        <b className="block">{title}</b>
        <small className="block text-muted-foreground text-sm">
          {disabled && disabledHint ? disabledHint : hint}
        </small>
      </div>
      <Chip
        tone={complete ? 'ok' : required ? 'bad' : 'muted'}
        className="col-start-2 justify-self-start sm:col-start-auto"
      >
        {complete
          ? t('modules.projects.common.complete')
          : required
            ? t('modules.projects.common.required')
            : t('modules.projects.common.optional')}
      </Chip>
      <Button
        variant="outline"
        size="sm"
        className="col-start-2 justify-self-start sm:col-start-auto"
        disabled={disabled || !onOpen}
        onClick={onOpen}
      >
        {complete
          ? t('modules.projects.common.edit')
          : t('modules.projects.common.fill')}
      </Button>
    </div>
  )
}
