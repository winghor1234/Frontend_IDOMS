import { CheckCircle2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { FilePickButton } from '@/modules/common/components/file-pick-button'
import type { useSlip } from '../hooks/use-slip'

/** Pick / show / remove the one proof-of-payment file. */
export function SlipField({ slip }: { slip: ReturnType<typeof useSlip> }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.slip',
  })
  if (slip.slip)
    return (
      <div className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
        <CheckCircle2 aria-hidden className="size-4 text-(--tone-ok)" />
        <span className="min-w-0 flex-1 truncate">{slip.slip.name}</span>
        <button type="button" aria-label={k('remove')} onClick={slip.clear}>
          <X className="size-4" />
        </button>
      </div>
    )
  return (
    <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed p-4 text-sm">
      <span className="text-muted-foreground">{k('hint')}</span>
      <FilePickButton
        label={k('pick')}
        busyLabel={k('uploading')}
        busy={slip.uploading}
        onFiles={slip.pick}
      />
    </div>
  )
}
