import { Loader2 } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'

/** Evidence / document types the backend accepts. */
const ACCEPT = '.pdf,.jpg,.jpeg,.png'

/** An outline button that opens the file picker (several files); shows a spinner while busy. */
export function FilePickButton({
  label,
  busyLabel,
  busy,
  disabled,
  onFiles,
}: {
  label: string
  busyLabel: string
  busy: boolean
  disabled?: boolean
  onFiles: (files: File[]) => void
}) {
  return (
    <Button asChild variant="outline" size="sm" disabled={busy || disabled}>
      <label className="cursor-pointer">
        {busy ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            {busyLabel}
          </>
        ) : (
          label
        )}
        <input
          type="file"
          multiple
          hidden
          accept={ACCEPT}
          disabled={busy || disabled}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? [])
            e.target.value = ''
            if (files.length) onFiles(files)
          }}
        />
      </label>
    </Button>
  )
}
