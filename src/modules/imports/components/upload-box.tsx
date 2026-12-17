import { FileSpreadsheet, Upload, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { type FileProblem, fileProblem, fileSize } from '../model/imports.rules'

/** "ອັບໂຫຼດ": drop or choose one .xlsx / .csv; checked for type and size before it is sent. */
export function UploadBox({
  file,
  onFile,
}: {
  file: File | null
  onFile: (file: File | null) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.imports.upload',
  })
  const [problem, setProblem] = useState<FileProblem | null>(null)
  const [over, setOver] = useState(false)
  const take = (f: File | undefined) => {
    if (!f) return
    const p = fileProblem(f)
    setProblem(p)
    onFile(p ? null : f)
  }

  if (file)
    return (
      <div className="flex items-center gap-3 rounded-lg border bg-card p-4">
        <FileSpreadsheet aria-hidden className="size-8 text-(--tone-ok)" />
        <div className="min-w-0 flex-1">
          <strong className="block truncate">{file.name}</strong>
          <span className="text-muted-foreground text-sm">
            {fileSize(file.size)}
          </span>
        </div>
        <Button variant="ghost" size="sm" onClick={() => onFile(null)}>
          <X className="mr-1 size-4" />
          {k('remove')}
        </Button>
      </div>
    )

  return (
    <div className="space-y-2">
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          take(e.dataTransfer.files[0])
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed bg-card px-4 py-10 text-center',
          over && 'border-primary bg-(--brand-soft)'
        )}
      >
        <Upload aria-hidden className="size-8 text-muted-foreground" />
        <strong>{k('drop')}</strong>
        <span className="text-muted-foreground text-sm">{k('limits')}</span>
        <span className="mt-1 rounded-md border px-3 py-1.5 font-medium text-sm">
          {k('choose')}
        </span>
        <input
          type="file"
          accept=".xlsx,.csv"
          className="sr-only"
          onChange={(e) => {
            take(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      {problem && (
        <p role="alert" className="m-0 text-(--tone-bad) text-sm">
          {k(problem)}
        </p>
      )}
    </div>
  )
}
