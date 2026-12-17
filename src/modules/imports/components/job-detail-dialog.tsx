import { Link } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { importsApi } from '../api/client'
import { notImported } from '../model/imports.rules'
import type { JobListItem } from '../model/types'
import { ResultChip } from './result-chip'

/** History ▸ "ເບິ່ງ": the import's numbers, its error report and a link to the job. */
export function JobDetailDialog({
  job,
  onClose,
}: {
  job: JobListItem | null
  onClose: () => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  if (!job) return null
  const missed = notImported(job)
  const note = () => {
    if (job.result === 'CANCELLED') return k('detail.cancelled')
    if (!job.result) return k('detail.open')
    return missed
      ? k('detail.note', { failed: job.failed_rows, skipped: job.skipped_rows })
      : k('detail.allIn')
  }
  const lines: [string, React.ReactNode][] = [
    [k('detail.file'), job.file_name],
    [k('detail.type'), k(`type.${job.type}`)],
    [
      k('detail.by'),
      `${job.created_by ?? '—'} · ${dmy(job.imported_at ?? job.created_at)}`,
    ],
    [k('detail.total'), job.total_rows],
    [k('detail.imported'), job.imported_rows],
    [k('detail.notImported'), missed],
  ]
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {job.code} <ResultChip result={job.result} />
          </DialogTitle>
          <DialogDescription>{note()}</DialogDescription>
        </DialogHeader>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {lines.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="m-0 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter className="gap-2">
          {missed > 0 && job.result && job.result !== 'CANCELLED' && (
            <Button
              variant="outline"
              onClick={() =>
                importsApi
                  .errorReport(job.id, job.code)
                  .catch((e) => toast.error(errorText(e, k('actionError'))))
              }
            >
              <Download className="mr-2 size-4" />
              {k('resultView.downloadReport')}
            </Button>
          )}
          <Button asChild>
            <Link to="/imports/$jobId" params={{ jobId: job.id }}>
              {job.result ? k('detail.openJob') : k('detail.continue')}
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
