#!/usr/bin/env bun
/**
 * Regenerates `src/core/i18n/__tests__/untranslated-baseline.json` — the ratchet of locale
 * values that still hold English. Run after translating some of them; the file may only shrink.
 *
 *   bun run check:i18n:baseline
 *
 * Uses the same detector the test imports, so the two can never disagree.
 */
import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

import {
  flattenLeaves,
  isUntranslated,
} from '../src/core/i18n/__tests__/untranslated-detector'

const SRC = join(import.meta.dir, '..', 'src')
const OUT = join(SRC, 'core/i18n/__tests__/untranslated-baseline.json')

const dirs: string[] = []
;(function walk(d: string) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name)
    if (e.isDirectory()) {
      if (!['node_modules', '__snapshots__', '__tests__'].includes(e.name))
        walk(p)
    } else if (e.name === 'en.ts' && p.includes('/i18n/')) dirs.push(d)
  }
})(SRC)

const entries: string[] = []
for (const dir of dirs.sort()) {
  const rel = relative(SRC, dir)
  const en = flattenLeaves((await import(join(dir, 'en.ts'))).en)
  const lo = (await import(join(dir, 'lo.ts'))).lo
  for (const [key, value] of flattenLeaves(lo))
    if (isUntranslated('lo', key, value, en.get(key)))
      entries.push(`${rel}|lo|${key}`)
}
entries.sort()
await Bun.write(OUT, `${JSON.stringify(entries, null, 2)}\n`)
console.log(
  `untranslated baseline: ${entries.length} entries -> ${relative(process.cwd(), OUT)}`
)
