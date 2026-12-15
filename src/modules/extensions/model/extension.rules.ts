import type { Tone } from '@/modules/common/components/status-chip'
import type { ExtensionTab, ExtensionType } from './types'

export const TAB_TONE: Record<ExtensionTab, Tone> = {
  DRAFT: 'muted',
  PENDING: 'info',
  APPROVED: 'ok',
  REJECTED: 'bad',
}

const DAY = 86_400_000
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

/** "+N ມື້" between two ISO days (null when either is missing). */
export const daysBetween = (from?: string | null, to?: string | null) =>
  from && to ? Math.round((utc(to) - utc(from)) / DAY) : null

export interface Installment {
  no: number
  due: string
  amount: number
}

/**
 * ແຜນແບ່ງຊຳລະ (design `splitPlan`): equal monthly parts ending on the new due date; the last
 * part takes the rounding. Amounts are whole kip.
 */
export function installmentPlan(
  amount: number,
  parts: number,
  lastDue: string
): Installment[] {
  if (parts < 2 || !lastDue) return []
  const [y, m, d] = lastDue.split('-').map(Number)
  const each = Math.floor(amount / parts)
  return Array.from({ length: parts }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1 - (parts - 1 - i), d))
    return {
      no: i + 1,
      due: date.toISOString().slice(0, 10),
      amount: i === parts - 1 ? amount - each * (parts - 1) : each,
    }
  })
}

export type FormProblem = 'obligation' | 'newDue' | 'reason' | 'letter'

/** What the create form still lacks; a draft may be saved without the letter. */
export function formProblems(
  f: {
    obligationId: string
    newDue: string
    reason: string
    files: number
  },
  currentDue: string | undefined
): FormProblem[] {
  const out: FormProblem[] = []
  if (!f.obligationId) out.push('obligation')
  if (!f.newDue || (currentDue && f.newDue <= currentDue)) out.push('newDue')
  if (!f.reason.trim()) out.push('reason')
  if (!f.files) out.push('letter')
  return out
}

export const isDraftable = (problems: FormProblem[]) =>
  problems.every((p) => p === 'letter')

export const usesParts = (t: ExtensionType) => t === 'INSTALLMENT'
