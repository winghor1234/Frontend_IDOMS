import { useTranslation } from 'react-i18next'

import { SimpleSelect } from '@/modules/common/components/field'
import { Chip } from '@/modules/common/components/status-chip'
import { columnNames } from '../model/imports.rules'
import type { Job, Mapping } from '../model/types'

const SKIP = 'skip'

/** "ຈັບຄູ່ຖັນ": one line per system field — its file column and the first row's value as a sample. */
export function MapStep({
  job,
  headerRow,
  mapping,
  onChange,
}: {
  job: Job
  headerRow: boolean
  mapping: Mapping
  onChange: (mapping: Mapping) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const columns = columnNames(job.headers, headerRow)
  const sampleRow = job.preview[headerRow ? 1 : 0]
  const options = [
    { value: SKIP, label: k('map.skip') },
    ...columns.map((c) => ({
      value: String(c.index),
      label: c.name
        ? `${c.letter} · ${c.name}`
        : k('map.column', { letter: c.letter }),
    })),
  ]
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="m-0 font-semibold text-base">{k('map.title')}</h2>
        <p className="m-0 text-muted-foreground text-sm">{k('map.hint')}</p>
      </header>
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="px-4 py-2 font-medium">{k('map.field')}</th>
            <th className="w-72 px-4 py-2 font-medium">{k('map.source')}</th>
            <th className="px-4 py-2 font-medium">{k('map.sample')}</th>
          </tr>
        </thead>
        <tbody>
          {job.fields.map((f) => {
            const col = mapping[f.key] ?? null
            const sample = col === null ? '' : (sampleRow?.cells[col] ?? '')
            return (
              <tr key={f.key} className="border-t">
                <td className="px-4 py-2">
                  <strong className="block">{k(`fields.${f.key}`)}</strong>
                  {f.required ? (
                    <Chip tone={col === null ? 'bad' : 'accent'}>
                      {col === null
                        ? k('map.requiredMissing')
                        : k('map.required')}
                    </Chip>
                  ) : (
                    <span className="text-muted-foreground text-xs">
                      {k('map.optional')}
                    </span>
                  )}
                </td>
                <td className="px-4 py-2">
                  <SimpleSelect
                    value={col === null ? SKIP : String(col)}
                    options={options}
                    onChange={(v) =>
                      onChange({
                        ...mapping,
                        [f.key]: v === SKIP ? null : Number(v),
                      })
                    }
                  />
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {col === null ? '—' : sample || k('map.sampleEmpty')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
