import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { authStore } from '@/core/auth/auth-store'
import { useApprovalQueue } from '../api/queries'
import { decideBlockFor } from '../components/decision-box'
import type { QueueRow } from '../components/queue-table'
import {
  bulkApprovable,
  currentStep,
  filterQueue,
  lateCount,
  requestSla,
  tabCounts,
} from '../model/queue.rules'
import type { QueueSearch } from '../model/types'
import { useDecideRequest } from './use-decide-request'

const DECIDE_CODES = ['obligations.review', 'obligations.approve']

/** Queue rows for the current filters, plus the selection and the bulk approval. */
export function useApprovalQueueView(search: QueueSearch) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.bulk',
  })
  const queue = useApprovalQueue()
  const userId = authStore((s) => s.user?.id)
  const permissions = authStore((s) => s.permissions)
  const decide = useDecideRequest()
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [busy, setBusy] = useState(false)

  const all = queue.data ?? []
  const today = new Date()
  const rows: QueueRow[] = useMemo(() => {
    const now = new Date()
    return filterQueue(queue.data ?? [], search, now).map((request) => {
      const canDecide = decideBlockFor(request, userId, permissions) === null
      return {
        request,
        canDecide,
        sla: requestSla(request, now),
        selectable: bulkApprovable(request, canDecide),
      }
    })
  }, [queue.data, search, userId, permissions])

  // Only ticked rows still on screen and still approvable count.
  const picked = rows.filter((r) => r.selectable && selected.has(r.request.id))

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const toggleAll = (on: boolean) =>
    setSelected(
      on
        ? new Set(rows.filter((r) => r.selectable).map((r) => r.request.id))
        : new Set()
    )

  /** One request at a time (each decision runs its own checks and status move). */
  async function approvePicked() {
    setBusy(true)
    let failed = 0
    for (const { request } of picked) {
      try {
        await decide.mutateAsync({ request, decision: 'approve' })
      } catch {
        failed += 1
      }
    }
    setBusy(false)
    setSelected(new Set())
    const done = picked.length - failed
    if (done) toast.success(k('done', { count: done }))
    if (failed) toast.error(k('failed', { count: failed }))
  }

  return {
    queue,
    rows,
    counts: tabCounts(all),
    late: lateCount(all, today),
    total: all.length,
    // Read-only: no decide permission and not named on any open step.
    viewOnly:
      !permissions.some((p) => DECIDE_CODES.includes(p)) &&
      !all.some((r) => userId && currentStep(r)?.assignee_ids.includes(userId)),
    selected,
    picked: picked.map((r) => r.request),
    toggle,
    toggleAll,
    clear: () => setSelected(new Set()),
    approvePicked,
    busy,
  }
}
