import { describe, expect, it } from 'vitest'

import i18n from '@/core/i18n/index'

import untranslatedBaseline from './untranslated-baseline.json'
import { flattenLeaves, isUntranslated } from './untranslated-detector'

/**
 * Structural guards over every per-module AND shared i18n bundle
 * (`src/{modules,shared}/**​/i18n/{en,lo}.ts`). These complement the golden
 * master: the golden master proves runtime output is unchanged, while these
 * prove each bundle is well-formed as sections migrate into it.
 *
 * 1. Key parity — `lo` exposes exactly the same key set as `en`. `typeof en`
 *    already enforces this at compile time; this is the runtime backstop and
 *    also catches a locale file that is missing entirely.
 * 2. lo script bleed — Lao (U+0E80–0EFF) and Thai (U+0E00–0E7F) occupy
 *    disjoint Unicode blocks, so a `lo` string containing Thai codepoints is
 *    the fingerprint of the historical wrong-locale copy bug.
 *
 * `shared/i18n/*` bundles (entity, search, trash, …) were previously covered only by the
 * compile-time `typeof en` check — this glob used to scan `modules/**` alone, so a `shared`
 * bundle's runtime parity and script-bleed guard never actually ran.
 */

// Grab every module AND shared locale bundle at build time. Path is relative to this file
// (src/core/i18n/__tests__ -> src/{modules,shared}).
const files = {
  ...(import.meta.glob('../../../{modules,shared}/**/i18n/{en,lo}.ts', {
    eager: true,
  }) as Record<string, Record<string, unknown>>),
  // Second glob for bundles nested one level deeper (`platform/users/i18n/import`,
  // `platform/users/i18n/export`, `platform/users/i18n/sign-in`, …). The single-level pattern
  // above cannot reach them, so those bundles — including every Excel import wizard, where most
  // of the copy lives — would never be key-parity or script-bleed checked at all.
  ...(import.meta.glob('../../../{modules,shared}/**/i18n/*/{en,lo}.ts', {
    eager: true,
  }) as Record<string, Record<string, unknown>>),
}

const LOCALES = ['en', 'lo'] as const
type Locale = (typeof LOCALES)[number]

const byDir = new Map<string, Partial<Record<Locale, unknown>>>()
for (const [path, mod] of Object.entries(files)) {
  // Everything from `modules/`|`shared/` up to the locale filename, so a nested bundle keeps
  // its own identity (`modules/platform/users/i18n/import`) instead of colliding with its parent.
  const m = path.match(/\/((?:modules|shared)\/.+)\/(en|lo)\.ts$/)
  if (!m) continue
  const [, dir, lng] = m as unknown as [string, string, Locale]
  if (!dir.includes('/i18n')) continue
  const group = byDir.get(dir) ?? {}
  group[lng] = mod[lng] ?? mod.default
  byDir.set(dir, group)
}

function flatKeys(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object') return [prefix]
  const keys: string[] = []
  for (const k of Object.keys(obj as Record<string, unknown>)) {
    keys.push(
      ...flatKeys(
        (obj as Record<string, unknown>)[k],
        prefix ? `${prefix}.${k}` : k
      )
    )
  }
  return keys.sort()
}

/** Collect [leafKey, value] for every string leaf in a bundle. */
function leafStrings(
  obj: unknown,
  key = '',
  acc: Array<[string, string]> = []
): Array<[string, string]> {
  if (typeof obj === 'string') acc.push([key, obj])
  else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>))
      leafStrings(v, k, acc)
  }
  return acc
}

const THAI = /[฀-๿]/

/**
 * Fields whose key ends in an explicit language code — e.g. `receiptTitleLoPh`
 * (a Lao-input placeholder) or `displayNameEn` — intentionally carry that
 * language's script in EVERY locale file, so they are exempt from the lo
 * script-bleed guard. A wrong-locale paste into a normal key is still caught.
 */
const LANG_VARIANT_KEY = /[a-z](En|Lo|Th|Zh|Vi|Ja|Ko)(Ph)?$/

function scriptBleed(bundle: unknown, script: RegExp): string[] {
  return leafStrings(bundle)
    .filter(([k, v]) => script.test(v) && !LANG_VARIANT_KEY.test(k))
    .map(([, v]) => v)
}

describe('module i18n bundles', () => {
  it('discovers at least one bundle', () => {
    expect(byDir.size).toBeGreaterThan(0)
  })

  for (const [dir, locales] of byDir) {
    const enKeys = flatKeys(locales.en)

    it(`${dir}: lo key set matches en`, () => {
      expect(flatKeys(locales.lo)).toEqual(enKeys)
    })

    it(`${dir}: lo has no Thai-script bleed`, () => {
      expect(scriptBleed(locales.lo, THAI)).toEqual([])
    })
  }
})

/**
 * `core/i18n/index.ts` holds its two locales inline rather than as `i18n/{lng}.ts` files, so
 * the glob above never saw it and nothing enforced its parity — which is how `permission.deniedHint`
 * came to exist in `en` alone while `permission-gate.tsx` rendered it on every denied action.
 */
describe('core i18n bundle', () => {
  const core = Object.fromEntries(
    LOCALES.map((l) => [l, flatKeys(i18n.getResourceBundle(l, 'translation'))])
  ) as Record<Locale, string[]>

  it('core: lo key set matches en', () => {
    expect(core.lo).toEqual(core.en)
  })
})

/**
 * Ratchet over values that carry the key but still hold English. `untranslated-baseline.json`
 * records what was already English when this guard was added; the list may only shrink.
 *
 * Adding a NEW English value to a non-English bundle fails here. After translating some of the
 * baseline, regenerate it: `bun run check:i18n:baseline`.
 */
describe('module i18n bundles have no untranslated values', () => {
  const current: string[] = []
  for (const [dir, locales] of byDir) {
    const en = flattenLeaves(locales.en)
    for (const [key, value] of flattenLeaves(locales.lo))
      if (isUntranslated('lo', key, value, en.get(key)))
        current.push(`${dir}|lo|${key}`)
  }
  const baseline = new Set(untranslatedBaseline as string[])
  const currentSet = new Set(current)

  it('no newly untranslated values', () => {
    expect(current.filter((e) => !baseline.has(e)).sort()).toEqual([])
  })

  it('baseline has no stale entries (translated — regenerate it)', () => {
    expect(
      (untranslatedBaseline as string[])
        .filter((e) => !currentSet.has(e))
        .sort()
    ).toEqual([])
  })
})
