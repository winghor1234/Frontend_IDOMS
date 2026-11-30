import { AlertTriangle, ChevronDown, Loader2, RotateCw } from 'lucide-react'
import { Controller, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/components/ui/collapsible'
import { MAX_ROWS_PER_ENTITY } from '@/shared/export'
import type {
  ExportLookups,
  ExportSheetHandle,
} from '@/shared/export/sheet/export-sheet'
import type { SheetLoadState } from '@/shared/export/sheet/load-state'

import { ExportEntityFields } from './ExportEntityFields'

/**
 * Every export page shares this chrome's copy (`exportData.section.*`) rather than each having
 * its own translated "128 of 402 matched" / "Loading…" — the text is generic to "an entity in an
 * export workbook".
 */
const k = (suffix: string) => `exportData.${suffix}`

export interface ExportEntitySectionProps {
  sheet: ExportSheetHandle
  name: string
  state: SheetLoadState
  matched: number
  activeFilters: number
  included: boolean
  allowed: boolean
  open: boolean
  lookups: ExportLookups
  onOpenChange: (open: boolean) => void
  onRetry: () => void
}

/**
 * One entity's row in the panel: tick it to include, expand it to filter it.
 *
 * Shared by every export page in the app. The include checkbox sits OUTSIDE the collapsible
 * trigger deliberately — nested inside it, every attempt to untick an entity would also expand
 * it, which is the opposite of what someone removing a sheet from the export wants.
 *
 * The `128 of 402` badge is the reason the page loads rows up front. It is also the reason the
 * loading state shows a running count rather than a spinner alone: on a large catalog this is
 * twenty sequential requests, and a number that keeps moving is the difference between waiting
 * and wondering.
 */
export function ExportEntitySection({
  sheet,
  name,
  state,
  matched,
  activeFilters,
  included,
  allowed,
  open,
  lookups,
  onOpenChange,
  onRetry,
}: ExportEntitySectionProps) {
  const { t } = useTranslation()
  const { control } = useFormContext()
  const ready = state.status === 'ready'

  return (
    <Collapsible
      open={open && allowed}
      onOpenChange={onOpenChange}
      className={cn(
        'rounded-lg border border-border/60 bg-card transition-colors',
        !included && 'opacity-60'
      )}
    >
      <div className="flex items-center gap-3 px-3 py-2.5">
        <Controller
          name={`entities.${sheet.id}.included`}
          control={control}
          render={({ field }) => (
            <Checkbox
              checked={Boolean(field.value)}
              onCheckedChange={(next) => field.onChange(next === true)}
              disabled={!allowed}
              aria-label={t(k('section.include'), { name })}
            />
          )}
        />

        <CollapsibleTrigger asChild>
          <button
            type="button"
            disabled={!allowed}
            className="flex flex-1 items-center gap-2 text-left disabled:cursor-not-allowed"
          >
            <span className="font-medium text-sm">{name}</span>

            {state.status === 'loading' && (
              <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                <Loader2 className="size-3 animate-spin" aria-hidden />
                {t(k('section.loading'), { loaded: state.loaded })}
              </span>
            )}

            {ready && included && (
              <Badge variant="secondary" className="font-normal tabular-nums">
                {t(k('section.matched'), { matched, total: state.total })}
              </Badge>
            )}

            {activeFilters > 0 && (
              <Badge variant="outline" className="font-normal">
                {t(k('section.filterCount'), { count: activeFilters })}
              </Badge>
            )}

            {!allowed && (
              <span className="text-muted-foreground text-xs">
                {t(k('section.noPermission'))}
              </span>
            )}

            <ChevronDown
              aria-hidden
              className={cn(
                'ml-auto size-4 shrink-0 text-muted-foreground transition-transform',
                open && 'rotate-180'
              )}
            />
          </button>
        </CollapsibleTrigger>

        {state.status === 'error' && (
          <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
            <RotateCw aria-hidden className="size-3.5" />
            {t(k('section.retry'))}
          </Button>
        )}
      </div>

      <CollapsibleContent className="space-y-3 border-border/60 border-t px-3 py-4">
        {!sheet.hasDates && (
          <p className="text-muted-foreground text-xs">
            {t(k('section.noDateField'))}
          </p>
        )}

        {state.truncated && (
          <p className="flex items-start gap-1.5 text-amber-600 text-xs dark:text-amber-500">
            <AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {t(k('section.truncated'), { limit: MAX_ROWS_PER_ENTITY })}
          </p>
        )}

        <ExportEntityFields
          sheet={sheet}
          rows={state.rows}
          lookups={lookups}
          disabled={!included}
        />

        {ready && included && matched === 0 && (
          <p className="text-muted-foreground text-xs">
            {t(k('section.empty'))}
          </p>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}
