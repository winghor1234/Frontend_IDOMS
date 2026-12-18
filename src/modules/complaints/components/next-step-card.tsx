import {
  Archive,
  Check,
  CheckCircle2,
  Eye,
  Plus,
  Search,
  User,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import type { ComplaintActions } from '../hooks/use-complaint-actions'
import type { actionsFor } from '../model/complaint.rules'
import type { ComplaintStatus } from '../model/types'

/** "ຂັ້ນຕໍ່ໄປ": what happens next and the buttons this role may press. */
export function NextStepCard({
  status,
  can,
  act,
}: {
  status: ComplaintStatus
  can: ReturnType<typeof actionsFor>
  act: ComplaintActions
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.detail',
  })
  const busy = act.busy
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-lg border border-primary/30 border-l-4 border-l-primary bg-card p-4">
      <div className="min-w-64 flex-1">
        <small className="text-muted-foreground">{k('next')}</small>
        <b className="block">{k(`nextTitle.${status}`)}</b>
        <small className="text-muted-foreground">
          {k(`nextDesc.${status}`)}
        </small>
      </div>
      <div className="flex flex-wrap gap-2">
        {can.receive && (
          <Button disabled={busy} onClick={() => act.step('receive')}>
            <Check className="mr-2 size-4" />
            {k('receive')}
          </Button>
        )}
        {can.review && (
          <Button disabled={busy} onClick={() => act.step('review')}>
            <Eye className="mr-2 size-4" />
            {k('review')}
          </Button>
        )}
        {can.assign && (
          <Button onClick={() => act.open('assign')}>
            <User className="mr-2 size-4" />
            {k('assign')}
          </Button>
        )}
        {can.start && (
          <Button disabled={busy} onClick={() => act.step('start')}>
            <Search className="mr-2 size-4" />
            {k('start')}
          </Button>
        )}
        {can.investigate && (
          <>
            <Button variant="outline" onClick={() => act.open('entry')}>
              <Plus className="mr-2 size-4" />
              {k('addEntry')}
            </Button>
            <Button onClick={() => act.open('resolve')}>
              <CheckCircle2 className="mr-2 size-4" />
              {k('resolve')}
            </Button>
          </>
        )}
        {can.close && (
          <Button onClick={() => act.open('close')}>
            <Archive className="mr-2 size-4" />
            {k('close')}
          </Button>
        )}
        {can.reject && (
          <Button
            variant="outline"
            className="border-(--tone-bad-line) text-(--tone-bad)"
            onClick={() => act.open('reject')}
          >
            {k('reject')}
          </Button>
        )}
      </div>
    </section>
  )
}
