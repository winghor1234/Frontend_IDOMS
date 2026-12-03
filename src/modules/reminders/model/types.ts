export interface ObligationReminder {
  id: string
  /** Days before the due date (0 = due day, negative = late). */
  offset_days: number
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'APP'
  /** An address, `staff` for the in-app note, or `-` when there was nobody to send to. */
  recipient: string
  status: 'QUEUED' | 'SENT' | 'FAILED' | 'SKIPPED'
  error: string | null
  sent_at: string | null
  created_at: string
}

export interface ReminderRunResult {
  checked: number
  sent: number
  skipped: number
  failed: number
}
