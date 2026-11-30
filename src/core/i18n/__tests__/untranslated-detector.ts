/**
 * Detects a locale value that carries the key but still holds English.
 *
 * The parity test proves every locale exposes the same KEY set; it cannot tell a real
 * translation from `en.ts` copied into `lo.ts` to satisfy that check — which is exactly how
 * the import wizards shipped (categories/inventories/units were 100% English in other locales).
 * The golden master cannot catch it either: it snapshots the FALLBACK-RESOLVED tree, so an
 * English value and a missing key look identical there.
 *
 * `lo` has a script disjoint from Latin, so "has Latin words and not one character of its own
 * script" is a precise test. A Latin-script locale would have no such signal, and the only safe
 * one is a value byte-identical to English — that would make it a floor, not a ceiling.
 */

export const LOCALES = ['en', 'lo'] as const
export type Locale = (typeof LOCALES)[number]

const OWN_SCRIPT: Partial<Record<Locale, RegExp>> = {
  lo: /[຀-໿]/,
}

/** `titleLoPh`, `displayNameEn` — these carry one language's script in every file. */
const LANG_VARIANT_KEY = /(En|Lo|Th|Zh|Vi|Ja|Ko)(Ph)?$/

/**
 * Words that are the same in every locale. Kept deliberately small: anything added here stops
 * being checked in every locale, so it must be a genuine proper noun, unit, or acronym.
 */
const SHARED_TOKENS = new Set([
  'sku',
  'vat',
  'api',
  'key',
  'whatsapp',
  'nafri',
  'one',
  'delete',
  'shot',
  'qr',
  'kip',
  'lak',
  'usd',
  'thb',
  'cny',
  'vnd',
  'id',
  'url',
  'pdf',
  'csv',
  'xlsx',
  'excel',
  // Microsoft Word and its extension. A product name and a file suffix — the same class as
  // `pdf`/`csv`/`xlsx` above, and neither is translated in any locale.
  'word',
  'docx',
  'sms',
  'email',
  'pin',
  // The Lao MOF electronic tax-invoice system's own name. Written "e-Tax" (or "eTax") in the
  // authority's material in every language, so a label that is ONLY the brand is not prose.
  'e-tax',
  'etax',
])

/** True when the value is prose that should have been translated but was not. */
export function isUntranslated(
  locale: Locale,
  key: string,
  value: unknown,
  enValue: unknown
): boolean {
  if (locale === 'en' || typeof value !== 'string' || !value.trim())
    return false
  if (LANG_VARIANT_KEY.test(key.split('.').pop() ?? '')) return false

  const script = OWN_SCRIPT[locale]
  const suspect = script
    ? /[A-Za-z]{3,}/.test(value) && !script.test(value)
    : value === enValue && (value.match(/[A-Za-z]{2,}/g) ?? []).length >= 2
  if (!suspect) return false

  // Interpolation-only (`{{min}} – {{max}}`), sample emails/URLs, and pure token strings
  // ("NAFRI", "QR") are identical across locales on purpose.
  const bare = value.replace(/\{\{[^}]*\}\}/g, ' ')
  if (!/[A-Za-z]{2,}/.test(bare)) return false
  if (/@[a-z0-9.-]+\.[a-z]{2,}/i.test(value)) return false
  if (/^https?:\/\//i.test(value)) return false
  if (/^x{3,}[-x]*$/i.test(value)) return false

  // A hyphenated compound is ONE word here, so "e-Tax" can be matched as the brand token
  // rather than being read as the English word "Tax" with a stray letter in front.
  const words = bare.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []
  return !(
    words.length > 0 && words.every((w) => SHARED_TOKENS.has(w.toLowerCase()))
  )
}

/** Flatten a bundle to `dotted.key -> leaf`, skipping array indices' parents. */
export function flattenLeaves(
  obj: unknown,
  prefix = '',
  out = new Map<string, unknown>()
): Map<string, unknown> {
  if (obj === null || typeof obj !== 'object') {
    out.set(prefix, obj)
    return out
  }
  for (const k of Object.keys(obj as Record<string, unknown>)) {
    flattenLeaves(
      (obj as Record<string, unknown>)[k],
      prefix ? `${prefix}.${k}` : k,
      out
    )
  }
  return out
}
