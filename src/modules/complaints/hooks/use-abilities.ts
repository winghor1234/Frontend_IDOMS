import { useCan } from '@/core/permissions/permission-hooks'
import type { Abilities } from '../model/complaint.rules'

/** What the signed-in role may do with complaints. */
export function useAbilities(): Abilities {
  return {
    manage: useCan('complaints.manage'),
    assign: useCan('complaints.assign'),
    work: useCan('complaints.work'),
  }
}
