import { describe, expect, it } from 'vitest'
// Side-effect import: runs core i18n.init() then every module bundle
// registration, in the exact order the app uses. Keep this pointed at
// register-all so the snapshot always reflects real runtime output.
import '@/core/i18n/register-all'
import i18n from '@/core/i18n/index'

const LOCALES = ['en', 'lo'] as const

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

/**
 * Fallback-resolved merge: `override` (the locale) wins over `base` (English),
 * and any key the locale lacks keeps its English value. This mirrors i18next's
 * `fallbackLng: 'en'` exactly, so the snapshot captures what a user actually
 * SEES for every key — independent of whether the key is physically stored in
 * core/index.ts or a module bundle, and independent of English backfill. A real
 * change (moved wrong section, dropped key, wrong-locale paste) still changes a
 * rendered value and fails the snapshot.
 */
function effective(base: unknown, override: unknown): unknown {
  if (!isObj(base) || !isObj(override))
    return override === undefined ? base : override
  const out: Record<string, unknown> = { ...base }
  for (const k of Object.keys(override))
    out[k] = effective(base[k], override[k])
  return out
}

/** Recursively sort keys so snapshot ordering is stable regardless of where a
 *  key physically lives. */
function sortDeep(value: unknown): unknown {
  if (!isObj(value)) return Array.isArray(value) ? value.map(sortDeep) : value
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(value).sort()) out[key] = sortDeep(value[key])
  return out
}

describe('i18n effective (fallback-resolved) golden master', () => {
  const en = i18n.getResourceBundle('en', 'translation')

  it.each(LOCALES)(
    'locale %s effective translation tree is unchanged',
    (lng) => {
      const bundle = i18n.getResourceBundle(lng, 'translation')
      expect(bundle, `locale ${lng} has no merged bundle`).toBeTruthy()
      const resolved = lng === 'en' ? en : effective(en, bundle)
      expect(sortDeep(resolved)).toMatchSnapshot()
    }
  )
})
