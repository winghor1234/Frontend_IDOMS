import type { BarcodeLabelData } from '@/shared/barcode'
import { userLabel } from '@/shared/lib/user-label'

import type { PlatformMember } from '../../api/types'

/**
 * Adapts one member to the renderer's domain-agnostic input shape.
 *
 * `staff_id` fills the `sku` row (an org's own employee number, the closest analogue to a
 * item SKU) and `staff_title` fills `category`, falling back to the assigned role's name
 * when no custom title was set — a printed card should never show a blank line where a job
 * title belongs. `unit` and `price` have no staff analogue and are left off `supportedFields`
 * in the spec, not merely unset here.
 */
export function toStaffBarcodeLabelData(
  member: PlatformMember
): BarcodeLabelData {
  return {
    id: member.id,
    barcode: member.barcode ?? '',
    name: userLabel(member) || undefined,
    sku: member.staff_id ?? undefined,
    category: member.staff_title || member.role?.name || undefined,
  }
}
