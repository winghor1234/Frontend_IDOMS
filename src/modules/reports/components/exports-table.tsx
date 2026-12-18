import { Ban, CheckCircle2, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import type { ExportItem } from '../model/types'

const STATE = {
  READY: { tone: 'ok', icon: CheckCircle2, act: 'download' },
  FAILED: { tone: 'bad', icon: XCircle, act: 'retry' },
  EXPIRED: { tone: 'muted', icon: Ban, act: 'again' },
} as const

/** ປະຫວັດການສົ່ງອອກ rows: file, filters, who / when, rows, state and the one thing to do. */
export function ExportsTable({
  items,
  busy,
  onOpen,
  onAgain,
}: {
  items: ExportItem[]
  busy: boolean
  onOpen: (x: ExportItem) => void
  onAgain: (x: ExportItem) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="px-4 py-2 font-medium">{k('exports.file')}</th>
            <th className="px-4 py-2 font-medium">{k('exports.filters')}</th>
            <th className="px-4 py-2 font-medium">{k('exports.by')}</th>
            <th className="px-4 py-2 text-right font-medium">
              {k('exports.rows')}
            </th>
            <th className="px-4 py-2 font-medium">{k('exports.status')}</th>
            <th className="px-4 py-2">
              <span className="sr-only">{k('exports.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((x) => {
            const s = STATE[x.status]
            const label =
              s.act === 'download'
                ? x.format === 'PDF'
                  ? k('exports.openPdf')
                  : k('exports.download')
                : k(`exports.${s.act}`)
            return (
              <tr key={x.id} className="border-t">
                <td className="px-4 py-2">
                  <strong className="block break-all">{x.file_name}</strong>
                  <span className="text-muted-foreground text-xs">
                    {k(`kindName.${x.kind}`)} ·{' '}
                    {x.format === 'XLSX' ? 'Excel' : 'PDF'}
                  </span>
                </td>
                <td className="px-4 py-2">{x.filter_label}</td>
                <td className="px-4 py-2">
                  {x.created_by ?? '—'}
                  <span className="block text-muted-foreground text-xs tabular-nums">
                    {new Date(x.created_at).toLocaleString('en-GB', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </span>
                </td>
                <td className="px-4 py-2 text-right tabular-nums">{x.rows}</td>
                <td className="px-4 py-2">
                  <Chip tone={s.tone} icon={s.icon}>
                    {k(`exports.state.${x.status}`)}
                  </Chip>
                </td>
                <td className="px-4 py-2 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      s.act === 'download' ? onOpen(x) : onAgain(x)
                    }
                  >
                    {label}
                  </Button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
