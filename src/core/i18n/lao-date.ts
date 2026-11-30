/**
 * Lao calendar names, hand-provided because neither of our two formatting paths
 * can be trusted to produce them:
 *
 * - date-fns ships no `lo` locale at all (only `en-US`, `th`, `vi`, `zh-CN` are
 *   installed here).
 * - `Intl` depends on the engine's ICU data, and Lao is routinely trimmed out.
 *   In an embedded Chromium `new Intl.DateTimeFormat('lo').resolvedOptions().locale`
 *   comes back as `en-US`, so a Lao page silently renders "July 28, 2026".
 *
 * Every other language the app supports (th/vi/zh) resolves correctly through
 * `Intl`, so only Lao needs a table. Use {@link laoDateNames} via the helpers in
 * `FormDatePicker`; index 0 is Sunday, matching `Date.getDay()`.
 */

const MONTHS_LONG = [
  'ມັງກອນ',
  'ກຸມພາ',
  'ມີນາ',
  'ເມສາ',
  'ພຶດສະພາ',
  'ມິຖຸນາ',
  'ກໍລະກົດ',
  'ສິງຫາ',
  'ກັນຍາ',
  'ຕຸລາ',
  'ພະຈິກ',
  'ທັນວາ',
] as const

const MONTHS_SHORT = [
  'ມ.ກ.',
  'ກ.ພ.',
  'ມີ.ນ.',
  'ມ.ສ.',
  'ພ.ພ.',
  'ມິ.ຖ.',
  'ກ.ລ.',
  'ສ.ຫ.',
  'ກ.ຍ.',
  'ຕ.ລ.',
  'ພ.ຈ.',
  'ທ.ວ.',
] as const

/** Narrow enough to fit a calendar column at `--cell-size`. 0 = Sunday. */
const WEEKDAYS_NARROW = ['ອາ', 'ຈ', 'ອ', 'ພ', 'ພຫ', 'ສຸ', 'ສ'] as const

/** True when the app is running in Lao and should bypass `Intl` for dates. */
export function isLao(language: string): boolean {
  return language.toLowerCase().startsWith('lo')
}

export const laoDateNames = {
  /** e.g. `28 ກໍລະກົດ 2026` — Lao reads day, month, year. */
  longDate: (d: Date) =>
    `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`,
  /** e.g. `ກໍລະກົດ 2026` — the calendar's month caption. */
  monthYear: (d: Date) => `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`,
  monthShort: (d: Date) => MONTHS_SHORT[d.getMonth()],
  weekdayNarrow: (d: Date) => WEEKDAYS_NARROW[d.getDay()],
}
