import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Progress } from '@/shared/components/ui/progress'
import { percent } from '../model/imports.rules'
import type { Job } from '../model/types'

/** "ກຳລັງນຳເຂົ້າ… 62%" — the job is polled; leaving the page does not stop it. */
export function ProgressStep({ job }: { job: Job }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.imports.progress',
  })
  const total = job.counts.total
  const pct = percent(job.processed_rows, total)
  return (
    <section className="space-y-3 rounded-lg border bg-card p-6 text-center">
      <Loader2
        aria-hidden
        className="mx-auto size-8 animate-spin text-primary"
      />
      <h2 className="m-0 font-semibold text-lg">{k('title', { pct })}</h2>
      <Progress value={pct} aria-label={k('title', { pct })} />
      <p className="m-0 text-muted-foreground text-sm">
        {k('text', { done: job.processed_rows, total })}
      </p>
      <p className="m-0 text-sm">{k('leave')}</p>
    </section>
  )
}
