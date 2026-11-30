import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  ExportLookups,
  ExportSheetHandle,
} from '@/shared/export/sheet/export-sheet'
import { FilterFieldRenderer } from '@/shared/filters'

export interface ExportEntityFieldsProps {
  sheet: ExportSheetHandle
  rows: readonly unknown[]
  lookups: ExportLookups
  disabled?: boolean
}

/**
 * One entity's filter controls, rendered entirely from its config.
 *
 * Shared by every export page in the app. There is no per-entity JSX anywhere in this
 * component — a date range here, a branch picker there, a free-text list somewhere else all come
 * out of one component. Adding a filter to a module is a line in its `export/export-sheet.ts`;
 * nothing here changes.
 */
export function ExportEntityFields({
  sheet,
  rows,
  lookups,
  disabled,
}: ExportEntityFieldsProps) {
  const { t } = useTranslation()

  // Option lists are derived from the loaded rows, so they change as the data arrives — but not
  // on every keystroke in an unrelated field.
  const optionsByKey = useMemo(() => {
    const map = new Map<string, ReturnType<ExportSheetHandle['optionsFor']>>()
    for (const field of sheet.fields) {
      if (field.kind === 'select' || field.kind === 'multiselect') {
        map.set(field.key, sheet.optionsFor(field.key, rows, lookups, t))
      }
    }
    return map
  }, [sheet, rows, lookups, t])

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sheet.fields.map((field) => (
        <FilterFieldRenderer
          key={field.key}
          field={field}
          namePrefix={`entities.${sheet.id}.filters`}
          options={optionsByKey.get(field.key) ?? []}
          disabled={disabled}
        />
      ))}
    </div>
  )
}
