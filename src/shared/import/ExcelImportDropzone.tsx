import { FileSpreadsheet, UploadCloud } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'

export type ExcelImportDropzoneProps = {
  onFileSelected: (file: File) => void
  selectedFile?: File | null
  onClear?: () => void
  disabled?: boolean
}

const XLSX_EXTENSION = '.xlsx'

function isXlsxFile(file: File): boolean {
  return file.name.toLowerCase().endsWith(XLSX_EXTENSION)
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

/** Generic single-file `.xlsx` drop zone — drag-and-drop or browse, with a selected-file card. */
export function ExcelImportDropzone({
  onFileSelected,
  selectedFile,
  onClear,
  disabled,
}: ExcelImportDropzoneProps) {
  const { t } = useTranslation()
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = React.useState(false)

  const handleFiles = React.useCallback(
    (files: FileList | null) => {
      const file = files?.[0]
      if (!file || !isXlsxFile(file)) return
      onFileSelected(file)
    },
    [onFileSelected]
  )

  if (selectedFile) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex items-center gap-4 py-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-md border bg-muted/40">
            <FileSpreadsheet
              className="h-6 w-6 text-muted-foreground"
              aria-hidden
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{selectedFile.name}</p>
            <p className="text-xs text-muted-foreground">
              {formatBytes(selectedFile.size)}
            </p>
          </div>
          {onClear && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClear}
              disabled={disabled}
            >
              {t('import.upload.replace')}
            </Button>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card
      className="border-dashed transition-colors data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/5"
      data-dragging={isDragging || undefined}
    >
      <CardContent
        className="flex flex-col items-center justify-center gap-3 py-12 text-center"
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          if (!disabled) handleFiles(e.dataTransfer.files)
        }}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <UploadCloud className="h-7 w-7 text-muted-foreground" aria-hidden />
        </div>
        <div>
          <p className="text-sm font-medium">{t('import.upload.drop')}</p>
          <p className="text-xs text-muted-foreground">
            {t('import.upload.hint')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          {t('import.upload.browse')}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </CardContent>
    </Card>
  )
}
