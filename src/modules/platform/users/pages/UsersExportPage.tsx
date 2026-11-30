import { Link } from '@tanstack/react-router'
import { CheckCircle2, Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { FormProvider, FormSectionCard } from '@/shared/components/form'
import {
  FormStepper,
  type FormStepperStep,
} from '@/shared/components/form/form-stepper'
import { FormPageHeader } from '@/shared/components/layout/form-page-header'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { ExportDateSection } from '@/shared/export/components/ExportDateSection'
import { ExportEntitySection } from '@/shared/export/components/ExportEntitySection'
import { ExportSummaryBar } from '@/shared/export/components/ExportSummaryBar'
import { USERS_EXPORT_SHEETS } from '../export/users-export-sheets'
import { usersActiveCountFor } from '../export/users-export-values'
import { useUsersExportPage } from './useUsersExportPage'

const LIST_ROUTE = '/platform/users'
const STEP_INDEX = { filters: 0, result: 1 } as const
const k = (suffix: string) => `users.export.${suffix}`

/**
 * Full-page Users export: Filters → Result. Same page chrome as the module's Import wizard.
 *
 * Two steps, not four: nothing here can partially fail per row the way an import commit can, so
 * there is no review or per-item result list — the workbook either builds or it doesn't.
 */
export function UsersExportPage() {
  const { t } = useTranslation()
  const page = useUsersExportPage()

  const stepIndex = STEP_INDEX[page.step]
  const steps: FormStepperStep[] = [
    {
      id: 'filters',
      title: t(k('stepFilters')),
      state: stepIndex > STEP_INDEX.filters ? 'complete' : undefined,
    },
    { id: 'result', title: t(k('stepResult')) },
  ]

  return (
    <FormProvider methods={page.methods} onSubmit={() => undefined}>
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        <FormPageHeader
          crumbs={[
            { label: t('users.page.title'), to: LIST_ROUTE },
            { label: t(k('title')) },
          ]}
          icon={<Download />}
          title={t(k('title'))}
          description={t(k('description'))}
          actions={
            <div className="flex items-center gap-2">
              {page.step === 'filters' && page.activeFilters > 0 && (
                <Badge variant="secondary" className="font-normal">
                  {t(k('summary.activeFilters'), { count: page.activeFilters })}
                </Badge>
              )}
              <Button variant="outline" size="sm" asChild>
                <Link to={LIST_ROUTE}>{t('users.page.title')}</Link>
              </Button>
            </div>
          }
        />

        <FormStepper
          orientation="horizontal"
          steps={steps}
          activeIndex={stepIndex}
          // No jumping forward without a real export, same stance Import takes on its own steps.
          onStepChange={(index) => {
            if (index === STEP_INDEX.filters) page.startOver()
          }}
        >
          {page.step === 'filters' && (
            <div className="space-y-6">
              <ExportDateSection datelessEntities={page.datelessEntities} />

              <div className="space-y-2">
                {USERS_EXPORT_SHEETS.map((sheet) => (
                  <ExportEntitySection
                    key={sheet.id}
                    sheet={sheet}
                    name={page.entityName(sheet.id)}
                    state={
                      page.states.get(sheet.id) ?? {
                        rows: [],
                        total: 0,
                        loaded: 0,
                        truncated: false,
                        status: 'idle',
                      }
                    }
                    matched={page.matchedById.get(sheet.id) ?? 0}
                    activeFilters={usersActiveCountFor(page.values, sheet.id)}
                    included={page.values.entities[sheet.id]?.included ?? false}
                    allowed={page.allowed.has(sheet.id)}
                    open={page.openSections.has(sheet.id)}
                    lookups={page.lookups}
                    onOpenChange={(open) => page.toggleSection(sheet.id, open)}
                    onRetry={page.refetch}
                  />
                ))}
              </div>

              <ExportSummaryBar
                totalRows={page.plan.totalRows}
                sheetCount={page.plan.sheetCount}
                activeFilters={page.activeFilters}
                isBusy={page.isExporting || page.isLoading}
                canExport={page.canExport}
                isHeavy={page.isHeavy}
                writing={page.writing}
                notReimportable={page.notReimportable}
                reimportMax={page.reimportMax}
                onExport={page.onExport}
                onReset={page.onReset}
              />
            </div>
          )}

          {page.step === 'result' && page.result && (
            <FormSectionCard
              accent="emerald"
              icon={<CheckCircle2 aria-hidden />}
              title={t(k('result.title'))}
              description={t(k('result.description'), {
                rows: page.result.rows,
                sheets: page.result.sheets,
              })}
            >
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={page.startOver}>
                  {t(k('result.exportAgain'))}
                </Button>
                <Button asChild>
                  <Link to={LIST_ROUTE}>{t(k('result.done'))}</Link>
                </Button>
              </div>
            </FormSectionCard>
          )}
        </FormStepper>
      </div>
    </FormProvider>
  )
}
