import { searchId } from '@/modules/common/model/search-params'

export interface OblFormValues {
  project_id: string
  obligation_type_id: string
  /** Whole kip as typed (digits only). */
  amount: string
  due_date: string
  note: string
}

export type FormProblem = 'project' | 'type' | 'amount' | 'due' | 'evidence'

/** What still stops "ສົ່ງກວດກາ" (design `Obl` form savebar), in form order. */
export function formProblems(
  v: OblFormValues,
  evidenceCount: number,
  today: string
): FormProblem[] {
  const problems: FormProblem[] = []
  if (!v.project_id) problems.push('project')
  if (!v.obligation_type_id) problems.push('type')
  if (!(Number(v.amount) > 0)) problems.push('amount')
  if (!v.due_date || v.due_date <= today) problems.push('due')
  if (evidenceCount < 1) problems.push('evidence')
  return problems
}

/** A draft only needs its business (the rest gets defaults). */
export const canSaveDraft = (v: OblFormValues) => Boolean(v.project_id)

/** `/obligations/new?project=` — the business to start with (from its row / detail page). */
export function parseOblNewSearch(raw: Record<string, unknown>): {
  project?: string
} {
  return { project: searchId(raw.project) }
}
