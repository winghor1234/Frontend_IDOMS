import { AlertCircle, Download, Loader2 } from 'lucide-react'
import type * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { ExcelImportDropzone } from '@/shared/import'

export interface ImportUploadStepProps {
  isDownloading: boolean
  isParsing: boolean
  onDownloadTemplate: () => void
  onFileSelected: (file: File) => void
  /**
   * "Re-importing is safe — we leave alone what your sheet doesn't mention."
   *
   * Per module because each one has different things it will and will not touch, and it is the
   * sentence that decides whether an operator is willing to try this on data they cannot
   * afford to lose. Worth more up front than any amount of validation further down.
   */
  safetyNote?: React.ReactNode
  /** "Reading your spreadsheet…" — per module so it can name what it is reading. */
  parsingLabel?: string
  /**
   * Why the last file was refused, already translated. Rendered above the dropzone and left there
   * until another file is picked.
   *
   * This used to be a toast, and a toast is the wrong shape for it: the message names a worksheet
   * and a line number the operator has to go and find in Excel, and it has faded by the time they
   * switch windows. Modules that still toast simply leave this unset.
   */
  error?: string | null
}

/** Step one: get the template, fill it in, drop it back. */
export function ImportUploadStep({
  isDownloading,
  isParsing,
  onDownloadTemplate,
  onFileSelected,
  safetyNote,
  parsingLabel,
  error,
}: ImportUploadStepProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-muted-foreground text-sm">
          {t('import.upload.description')}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={onDownloadTemplate}
          disabled={isDownloading}
        >
          {isDownloading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Download className="mr-2 h-4 w-4" aria-hidden />
          )}
          {t('import.downloadTemplate')}
        </Button>
      </div>

      {safetyNote ? (
        <Alert>
          <AlertDescription>{safetyNote}</AlertDescription>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="size-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <ExcelImportDropzone
        onFileSelected={onFileSelected}
        disabled={isParsing}
      />

      {isParsing && (
        <p className="flex items-center gap-2 text-muted-foreground text-sm">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          {parsingLabel ?? t('import.upload.parsing')}
        </p>
      )}
    </div>
  )
}
