import { useParams, useSearch } from '@tanstack/react-router'
import { Ban, Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Banner } from '@/modules/common/components/banner'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useImportJob } from '../api/queries'
import { CommitDialog } from '../components/commit-dialog'
import { DuplicatesStep } from '../components/duplicates-step'
import { MapStep } from '../components/map-step'
import { PreviewStep } from '../components/preview-step'
import { ProgressStep } from '../components/progress-step'
import { ResultStep } from '../components/result-step'
import { ValidateStep } from '../components/validate-step'
import { WizardShell } from '../components/wizard-shell'
import { useJobWizard } from '../hooks/use-job-wizard'
import {
  type JobScreen,
  screenOf,
  stepAt,
  unmappedRequired,
  usedTwice,
} from '../model/imports.rules'
import type { Job } from '../model/types'

/** /imports/$jobId?step= — wizard steps 3–7 of one uploaded file, then its progress / result. */
export function ImportJobPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const { jobId } = useParams({ from: '/_app/imports/$jobId' })
  const job = useImportJob(jobId)
  if (job.isLoading) return <LoadingState />
  if (!job.data) return <EmptyState title={k('wizard.notFound')} />
  return <JobWizard key={job.data.id} job={job.data} />
}

function JobWizard({ job }: { job: Job }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const search = useSearch({ from: '/_app/imports/$jobId' })
  const w = useJobWizard(job)
  const screen = screenOf(job, search.step)

  return (
    <WizardShell
      title={k('wizard.title', { type: k(`type.${job.type}`) })}
      description={k('wizard.desc', {
        file: job.file_name,
        count: job.total_rows,
      })}
      step={stepAt(screen)}
      onAbort={w.editable ? w.abort : undefined}
      aborting={w.cancelling}
    >
      {!job.mine && job.status !== 'IMPORTED' && (
        <Banner tone="info" icon={Eye}>
          {k('wizard.notMine', { name: job.created_by ?? '—' })}
        </Banner>
      )}
      {screen === 'cancelled' && (
        <Banner tone="warn" icon={Ban}>
          {k('wizard.cancelled')}
        </Banner>
      )}
      {screen === 'preview' && (
        <PreviewStep
          job={job}
          headerRow={w.headerRow}
          onHeaderRow={w.setHeaderRow}
        />
      )}
      {screen === 'map' && (
        <MapStep
          job={job}
          headerRow={w.headerRow}
          mapping={w.mapping}
          onChange={w.setMapping}
        />
      )}
      {screen === 'validate' && (
        <ValidateStep job={job} editable={w.editable} />
      )}
      {screen === 'duplicates' && (
        <DuplicatesStep job={job} editable={w.editable} />
      )}
      {screen === 'progress' && <ProgressStep job={job} />}
      {screen === 'result' && <ResultStep job={job} />}
      <StepActions job={job} screen={screen} w={w} />
      {w.editable && (
        <CommitDialog
          job={job}
          open={w.confirming}
          busy={w.busy}
          onCancel={() => w.setConfirming(false)}
          onConfirm={w.commit}
        />
      )}
    </WizardShell>
  )
}

/** The back / next row under each step. */
function StepActions({
  job,
  screen,
  w,
}: {
  job: Job
  screen: JobScreen
  w: ReturnType<typeof useJobWizard>
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const missing = unmappedRequired(job.fields, w.mapping)
  const twice = usedTwice(w.mapping)
  const checked = job.status === 'VALIDATED'
  const row = (back: React.ReactNode, next: React.ReactNode, note?: string) => (
    <div className="flex flex-wrap items-center gap-2">
      {back}
      {note && <span className="text-(--tone-bad) text-sm">{note}</span>}
      <span className="ml-auto">{next}</span>
    </div>
  )
  const back = (step: Parameters<typeof w.go>[0], label = k('wizard.back')) => (
    <Button variant="outline" onClick={() => w.go(step)}>
      {label}
    </Button>
  )

  if (screen === 'preview')
    return row(
      null,
      <Button onClick={() => w.go('map')}>{k('preview.toMap')}</Button>
    )
  if (screen === 'map')
    return row(
      back('preview'),
      w.editable ? (
        <Button
          disabled={w.busy || missing.length > 0 || twice}
          onClick={w.check}
        >
          {k('map.check')}
        </Button>
      ) : (
        checked && (
          <Button onClick={() => w.go('validate')}>{k('wizard.next')}</Button>
        )
      ),
      missing.length
        ? k('map.unmapped', {
            fields: missing.map((f) => k(`fields.${f}`)).join(', '),
          })
        : twice
          ? k('map.twice')
          : undefined
    )
  if (screen === 'validate')
    return row(
      back('map'),
      <Button onClick={() => w.go('duplicates')}>{k('validate.toDups')}</Button>
    )
  if (screen === 'duplicates')
    return row(
      back('validate', k('dups.backValidate')),
      w.editable && (
        <Button
          disabled={w.busy || job.plan.create + job.plan.update === 0}
          onClick={() => w.setConfirming(true)}
        >
          {k('dups.review')}
        </Button>
      )
    )
  return null
}
