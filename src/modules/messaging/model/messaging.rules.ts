import type { Tone } from '@/modules/common/components/status-chip'
import type {
  Audience,
  Channel,
  MessageStatus,
  MessageTab,
  SendAt,
} from './types'

/* ການແຈ້ງເຕືອນ — pure UI rules (the backend `messaging.rules.ts` is the source of truth). */

export const VARIABLES = [
  '{ຊື່ທຸລະກິດ}',
  '{ຜູ້ຕິດຕໍ່}',
  '{ເລກພັນທະ}',
  '{ຍອດເງິນ}',
  '{ວັນຄົບກຳນົດ}',
  '{ເຫຼືອ}',
] as const

/** The design's sample recipient ("ຕົວຢ່າງໃຊ້ຂໍ້ມູນຂອງ ບໍລິສັດ ແສງດາວ ຈຳກັດ"). */
const SAMPLE: Record<(typeof VARIABLES)[number], string> = {
  '{ຊື່ທຸລະກິດ}': 'ບໍລິສັດ ແສງດາວ ຈຳກັດ',
  '{ຜູ້ຕິດຕໍ່}': 'ທ້າວ ບຸນມີ',
  '{ເລກພັນທະ}': 'OB-2612-014',
  '{ຍອດເງິນ}': '48,500,000 ₭',
  '{ວັນຄົບກຳນົດ}': '20/12/2026',
  '{ເຫຼືອ}': '12 ມື້',
}

/** The preview text: the variables filled with the sample business. */
export const fillSample = (text: string): string =>
  VARIABLES.reduce((t, v) => t.split(v).join(SAMPLE[v]), text)

/** Lao SMS are UCS-2: 70 characters fit one SMS; longer ones split into 67-character parts. */
export function smsParts(text: string): number {
  const n = [...text].length
  if (n === 0) return 0
  return n <= 70 ? 1 : Math.ceil(n / 67)
}

/** Insert a variable at the end, with a space before it ("ແຊກຕົວແປ"). */
export const appendVariable = (body: string, v: string): string =>
  body + (body && !body.endsWith(' ') ? ' ' : '') + v

export const STATUS_TONE: Record<MessageStatus, Tone> = {
  SENT: 'ok',
  QUEUED: 'info',
  SENDING: 'info',
  FAILED: 'bad',
  SCHEDULED: 'violet',
  CANCELLED: 'muted',
}

export const tabOf = (s: MessageStatus): Exclude<MessageTab, 'all'> =>
  s === 'SENT'
    ? 'sent'
    : s === 'FAILED'
      ? 'failed'
      : s === 'SCHEDULED'
        ? 'scheduled'
        : s === 'CANCELLED'
          ? 'cancelled'
          : 'pending'

/** Error codes the failed queue explains (i18n `error.<code>` + `hint.<code>`). */
export const KNOWN_ERRORS = [
  'NO_ADDRESS',
  'BAD_ADDRESS',
  'NO_PROVIDER',
  'CHANNEL_OFF',
  'SEND_ERROR',
] as const
export const errorKey = (code: string | null) =>
  (KNOWN_ERRORS as readonly string[]).includes(code ?? '')
    ? (code as (typeof KNOWN_ERRORS)[number])
    : 'SEND_ERROR'

/** Needs "ແກ້ຜູ້ຮັບ" before a retry can help. */
export const needsNewAddress = (code: string | null) =>
  code === 'NO_ADDRESS' || code === 'BAD_ADDRESS'

const PHONE_RE = /^\+?[0-9][0-9 ]{6,18}$/
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** "ເບີໂທ ຫຼືອີເມວໃໝ່" must fit the message's channel. */
export const addressFits = (channel: Channel, address: string): boolean =>
  (channel === 'SMS' ? PHONE_RE : EMAIL_RE).test(address.trim())

// ─── Lao time (UTC+7) ────────────────────────────────────────────────────────

const LAO_MS = 7 * 3_600_000
const shifted = (iso: string) =>
  new Date(new Date(iso).getTime() + LAO_MS).toISOString()

/** `dd/mm/yyyy` and `HH:mm` of an instant in Lao time. */
export const laoDate = (iso: string) =>
  shifted(iso).slice(0, 10).split('-').reverse().join('/')
export const laoTime = (iso: string) => shifted(iso).slice(11, 16)
/** `YYYY-MM-DD` of an instant in Lao time (date inputs). */
export const laoIsoDate = (iso: string) => shifted(iso).slice(0, 10)

/** "ວັນທີ" short label of a bar: `dd/mm`. */
export const dayLabel = (isoDate: string) =>
  isoDate.slice(5).split('-').reverse().join('/')

// ─── Rules ───────────────────────────────────────────────────────────────────

/** Timeline marks of the payment rules, from the earliest before to the latest after. */
export const sortedOffsets = (offsets: readonly number[]): number[] =>
  [...offsets].sort((a, b) => b - a)

// ─── Compose form ────────────────────────────────────────────────────────────

export interface ComposeState {
  category: string
  audience: Audience
  companyIds: string[]
  channels: Channel[]
  templateId: string
  subject: string
  body: string
  when: 'now' | 'later'
  date: string
  time: string
}

export type ComposeProblem =
  | 'recipients'
  | 'channels'
  | 'subject'
  | 'body'
  | 'date'

/** What still blocks "ສົ່ງ" ("ຍັງຕື່ມບໍ່ຄົບ: …"). `today` = Lao `YYYY-MM-DD`. */
export function composeProblems(
  f: ComposeState,
  recipients: number,
  today: string
): ComposeProblem[] {
  const out: ComposeProblem[] = []
  if (!recipients) out.push('recipients')
  if (!f.channels.length) out.push('channels')
  if (f.channels.includes('EMAIL') && !f.subject.trim()) out.push('subject')
  if (!f.body.trim()) out.push('body')
  if (f.when === 'later' && (!f.date || f.date < today)) out.push('date')
  return out
}

export const sendAtOf = (
  f: Pick<ComposeState, 'when' | 'date' | 'time'>
): SendAt =>
  f.when === 'now' ? null : { date: f.date, time: f.time || '08:00' }

/** Adds or removes one channel, keeping SMS before Email. */
export function toggleChannel(list: readonly Channel[], c: Channel): Channel[] {
  const next = list.includes(c) ? list.filter((x) => x !== c) : [...list, c]
  return (['SMS', 'EMAIL'] as const).filter((x) => next.includes(x))
}
