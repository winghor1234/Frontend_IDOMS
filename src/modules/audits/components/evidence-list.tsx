import { FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { FilePickButton } from '@/modules/common/components/file-pick-button'
import { useOpenFile } from '@/modules/common/hooks/use-open-file'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { useEvidenceUpload } from '../hooks/use-evidence-upload'
import type { Evidence } from '../model/types'

const kb = (n: number | null) =>
  n === null
    ? ''
    : n >= 1024 * 1024
      ? `${(n / 1024 / 1024).toFixed(1)} MB`
      : `${Math.max(1, Math.round(n / 1024))} KB`

/** "ຫຼັກຖານ": the audit's files (by criterion or general) and the picker to add more. */
export function EvidenceList({
  auditId,
  evidence,
  canManage,
}: {
  auditId: string
  evidence: Evidence[]
  canManage: boolean
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const open = useOpenFile()
  const up = useEvidenceUpload(auditId)
  return (
    <div>
      {evidence.length === 0 && (
        <p className="m-0 px-4 py-6 text-center text-muted-foreground text-sm">
          {k('evidence.empty')}
        </p>
      )}
      {evidence.map((e) => (
        <div key={e.id} className="flex items-center gap-3 border-b px-4 py-3">
          <FileText
            aria-hidden
            className="size-5 shrink-0 text-muted-foreground"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">
              {e.name ?? k('evidence.file')}
            </span>
            <small className="block text-muted-foreground">
              {[kb(e.size), e.created_by?.name, dmy(e.created_at.slice(0, 10))]
                .filter(Boolean)
                .join(' · ')}
            </small>
          </span>
          <span className="rounded border px-2 py-0.5 font-mono text-xs">
            {e.item_code ?? k('evidence.general')}
          </span>
          <Button size="sm" variant="outline" onClick={() => open(e.file_id)}>
            {k('view')}
          </Button>
        </div>
      ))}
      {canManage && (
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 text-muted-foreground text-sm">
          <span className="flex-1">{k('evidence.hint')}</span>
          <FilePickButton
            label={k('evidence.pick')}
            busyLabel={k('evidence.uploading')}
            busy={up.busy()}
            onFiles={(files) => up.upload(files)}
          />
        </div>
      )}
    </div>
  )
}
