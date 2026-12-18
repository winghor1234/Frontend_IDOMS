import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { Checkbox } from '@/shared/components/ui/checkbox'
import type { ReportFormat } from '../model/types'

/** "ສົ່ງອອກ …": Excel or PDF, summary / chart, and what the file will hold. */
export function ExportDialog({
  open,
  name,
  format,
  filterLabel,
  rows,
  fileName,
  busy,
  onFormat,
  onCancel,
  onCreate,
}: {
  open: boolean
  name: string
  format: ReportFormat
  filterLabel: string
  rows: number
  fileName: string
  busy: boolean
  onFormat: (f: ReportFormat) => void
  onCancel: () => void
  onCreate: (o: { summary: boolean; chart: boolean }) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.reports.dialog',
  })
  const [summary, setSummary] = useState(true)
  const [chart, setChart] = useState(true)
  const id = useId()
  const formats: { f: ReportFormat; title: string; desc: string }[] = [
    { f: 'XLSX', title: k('xlsx'), desc: k('xlsxDesc') },
    { f: 'PDF', title: k('pdf'), desc: k('pdfDesc') },
  ]
  const checks = [
    { key: 'summary', label: k('summary'), on: summary, set: setSummary },
    { key: 'chart', label: k('chart'), on: chart, set: setChart },
  ]
  return (
    <ConfirmDialog
      open={open}
      title={k('title', { name })}
      text={filterLabel}
      confirm={k('create')}
      busy={busy}
      onCancel={onCancel}
      onConfirm={() => onCreate({ summary, chart })}
    >
      <div className="grid grid-cols-2 gap-2">
        {formats.map((x) => (
          <button
            key={x.f}
            type="button"
            aria-pressed={format === x.f}
            onClick={() => onFormat(x.f)}
            className={cn(
              'rounded-lg border p-3 text-left',
              'aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary/20'
            )}
          >
            <strong className="block text-sm">{x.title}</strong>
            <span className="text-muted-foreground text-xs">{x.desc}</span>
          </button>
        ))}
      </div>
      {checks.map((c) => (
        <label
          key={c.key}
          htmlFor={`${id}-${c.key}`}
          className="flex items-center gap-2 text-sm"
        >
          <Checkbox
            id={`${id}-${c.key}`}
            checked={c.on}
            onCheckedChange={(v) => c.set(v === true)}
          />
          {c.label}
        </label>
      ))}
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border p-3 text-sm">
        <dt className="text-muted-foreground">{k('rows')}</dt>
        <dd className="m-0 font-semibold tabular-nums">{rows}</dd>
        <dt className="text-muted-foreground">{k('fileName')}</dt>
        <dd className="m-0 break-all font-semibold">{fileName}</dd>
      </dl>
    </ConfirmDialog>
  )
}
