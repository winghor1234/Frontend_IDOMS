import { authStore } from '@/core/auth/auth-store'
import { useApprovalQueue } from '../api/queries'
import { decideBlockFor } from '../components/decision-box'
import { filterQueue } from '../model/queue.rules'

/** "ລາຍການຕໍ່ໄປ": the most urgent other request the user may decide. */
export function useNextRequest(currentId: string) {
  const queue = useApprovalQueue()
  const userId = authStore((s) => s.user?.id)
  const permissions = authStore((s) => s.permissions)
  return filterQueue(queue.data ?? [], {}, new Date()).find(
    (r) => r.id !== currentId && decideBlockFor(r, userId, permissions) === null
  )
}
