import { format } from 'date-fns'
import { useCallback, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import type { WorkbookProgress } from '@/shared/export'
import type { ExportSheetId } from '@/shared/export/sheet/export-sheet'
import { EXPORT_WARN_CELLS } from '@/shared/export/sheet/limits'
import type { ExportFormValues } from '@/shared/export/sheet/values'

import {
  buildUsersExportPlan,
  runUsersExport,
} from '../export/build-users-export-workbook'
import { useUsersExportLookups } from '../export/use-users-export-lookups'
import { useUsersExportRows } from '../export/use-users-export-rows'
import { USERS_EXPORT_SHEETS } from '../export/users-export-sheets'
import {
  defaultUsersExportValues,
  usersActiveCountFor,
  usersEntityValues,
  usersIncludedIds,
  usersTotalActiveCount,
} from '../export/users-export-values'
import { MAX_IMPORT_ROWS } from '../import/parseWorkbook'

const k = (suffix: string) => `users.export.${suffix}`
const DAY = 'yyyy-MM-dd'

export type UsersExportStep = 'filters' | 'result'

export interface UsersExportResult {
  rows: number
  sheets: number
}

/**
 * The Platform Users module's own Export Data page: the member roster, in one workbook.
 *
 * Two steps: `filters` is an accordion/date-range/summary-bar screen, `result` is a completion
 * panel — there is no per-row review or partial-failure state to show, unlike Import, because a
 * workbook build either produces the file or it doesn't.
 */
export function useUsersExportPage() {
  const { t } = useTranslation()
  const permissions = authStore((state) => state.permissions)
  const [step, setStep] = useState<UsersExportStep>('filters')
  const [isExporting, setIsExporting] = useState(false)
  const [writing, setWriting] = useState<WorkbookProgress | null>(null)
  const [openSections, setOpenSections] = useState<ReadonlySet<string>>(
    new Set()
  )
  const [result, setResult] = useState<UsersExportResult | null>(null)

  const allowed = useMemo(() => {
    const ids = new Set<ExportSheetId>()
    for (const sheet of USERS_EXPORT_SHEETS) {
      if (permissions.includes(sheet.permission)) ids.add(sheet.id)
    }
    return ids
  }, [permissions])

  const methods = useForm<ExportFormValues>({
    defaultValues: defaultUsersExportValues(allowed),
  })

  // The whole bag, so counts recompute live as any control changes — no resolver; see
  // `@/shared/export/sheet/values` for why.
  const values = useWatch({ control: methods.control }) as ExportFormValues

  const included = useMemo(() => usersIncludedIds(values), [values])
  const { states, isLoading, refetch } = useUsersExportRows(included)
  const { lookups } = useUsersExportLookups()

  const plan = useMemo(
    () => buildUsersExportPlan({ values, lookups, rowsById: states, allowed }),
    [values, lookups, states, allowed]
  )

  const matchedById = useMemo(() => {
    const map = new Map<ExportSheetId, number>()
    for (const entry of plan.sheets) map.set(entry.id, entry.matched.matched)
    return map
  }, [plan])

  const entityName = useCallback(
    (id: ExportSheetId) => t(k(`entities.${id}`)),
    [t]
  )

  const datelessEntities = useMemo(
    () =>
      USERS_EXPORT_SHEETS.filter(
        (sheet) =>
          !sheet.hasDates && usersEntityValues(values, sheet.id).included
      ).map((sheet) => entityName(sheet.id)),
    [values, entityName]
  )

  const provenance = useCallback((): string[] => {
    const lines = [t(k('provenance.heading'), { at: format(new Date(), DAY) })]
    const { from, to } = values.dateRange ?? {}
    const target = t(
      k(
        values.dateTarget === 'updated_at'
          ? 'dates.targetUpdated'
          : 'dates.targetCreated'
      )
    )
    if (from && to) {
      lines.push(
        t(k('provenance.dateRange'), {
          target,
          from: format(from, DAY),
          to: format(to, DAY),
        })
      )
    } else if (to) {
      lines.push(
        t(k('provenance.dateOpenStart'), { target, to: format(to, DAY) })
      )
    } else if (from) {
      lines.push(
        t(k('provenance.dateOpenEnd'), { target, from: format(from, DAY) })
      )
    } else {
      lines.push(t(k('provenance.noDateRange')))
    }
    for (const entry of plan.sheets) {
      const count = usersActiveCountFor(values, entry.id)
      lines.push(
        t(k('provenance.sheetLine'), {
          sheet: entityName(entry.id),
          matched: entry.matched.matched,
          total: entry.total,
          filters: count > 0 ? t(k('provenance.withFilters'), { count }) : '',
        })
      )
    }
    return lines
  }, [values, plan, t, entityName])

  const onExport = useCallback(async () => {
    setIsExporting(true)
    setWriting(null)
    try {
      await runUsersExport(plan, {
        provenance: provenance(),
        lookups,
        // Named progress, not a spinner: "Writing Users… 1 of 1" is the difference between
        // waiting and wondering whether it has hung.
        onProgress: setWriting,
      })
      setResult({ rows: plan.totalRows, sheets: plan.sheetCount })
      setStep('result')
      toast.success(t(k('toast.done')))
    } catch {
      toast.error(t(k('toast.failed')))
    } finally {
      setIsExporting(false)
      setWriting(null)
    }
  }, [plan, provenance, lookups, t])

  const onReset = useCallback(() => {
    // Keeps which sheets are ticked — Reset clears FILTERS, and silently re-ticking a sheet
    // somebody had deliberately excluded would be a different, unasked-for action.
    const fresh = defaultUsersExportValues(allowed)
    methods.reset({
      ...fresh,
      entities: Object.fromEntries(
        USERS_EXPORT_SHEETS.map((sheet) => [
          sheet.id,
          {
            included: usersEntityValues(values, sheet.id).included,
            filters: fresh.entities[sheet.id]?.filters ?? {},
          },
        ])
      ),
    })
  }, [allowed, methods, values])

  const toggleSection = useCallback((id: ExportSheetId, open: boolean) => {
    setOpenSections((prev) => {
      const next = new Set(prev)
      if (open) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  /** Back to the filters step for another export, without discarding what was ticked. */
  const startOver = useCallback(() => {
    setResult(null)
    setStep('filters')
  }, [])

  return {
    step,
    methods,
    values,
    allowed,
    states,
    lookups,
    plan,
    matchedById,
    openSections,
    datelessEntities,
    entityName,
    activeFilters: usersTotalActiveCount(values),
    isLoading,
    isExporting,
    writing,
    result,
    // A warning, never a gate — Export stays enabled above the threshold. See EXPORT_WARN_CELLS.
    isHeavy: plan.estimatedCells > EXPORT_WARN_CELLS,
    // Named, not a flag: the remedy is to narrow THIS sheet until it is under the cap. See
    // `REIMPORTABLE` in `build-users-export-workbook.ts`.
    notReimportable: plan.notReimportable.map(entityName),
    reimportMax: MAX_IMPORT_ROWS,
    canExport: plan.sheetCount > 0 && !isLoading,
    onExport,
    onReset,
    refetch,
    toggleSection,
    startOver,
  }
}
