import { describe, expect, it } from 'vitest'

// Side-effect import: core init + every module registration, in the app's real order.
import '@/core/i18n/register-all'
import i18n from '@/core/i18n/index'

/**
 * Fails on a `t('literal.key')` whose key exists in no bundle.
 *
 * i18next returns the key itself when a lookup misses, so these do not degrade to English —
 * they render the raw dotted path on screen, in every language. Neither existing guard sees
 * them: the parity test compares bundles to each other and the golden master snapshots the
 * bundle tree; only the CALL SITES reveal a key that was never defined. This caught
 * `import.result.created`, which had drifted from `import.summary.created`, printing
 * verbatim on screen.
 */

// `?raw` so this reads source text; importing the modules would execute the whole app.
const sources = import.meta.glob(
  '../../../{modules,shared,core,app}/**/*.{ts,tsx}',
  {
    eager: true,
    query: '?raw',
    import: 'default',
  }
) as Record<string, string>

/** `t('a.b.c'` — literal keys only; template and variable keys are resolved at runtime. */
const T_CALL = /\bt\(\s*'([a-zA-Z][\w.-]*)'/g

/** i18next resolves `key` to `key_one`/`key_other` under a `count` option. */
const PLURAL_SUFFIXES = ['_one', '_other', '_zero', '_two', '_few', '_many']

function definedKeys(): Set<string> {
  const out = new Set<string>()
  const walk = (obj: unknown, prefix: string) => {
    if (obj === null || typeof obj !== 'object') {
      out.add(prefix)
      return
    }
    // An array leaf (dayNames, dayShort) is addressed by its own key, not per index.
    if (Array.isArray(obj)) {
      out.add(prefix)
      return
    }
    for (const k of Object.keys(obj as Record<string, unknown>))
      walk((obj as Record<string, unknown>)[k], prefix ? `${prefix}.${k}` : k)
  }
  walk(i18n.getResourceBundle('en', 'translation'), '')
  return out
}

describe('t() call sites resolve to a defined key', () => {
  it('every literal t() key exists in the merged en bundle', () => {
    const keys = definedKeys()
    const missing = new Map<string, string>()

    for (const [path, source] of Object.entries(sources)) {
      if (/\.test\.tsx?$/.test(path) || path.includes('__tests__')) continue
      for (const [, key] of source.matchAll(T_CALL)) {
        if (!key.includes('.')) continue // not a translation key
        if (keys.has(key)) continue
        if (PLURAL_SUFFIXES.some((s) => keys.has(key + s))) continue
        if (!missing.has(key))
          missing.set(key, path.replace(/^(\.\.\/)+/, 'src/'))
      }
    }

    expect([...missing].map(([key, at]) => `${key}  (${at})`).sort()).toEqual(
      []
    )
  })
})
