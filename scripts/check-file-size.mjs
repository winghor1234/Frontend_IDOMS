#!/usr/bin/env node
// Clean-code "harts" guard for the modules tree: no source file over the file
// limit, no component (.tsx) over the component limit. Run in warn mode by
// default (always exit 0, just report); pass --strict to fail CI on any breach.
//
//   node scripts/check-file-size.mjs            # warn — list breaches, exit 0
//   node scripts/check-file-size.mjs --strict   # gate — exit 1 if any breach
//
// Scope is src/modules (formerly limited to a single module, which has
// since been flattened to be the whole modules tree). Opt-in ratchet: not run by
// `build`/`typecheck`; expect pre-existing breaches in not-yet-refactored code.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const SCAN_DIR = join(ROOT, 'src/modules')

const FILE_LIMIT = 300 // any .ts/.tsx
const COMPONENT_LIMIT = 200 // .tsx only

const strict = process.argv.includes('--strict')

/** @returns {string[]} absolute paths of every .ts/.tsx under dir */
function collectSourceFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      out.push(...collectSourceFiles(full))
      continue
    }
    if (full.endsWith('.ts') || full.endsWith('.tsx')) out.push(full)
  }
  return out
}

function lineCount(path) {
  const text = readFileSync(path, 'utf8')
  return text.length === 0 ? 0 : text.split('\n').length
}

const breaches = []
for (const path of collectSourceFiles(SCAN_DIR)) {
  const lines = lineCount(path)
  const limit = path.endsWith('.tsx') ? COMPONENT_LIMIT : FILE_LIMIT
  if (lines > limit) {
    breaches.push({ rel: relative(ROOT, path), lines, limit })
  }
}

breaches.sort((a, b) => b.lines - a.lines)

if (breaches.length === 0) {
  console.log('✓ modules: all files within line limits')
  process.exit(0)
}

const label = strict ? 'ERROR' : 'WARN'
console.log(
  `${label}: ${breaches.length} module file(s) over the line limit ` +
    `(${COMPONENT_LIMIT} for .tsx, ${FILE_LIMIT} for .ts):`
)
for (const b of breaches) {
  console.log(`  ${String(b.lines).padStart(4)} (>${b.limit})  ${b.rel}`)
}

process.exit(strict ? 1 : 0)
