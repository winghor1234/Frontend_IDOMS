import type { DecisionInput } from '@/modules/common/api/decision'
import type { DecisionKind } from '@/modules/obligations/api/queries'
import { useDecideObligation } from '@/modules/obligations/api/queries'
import { useDecideProject } from '@/modules/projects/api/queries'
import type { ApprovalRequest } from '../model/types'

/**
 * A decision on a request, sent to the record that owns it (registrations to `/projects/:id`,
 * the rest to `/obligations/:id`), which moves
 * its own status.
 */
export function useDecideRequest() {
  const obligation = useDecideObligation()
  const project = useDecideProject()
  const owners: Record<
    string,
    { mutateAsync: (v: DecisionInput) => Promise<unknown> }
  > = {
    project,
  }
  return {
    isPending: obligation.isPending || project.isPending,
    mutateAsync: (v: {
      request: Pick<ApprovalRequest, 'entity_type' | 'entity_id'>
      decision: DecisionKind
      comment?: string
    }) =>
      (owners[v.request.entity_type] ?? obligation).mutateAsync({
        id: v.request.entity_id,
        decision: v.decision,
        comment: v.comment,
      }),
  }
}
