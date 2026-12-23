import { AlertTriangle, CheckCircle2, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { formatBytes } from '@/core/utils/number'
import { FilePickButton } from '@/modules/common/components/file-pick-button'
import { Button } from '@/shared/components/ui/button'
import type { useSlip } from '../hooks/use-slip'

/** Pick / show / remove the one proof-of-payment file (design `Fin` record, section 3). */
export function SlipField({
  slip,
  missing,
}: {
  slip: ReturnType<typeof useSlip>
  /** Shows "ຕ້ອງແນບຫຼັກຖານການຊຳລະ" once the user tried to send without a file. */
  missing?: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.slip',
  })
  if (slip.slip)
    return (
      <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm">
        <CheckCircle2 aria-hidden className="size-5 text-(--tone-ok)" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{slip.slip.name}</span>
          <small className="text-muted-foreground">
            {formatBytes(slip.slip.size, 0)} · {k('uploaded')}
          </small>
        </span>
        <Button size="sm" variant="outline" onClick={slip.clear}>
          {k('remove')}
        </Button>
      </div>
    )
  return (
    <div className="space-y-1.5">
      <section
        aria-label={k('drop')}
        className={cn(
          'flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center text-sm',
          missing && 'border-(--tone-bad)'
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (!slip.uploading) slip.pick(Array.from(e.dataTransfer.files))
        }}
      >
        <Upload aria-hidden className="size-5 text-muted-foreground" />
        <strong>{k('drop')}</strong>
        <FilePickButton
          label={k('pick')}
          busyLabel={k('uploading')}
          busy={slip.uploading}
          onFiles={slip.pick}
        />
      </section>
      {missing && (
        <small
          role="alert"
          className="flex items-center gap-1 text-(--tone-bad)"
        >
          <AlertTriangle aria-hidden className="size-4" />
          {k('required')}
        </small>
      )}
    </div>
  )
}
