import {
  AlertTriangle,
  FileSpreadsheet,
  PlusCircle,
  RefreshCw,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Card, CardContent } from '@/shared/components/ui/card'

/** Rows found per sheet, in sheet order — `[{ label: 'Products', count: 8 }, …]`. */
export interface ImportSheetCount {
  label: string
  count: number
}

export interface ExcelImportSummaryProps {
  fileName: string
  sheetCounts: ImportSheetCount[]
  createCount: number
  updateCount: number
  errorCount: number
  /** True while the server preview is still resolving; the tiles show as provisional. */
  isChecking?: boolean
}

interface TileProps {
  icon: React.ReactNode
  label: string
  value: number
  tone: 'create' | 'update' | 'error'
  muted?: boolean
}

const TONE_CLASS: Record<TileProps['tone'], string> = {
  create: 'text-emerald-600 dark:text-emerald-400',
  update: 'text-sky-600 dark:text-sky-400',
  error: 'text-destructive',
}

function Tile({ icon, label, value, tone, muted }: TileProps) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card p-4">
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-md bg-muted',
          value > 0 ? TONE_CLASS[tone] : 'text-muted-foreground'
        )}
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p
          className={cn(
            'font-semibold text-2xl tabular-nums',
            muted && 'text-muted-foreground'
          )}
        >
          {value}
        </p>
        <p className="truncate text-muted-foreground text-xs">{label}</p>
      </div>
    </div>
  )
}

/**
 * The step between "file chosen" and "300-row editor": what we found, and what it will do.
 *
 * This exists because dropping straight into the grid means the operator never sees, for instance,
 * that the template's three example rows are still in their file — they discover it afterwards, as
 * three products they now have to delete. Naming the counts up front is cheap and catches that
 * class of mistake before anything is written.
 */
export function ExcelImportSummary({
  fileName,
  sheetCounts,
  createCount,
  updateCount,
  errorCount,
  isChecking,
}: ExcelImportSummaryProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 py-4">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border bg-muted/40"
            aria-hidden
          >
            <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm">{fileName}</p>
            <p className="text-muted-foreground text-xs">
              {sheetCounts
                .map((sheet) =>
                  t('import.summary.sheetCount', {
                    count: sheet.count,
                    sheet: sheet.label,
                  })
                )
                .join(' · ')}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <Tile
          icon={<PlusCircle className="h-5 w-5" />}
          label={t('import.summary.willCreateLabel')}
          value={createCount}
          tone="create"
          muted={isChecking}
        />
        <Tile
          icon={<RefreshCw className="h-5 w-5" />}
          label={t('import.summary.willUpdateLabel')}
          value={updateCount}
          tone="update"
          muted={isChecking}
        />
        <Tile
          icon={<AlertTriangle className="h-5 w-5" />}
          label={t('import.summary.needsAttentionLabel')}
          value={errorCount}
          tone="error"
        />
      </div>

      <p className="text-muted-foreground text-sm">
        {isChecking
          ? t('import.summary.checking')
          : t('import.summary.description')}
      </p>
    </div>
  )
}
