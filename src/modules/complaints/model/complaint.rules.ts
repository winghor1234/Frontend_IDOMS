import {
  Archive,
  Check,
  CheckCircle2,
  Eye,
  Inbox,
  type LucideIcon,
  Search,
  User,
  XCircle,
} from 'lucide-react'
import type { Tone } from '@/modules/common/components/status-chip'
import type {
  ComplaintOutcome,
  ComplaintPriority,
  ComplaintStatus,
} from './types'

export const STATUS_CHIP: Record<
  ComplaintStatus,
  { tone: Tone; icon: LucideIcon }
> = {
  NEW: { tone: 'info', icon: Inbox },
  RECEIVED: { tone: 'accent', icon: Check },
  REVIEWING: { tone: 'info', icon: Eye },
  ASSIGNED: { tone: 'violet', icon: User },
  INVESTIGATING: { tone: 'violet', icon: Search },
  RESOLVED: { tone: 'ok', icon: CheckCircle2 },
  REJECTED: { tone: 'bad', icon: XCircle },
  CLOSED: { tone: 'muted', icon: Archive },
}

export const PRIORITY_TONE: Record<ComplaintPriority, Tone> = {
  CRITICAL: 'bad',
  HIGH: 'warn',
  MEDIUM: 'info',
  LOW: 'muted',
}

export const OUTCOME_COLOR: Record<ComplaintOutcome, string> = {
  SUBSTANTIATED: 'bg-(--tone-ok)',
  PARTIAL: 'bg-(--tone-warn)',
  UNSUBSTANTIATED: 'bg-(--tone-muted)',
  REJECTED: 'bg-(--tone-bad)',
}

/** Days to resolve by priority (mirrors the server). */
export const SLA_DAYS: Record<ComplaintPriority, number> = {
  CRITICAL: 10,
  HIGH: 15,
  MEDIUM: 30,
  LOW: 45,
}

const DAY_MS = 86_400_000
export const addDays = (iso: string, days: number) =>
  new Date(Date.parse(iso) + days * DAY_MS).toISOString().slice(0, 10)

/** The 7-step bar: a rejected complaint stops at "ພິຈາລະນາ"; a closed one is all done. */
const FLOW: ComplaintStatus[] = [
  'NEW',
  'RECEIVED',
  'REVIEWING',
  'ASSIGNED',
  'INVESTIGATING',
  'RESOLVED',
  'CLOSED',
]
export function stepIndex(s: ComplaintStatus): number {
  if (s === 'CLOSED') return FLOW.length
  if (s === 'REJECTED') return 2
  return FLOW.indexOf(s)
}

export interface Abilities {
  manage: boolean
  assign: boolean
  work: boolean
}

/** The next-step card's buttons for this status and role (design `aReceive` … `aReject`). */
export function actionsFor(s: ComplaintStatus, can: Abilities) {
  return {
    receive: s === 'NEW' && can.manage,
    review: s === 'RECEIVED' && can.manage,
    assign: s === 'REVIEWING' && can.assign,
    start: s === 'ASSIGNED' && can.work,
    investigate: s === 'INVESTIGATING' && can.work,
    close: (s === 'RESOLVED' || s === 'REJECTED') && can.manage,
    reject:
      ['NEW', 'RECEIVED', 'REVIEWING', 'ASSIGNED'].includes(s) && can.assign,
    reassign: ['ASSIGNED', 'INVESTIGATING'].includes(s) && can.assign,
    edit: s !== 'CLOSED' && can.manage,
    attach: s !== 'CLOSED' && (can.work || can.manage),
  }
}

/** "ເຫຼືອ 4 ມື້" / "ເກີນ 3 ມື້" / "ສິ້ນສຸດແລ້ວ" with its tone. */
export function dueNote(c: {
  open: boolean
  late: boolean
  days_left: number | null
}): { key: 'ended' | 'late' | 'left'; n: number; tone: Tone } {
  if (!c.open || c.days_left === null)
    return { key: 'ended', n: 0, tone: 'muted' }
  if (c.late) return { key: 'late', n: -c.days_left, tone: 'bad' }
  return {
    key: 'left',
    n: c.days_left,
    tone: c.days_left <= 5 ? 'warn' : 'muted',
  }
}

export interface ComplaintFormValues {
  is_anonymous: boolean
  complainant_name: string
  complainant_phone: string
  complainant_email: string
  title: string
  category: string
  priority: string
  incident_date: string
  description: string
  project_id: string
  unknown_business: boolean
}

/** What the form still lacks (keys of `form.missing.*`), in the design's order. */
export function formProblems(f: ComplaintFormValues, today: string): string[] {
  const out: string[] = []
  if (!f.is_anonymous && !f.complainant_name.trim()) out.push('name')
  if (
    !f.is_anonymous &&
    !f.complainant_phone.trim() &&
    !f.complainant_email.trim()
  )
    out.push('contact')
  if (!f.title.trim()) out.push('title')
  if (!f.category) out.push('category')
  if (!f.priority) out.push('priority')
  if (!f.description.trim()) out.push('description')
  if (!f.project_id && !f.unknown_business) out.push('business')
  if (f.incident_date && f.incident_date > today) out.push('incident')
  return out
}

/** The avatar letter: the first letter after a Lao title (ທ້າວ / ນາງ / ນາຍບ້ານ). */
export const initialOf = (name: string | null) =>
  (name ?? '?').replace(/^(ທ້າວ|ນາງ|ນາຍບ້ານ)\s+/, '').slice(0, 1) || '?'

/** Bar width in % of the largest value. */
export const barPct = (n: number, max: number) =>
  max > 0 ? Math.round((n / max) * 100) : 0
