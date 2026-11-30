import { createFileRoute } from '@tanstack/react-router'
import type { ActivitySearchParams } from '@/modules/activity/model/types'
import { ActivityPage } from '@/modules/activity/pages/ActivityPage'

/** A trimmed string, or undefined so the key drops out of the URL entirely. */
function str(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  return trimmed ? trimmed : undefined
}

export const Route = createFileRoute('/_app/activity/')({
  /**
   * Multi-value filters stay COMMA-SEPARATED STRINGS the whole way — URL, hook, API.
   * The backend collapses repeated query keys via its param-pollution guard, so an
   * array encoding would quietly lose every value but one.
   */
  validateSearch: (raw: Record<string, unknown>): ActivitySearchParams => {
    const out: ActivitySearchParams = {}
    const q = str(raw.q)
    if (q) out.q = q
    const action = str(raw.action)
    if (action) out.action = action
    const severity = str(raw.severity)
    if (severity) out.severity = severity
    const entityType = str(raw.entity_type)
    if (entityType) out.entity_type = entityType
    // Ids arrive as NUMBERS on a hard page load, so coerce rather than type-check.
    if (raw.entity_id != null && String(raw.entity_id).trim()) {
      out.entity_id = String(raw.entity_id).trim()
    }
    const actorId = str(raw.actor_id)
    if (actorId) out.actor_id = actorId
    if (raw.session_id != null && String(raw.session_id).trim()) {
      out.session_id = String(raw.session_id).trim()
    }
    if (raw.staff_only === true || raw.staff_only === 'true')
      out.staff_only = true
    // A numeric search param arrives as a NUMBER on a hard page load, so coerce rather
    // than type-checking for a string.
    if (raw.branch_id != null && String(raw.branch_id).trim()) {
      out.branch_id = String(raw.branch_id).trim()
    }
    const dateFrom = str(raw.date_from)
    if (dateFrom) out.date_from = dateFrom
    const dateTo = str(raw.date_to)
    if (dateTo) out.date_to = dateTo
    if (raw.mine === true || raw.mine === 'true') out.mine = true
    if (raw.selected != null && String(raw.selected).trim()) {
      out.selected = String(raw.selected).trim()
    }
    return out
  },
  component: ActivityPage,
})
