import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { Switch } from '@/shared/components/ui/switch'
import { columnLetter } from '../model/imports.rules'
import type { Job } from '../model/types'

/** "ເບິ່ງຕົວຢ່າງ": the first rows as they are in the file; row 1 can be the header or data. */
export function PreviewStep({
  job,
  headerRow,
  onHeaderRow,
}: {
  job: Job
  headerRow: boolean
  onHeaderRow: (on: boolean) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.imports.preview',
  })
  const switchId = useId()
  const rest = job.preview.slice(1)
  const body = headerRow ? rest : job.preview
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <header className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
        <h2 className="m-0 font-semibold text-base">
          {k('title', { count: body.length, file: job.file_name })}
        </h2>
        {job.sheet_name && (
          <span className="text-muted-foreground text-sm">
            {k('sheet', { name: job.sheet_name })}
          </span>
        )}
        <label
          htmlFor={switchId}
          className="ml-auto flex items-center gap-2 text-sm"
        >
          <Switch
            id={switchId}
            checked={headerRow}
            onCheckedChange={onHeaderRow}
          />
          {k('headerRow')}
        </label>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              {job.headers.map((h, i) => (
                <th
                  key={columnLetter(i)}
                  className="whitespace-nowrap px-3 py-2 font-medium"
                >
                  {columnLetter(i)}
                  {headerRow && (
                    <span className="block font-semibold">
                      {h.trim() || k('noName')}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((r) => (
              <tr key={r.row_no} className="border-t">
                <td className="px-3 py-2 text-muted-foreground tabular-nums">
                  {r.row_no}
                </td>
                {job.headers.map((_, i) => (
                  <td
                    key={columnLetter(i)}
                    className="whitespace-nowrap px-3 py-2"
                  >
                    {r.cells[i]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
