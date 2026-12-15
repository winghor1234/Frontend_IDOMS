import { FileText, Paperclip } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useFileUrl } from '@/modules/common/hooks/use-file-url'
import { useOpenFile } from '@/modules/common/hooks/use-open-file'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { isImage } from '../model/finance.rules'
import type { Payment } from '../model/types'

/** "ຫຼັກຖານການຊຳລະ": the slip — an image shows inline, a PDF opens in a new tab. */
export function EvidenceCard({ evidence }: { evidence: Payment['evidence'] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.detail',
  })
  const open = useOpenFile()
  const image = isImage(evidence?.content_type)
  const url = useFileUrl(evidence?.file_id, image)
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base">{k('evidence')}</CardTitle>
        {evidence && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => open(evidence.file_id)}
          >
            <Paperclip className="mr-1.5 size-4" />
            {k('openFile')}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-2 bg-muted/40 py-4">
        {!evidence ? (
          <p className="m-0 text-muted-foreground text-sm">{k('noEvidence')}</p>
        ) : image && url.data ? (
          <img
            src={url.data}
            alt={evidence.filename ?? k('evidence')}
            className="mx-auto max-h-[420px] rounded-lg border bg-white object-contain"
          />
        ) : (
          <div className="flex items-center gap-2 text-sm">
            <FileText aria-hidden className="size-5 text-muted-foreground" />
            <span className="truncate">
              {evidence.filename ?? evidence.file_id}
            </span>
          </div>
        )}
        {evidence?.filename && image && (
          <small className="block text-center text-muted-foreground">
            {evidence.filename}
          </small>
        )}
      </CardContent>
    </Card>
  )
}
