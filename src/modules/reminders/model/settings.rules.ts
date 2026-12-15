import type { ReminderRule, RuleChannel } from './types'

/** Points that are on but would send nothing (the backend refuses them too). */
export const silentRules = (rules: readonly ReminderRule[]) =>
  rules.filter((r) => r.is_active && r.channels.length === 0)

export const sameRules = (
  a: readonly ReminderRule[],
  b: readonly ReminderRule[]
) => JSON.stringify(a) === JSON.stringify(b)

/** Adds or removes one channel, keeping the SMS → EMAIL order. */
export function toggleChannel(
  channels: readonly RuleChannel[],
  channel: RuleChannel
): RuleChannel[] {
  const next = channels.includes(channel)
    ? channels.filter((c) => c !== channel)
    : [...channels, channel]
  return (['SMS', 'EMAIL'] as const).filter((c) => next.includes(c))
}

/** "ກ່ອນ 30 ມື້" / "ຫຼັງ 7 ມື້" as an i18n key + count. */
export const pointLabel = (offset: number) =>
  offset > 0
    ? { key: 'before', count: offset }
    : { key: 'after', count: -offset }
