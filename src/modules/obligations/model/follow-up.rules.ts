import type { ObligationStatus } from './types'

/** Money is owed and the notice is out — mirrors backend `TRACKED`. */
const CHASED: readonly ObligationStatus[] = [
  'NOTIFIED',
  'COLLECTING',
  'ESCALATED',
]

/** "ບັນທຶກການຕິດຕາມ" is open while the obligation is being chased. */
export function canFollowUp(status: ObligationStatus): boolean {
  return CHASED.includes(status)
}

/** "ຂໍທວງຂັ້ນສູງ" — only from COLLECTING, and not while another request waits. */
export function canEscalate(
  status: ObligationStatus,
  requestOpen: boolean
): boolean {
  return status === 'COLLECTING' && !requestOpen
}

/** What stops the follow-up form from saving (the backend checks the same). */
export function followUpProblem(
  v: { result: string; next: string },
  today: string
): 'resultRequired' | 'pastDate' | null {
  if (!v.result.trim()) return 'resultRequired'
  if (v.next && v.next < today) return 'pastDate'
  return null
}
