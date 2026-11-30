import { Link, useNavigate } from '@tanstack/react-router'
import { AlertTriangle, Upload } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import {
  FormStepper,
  type FormStepperStep,
} from '@/shared/components/form/form-stepper'
import { FormPageHeader } from '@/shared/components/layout/form-page-header'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { useLimitUsage } from '@/shared/entitlements'
import { ExcelImportProgress, ExcelImportSummary } from '@/shared/import'
import {
  ImportResultStep,
  ImportUploadStep,
  useImportLeaveGuard,
} from '@/shared/import/review'

import { ImportReviewGrid } from '../components/import/ImportReviewGrid'
import { resolveServerMessage, snapshotOf } from '../import/issues'
import {
  buildVerdicts,
  countSeatBlocked,
  countUpdates,
} from '../import/verdicts'
import { useUserImportPage } from './useUserImportPage'

const LIST_ROUTE = '/platform/users'
const STEP_INDEX = {
  upload: 0,
  summary: 1,
  review: 2,
  committing: 3,
  result: 3,
} as const

const k = (suffix: string) => `users.import.${suffix}`

/**
 * Full-page bulk user import: Upload → Check → Review & fix → Result.
 *
 * The browser parses the `.xlsx` and posts JSON; the file itself never leaves the device. The
 * "Check" step exists so nobody lands in a 500-row editor without first seeing what the file
 * contains — and, uniquely for this importer, whether the user limit has room for it.
 */
export function UserImportPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const page = useUserImportPage()
  const seats = useLimitUsage('max_users')

  // Armed while there is unsaved editing, and unconditionally mid-commit.
  useImportLeaveGuard({
    dirty: page.step === 'review' && page.reviewDirty,
    committing: page.step === 'committing',
  })

  // Summary counts. Before the server preview answers these are provisional — everything reads as
  // "new" — so the tiles are muted and labelled as such rather than quietly lying.
  const summary = React.useMemo(() => {
    const verdicts = buildVerdicts(
      page.rows,
      page.rows.map((row, index) => ({
        server: page.preview.get(index),
        snapshot: snapshotOf(row),
      }))
    )
    const updates = countUpdates(verdicts)
    return {
      create: verdicts.filter((v) => v.ok).length - updates,
      update: updates,
      issues: verdicts.filter((v) => !v.ok).length,
      seatBlocked: countSeatBlocked(verdicts),
    }
  }, [page.rows, page.preview])

  const stepIndex = STEP_INDEX[page.step]
  const steps: FormStepperStep[] = [
    {
      id: 'upload',
      title: t('import.steps.upload'),
      state: stepIndex > STEP_INDEX.upload ? 'complete' : undefined,
    },
    {
      id: 'summary',
      title: t(k('stepConfirm')),
      state: stepIndex > STEP_INDEX.summary ? 'complete' : undefined,
    },
    {
      id: 'review',
      title: t(k('stepReview')),
      state: stepIndex > STEP_INDEX.review ? 'complete' : undefined,
    },
    { id: 'result', title: t('import.steps.result') },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <FormPageHeader
        crumbs={[
          { label: t('users.page.title'), to: LIST_ROUTE },
          { label: t(k('title')) },
        ]}
        icon={<Upload />}
        title={t(k('title'))}
        description={t(k('description'))}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to={LIST_ROUTE}>{t('users.page.title')}</Link>
          </Button>
        }
      />

      <FormStepper
        orientation="horizontal"
        steps={steps}
        activeIndex={stepIndex}
        // Clicking back to Upload from anywhere before the commit starts over. Deliberately no
        // jumping FORWARD: the review grid must be seeded by a real parse + preview, never by a
        // click on a step header.
        onStepChange={(index) => {
          if (index === STEP_INDEX.upload && page.step !== 'committing')
            page.reset()
        }}
      >
        {page.step === 'upload' && (
          <ImportUploadStep
            isDownloading={page.isDownloading}
            isParsing={page.isParsing}
            onDownloadTemplate={page.downloadTemplate}
            onFileSelected={page.selectFile}
            safetyNote={t(k('safetyNote'))}
            parsingLabel={t(k('parsing'))}
          />
        )}

        {page.step === 'summary' && page.file && (
          <div className="space-y-4">
            <ExcelImportSummary
              fileName={page.file.name}
              sheetCounts={[{ label: 'Users', count: page.rows.length }]}
              createCount={summary.create}
              updateCount={summary.update}
              errorCount={summary.issues}
              isChecking={page.previewFailed}
            />

            {/*
              The one thing an operator cannot discover by reading their own spreadsheet: whether
              the user limit has room for it. Shown here rather than at the end, because the
              answer changes what they do next — trim the file.
            */}
            {summary.seatBlocked > 0 && (
              <Alert variant="destructive">
                <AlertTriangle aria-hidden />
                <AlertTitle>
                  {t(k('seats.title'), {
                    count: summary.seatBlocked,
                    remaining: Number.isFinite(seats.remaining)
                      ? seats.remaining
                      : 0,
                  })}
                </AlertTitle>
                <AlertDescription>{t(k('seats.description'))}</AlertDescription>
              </Alert>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={page.reset}>
                {t('import.actions.back')}
              </Button>
              {/*
                Enabled even when the file is over the seat cap: the rows that fit should still
                import. Blocking the whole file would leave an operator with a big roster and a few
                free seats unable to do anything at all.
              */}
              <Button onClick={page.confirmSummary}>
                {t('import.actions.continue')}
              </Button>
            </div>
          </div>
        )}

        {page.step === 'review' && (
          <ImportReviewGrid
            // Remounts on a new file or a "fix the failed rows", which is how the grid re-seeds its
            // per-row server metadata. See `useRowMeta`.
            key={page.gridGeneration}
            initialRows={page.rows}
            preview={page.preview}
            previewFailed={page.previewFailed}
            roleNames={page.roleNames}
            onSubmit={page.submit}
            onReset={page.reset}
            onDirtyChange={page.setReviewDirty}
          />
        )}

        {page.step === 'committing' && (
          <ExcelImportProgress
            state={page.commitState}
            onCancel={page.cancel}
          />
        )}

        {page.step === 'result' && page.result && (
          <div className="space-y-4">
            <ImportResultStep
              result={page.result}
              failedCount={page.failedRows.length}
              onDownloadFailed={page.downloadFailed}
              onFixRemaining={page.fixRemaining}
              onImportAnother={page.reset}
              onDone={() => void navigate({ to: LIST_ROUTE })}
              // Commit-time failures translate too — a seat taken between the preview and the write,
              // or someone invited by another admin mid-review, would otherwise be the one English
              // sentence left on screen.
              resolveMessage={(item) =>
                resolveServerMessage(t, {
                  serverMessage: item.message ?? null,
                  serverCode: item.code ?? null,
                  serverParams: item.detail ?? null,
                })
              }
            />

            {/*
              Says what happened to the invitations, which the generic result step cannot know.
              Without it "42 created" leaves open whether 42 people were just emailed.
            */}
            {page.result.created_count > 0 && (
              <p className="text-muted-foreground text-sm">
                {page.sentInvites
                  ? t(k('result.invitesSent'), {
                      count: page.result.created_count,
                    })
                  : t(k('result.invitesPending'), {
                      count: page.result.created_count,
                    })}
              </p>
            )}
          </div>
        )}
      </FormStepper>
    </div>
  )
}
