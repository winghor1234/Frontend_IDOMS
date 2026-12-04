/** Which dashboard a user sees — from permissions, not role names, so custom roles work too. */
export type Focus =
  | 'tracking'
  | 'review'
  | 'approve'
  | 'finance'
  | 'executive'
  | 'all'

/** One duty → that dashboard; several (owner / admin) → `all`; none → `executive` (read-only). */
export function focusOf(has: (code: string) => boolean): Focus {
  const duties: Focus[] = []
  if (has('obligations.manage') || has('projects.manage'))
    duties.push('tracking')
  if (has('obligations.review')) duties.push('review')
  if (has('obligations.approve')) duties.push('approve')
  if (has('payments.verify')) duties.push('finance')
  if (duties.length === 0) return 'executive'
  return duties.length === 1 ? (duties[0] as Focus) : 'all'
}
