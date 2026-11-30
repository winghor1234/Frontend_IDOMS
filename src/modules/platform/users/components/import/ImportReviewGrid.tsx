import { AlertTriangle, Plus } from 'lucide-react'
import * as React from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { FormProvider } from '@/shared/components/form'
import { ExternalFieldErrorProvider } from '@/shared/components/form/core/useFieldError'
import { Alert, AlertTitle } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import { Switch } from '@/shared/components/ui/switch'
import { ImportReviewFooter, ImportReviewToolbar } from '@/shared/import/review'

import type { UserImportPreviewRow } from '../../api/use-import-users'
import type { ImportRowValues } from '../../import/rows'
import { ImportRowCard } from './ImportRowCard'
import { useImportLookupOptions } from './useImportLookupOptions'
import { type ReviewGridForm, useUserReviewGrid } from './useUserReviewGrid'

const k = (suffix: string) => `users.import.${suffix}`

export interface ImportReviewGridProps {
  initialRows: ImportRowValues[]
  preview: Map<number, UserImportPreviewRow>
  previewFailed: boolean
  roleNames: string[]
  onSubmit: (
    edited: ImportRowValues[],
    valid: ImportRowValues[],
    sendInvites: boolean
  ) => void
  onReset: () => void
  onDirtyChange: (dirty: boolean) => void
}

/**
 * The review grid — where the operator fixes rows and decides to import.
 *
 * **No zod resolver, on purpose.** A resolver over `{ rows: [...] }` makes `handleSubmit` refuse to
 * fire while ANY row is invalid, which is the all-or-nothing gate that makes a 300-row import with
 * 3 bad rows unusable. React Hook Form is used here purely as the field store; validity is computed
 * per row into a verdict (see `useUserReviewGrid`), and submit sends the rows that pass. The broken
 * ones stay on screen to be fixed.
 *
 * Rows are collapsed by default and only the expanded ones mount their fields, so the page stays
 * responsive at staff-roster scale. RHF's default `shouldUnregister: false` is what makes that safe.
 */
export function ImportReviewGrid({
  initialRows,
  preview,
  previewFailed,
  roleNames,
  onSubmit,
  onReset,
  onDirtyChange,
}: ImportReviewGridProps) {
  const { t } = useTranslation()
  const form = useForm<ReviewGridForm>({
    defaultValues: { rows: initialRows },
    mode: 'onChange',
  })
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'rows',
  })
  const array = React.useMemo(() => ({ append, remove }), [append, remove])
  const grid = useUserReviewGrid(form, initialRows, preview, array)
  const { roleOptions } = useImportLookupOptions(initialRows, roleNames)

  /**
   * Off by default, and deliberately NOT remembered between imports.
   *
   * Every row creates a real membership and spends a user seat either way; this only decides
   * whether a hundred people are emailed at once. A default of "send" turns one misplaced click
   * into a hundred messages that cannot be recalled, so the safe direction is the default and the
   * operator opts in each time.
   */
  const [sendInvites, setSendInvites] = React.useState(false)

  const isDirty = form.formState.isDirty
  React.useEffect(() => {
    onDirtyChange(isDirty)
  }, [isDirty, onDirtyChange])

  const handleImport = () => {
    const { edited, valid } = grid.partition()
    onSubmit(edited, valid, sendInvites)
  }

  return (
    // No resolver is registered, so `handleSubmit` always fires — which is what lets the valid rows
    // import while the broken ones stay on screen.
    <FormProvider methods={form} onSubmit={handleImport}>
      {/*
        Publishes each row's problems to the inputs they concern. One provider for the whole grid:
        its value is memoised on the same verdicts that already give every row card a fresh verdict
        object, so it costs no additional renders.
      */}
      <ExternalFieldErrorProvider value={grid.issueLookup}>
        <div className="space-y-4">
          {previewFailed && (
            <Alert>
              <AlertTriangle aria-hidden />
              <AlertTitle>{t(k('previewFailedBanner'))}</AlertTitle>
            </Alert>
          )}

          {grid.seatBlocked > 0 && (
            <Alert variant="destructive">
              <AlertTriangle aria-hidden />
              <AlertTitle>
                {t(k('seatBlockedBanner'), { count: grid.seatBlocked })}
              </AlertTitle>
            </Alert>
          )}

          {/*
            The one thing an operator cannot see by reading their own spreadsheet: how many rows
            land on people already in the org. Those rows are changed, not re-invited, and use no
            seat — which also decides how many the invite switch below is about.
          */}
          {grid.updateCount > 0 && (
            <Alert>
              <AlertTriangle aria-hidden />
              <AlertTitle>
                {t(k('updatesBanner'), { count: grid.updateCount })}
              </AlertTitle>
            </Alert>
          )}

          <ImportReviewToolbar
            filter={grid.filter}
            onFilterChange={grid.setFilter}
            search={grid.search}
            onSearchChange={grid.setSearch}
            counts={grid.counts}
            shown={grid.visible.length}
            onNextIssue={grid.goToNextIssue}
            searchPlaceholder={t(k('searchPlaceholder'))}
          />

          <div className="space-y-2">
            {grid.visible.length === 0 ? (
              <p className="py-12 text-center text-muted-foreground text-sm">
                {t('import.filters.noMatches')}
              </p>
            ) : (
              grid.visible.map(({ index }) => (
                // Keyed on the field array's stable id, not the index: a removal shifts every
                // index below it, and React would otherwise reuse the wrong card's state.
                <ImportRowCard
                  key={fields[index]?.id ?? index}
                  index={index}
                  verdict={grid.verdicts[index]!}
                  partition={grid.rowIssues[index]!}
                  roleOptions={roleOptions}
                  expanded={grid.expanded.has(index)}
                  onToggle={() => grid.toggle(index)}
                  onRemove={() => grid.removeRow(index)}
                  canRemove={fields.length > 1}
                />
              ))
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={grid.appendRow}
          >
            <Plus className="mr-2 size-4" aria-hidden />
            {t(k('addRow'))}
          </Button>

          {/*
            Sits ABOVE the footer rather than inside it: `ImportReviewFooter` is shared by six
            importers and its one per-module slot is the reassurance line, which is already saying
            something else here. This is also the last thing the operator reads before the button.
          */}
          <div className="rounded-lg border bg-card p-4">
            <div className="flex items-start gap-3">
              <Switch
                id="send-invites"
                checked={sendInvites}
                onCheckedChange={setSendInvites}
                className="mt-0.5"
              />
              <div className="space-y-1">
                <Label htmlFor="send-invites" className="font-medium text-sm">
                  {t(k('sendInvites.label'), {
                    count: grid.validCount - grid.updateCount,
                  })}
                </Label>
                <p className="text-muted-foreground text-xs">
                  {sendInvites
                    ? t(k('sendInvites.on'))
                    : t(k('sendInvites.off'))}
                </p>
              </div>
            </div>
          </div>

          <ImportReviewFooter
            validCount={grid.validCount}
            skippedCount={grid.skipped}
            isSubmitting={form.formState.isSubmitting}
            onReset={onReset}
            note={t(k('seatsNote'))}
          />
        </div>
      </ExternalFieldErrorProvider>
    </FormProvider>
  )
}
