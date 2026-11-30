import { useTranslation } from 'react-i18next'

import {
  fieldLabel,
  formatChangeValue,
  snapshotRows,
} from '../../model/presenters'
import type { ActivityDetail } from '../../model/types'
import { Section } from './detail-primitives'

/**
 * The before/after table.
 *
 * CREATE and DELETE carry no field diff — they carry a whole-record snapshot — so those
 * rows used to show no "what" at all, which is the one question the page exists to
 * answer. `snapshotRows` turns the snapshot into the same three columns, with the empty
 * side left blank rather than filled with a fake previous value.
 */
export function DetailChanges({ detail }: { detail: ActivityDetail }) {
  const { t } = useTranslation()
  const rows =
    detail.changes.length > 0
      ? detail.changes
      : snapshotRows(detail.old_value, detail.new_value)

  if (rows.length === 0) return null

  return (
    <Section title={t('modules.activity.detail.whatChanged')}>
      <table className="w-full border-collapse text-[12.5px]">
        <thead>
          <tr className="text-[11px] text-muted-foreground uppercase tracking-wider">
            <th className="pb-2 text-left font-normal">
              {t('modules.activity.detail.field')}
            </th>
            <th className="pb-2 text-left font-normal">
              {t('modules.activity.detail.before')}
            </th>
            <th className="pb-2 text-left font-normal">
              {t('modules.activity.detail.after')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.field} className="border-border/60 border-t align-top">
              <td className="py-2 pr-2 text-muted-foreground">
                {fieldLabel(t, c.field)}
              </td>
              <td className="rounded-l bg-red-500/10 px-2 py-2 text-red-700 dark:text-red-300">
                {formatChangeValue(t, c.from)}
              </td>
              <td className="rounded-r bg-emerald-500/10 px-2 py-2 text-emerald-700 dark:text-emerald-300">
                {formatChangeValue(t, c.to)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[11.5px] text-muted-foreground">
        {t('modules.activity.detail.secretsNote')}
      </p>
    </Section>
  )
}
