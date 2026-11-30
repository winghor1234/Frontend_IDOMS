#!/usr/bin/env node
// Gate: no URL literals outside `src/core/api`.
//
// Every path this app requests belongs in `core/api/endpoints`, so that the backend
// contract is stated once and a rename is one edit instead of a search. The pattern this
// replaces — a `const base = '/users/'` per client — was reimplemented dozens of times with
// inconsistent trailing slashes, and two of the copies had silently drifted. Without a
// gate the next client added will reintroduce it, because the surrounding code is what
// teaches the convention.
//
//   node scripts/check-api-paths.mjs            # warn — list breaches, exit 0
//   node scripts/check-api-paths.mjs --strict   # gate — exit 1 if any breach
//
// Opt-in ratchet, like check-file-size.mjs: expect breaches in not-yet-migrated clients
// while the refactor is in flight, and flip `check` to --strict once a phase is clean.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const SCAN_DIR = join(ROOT, 'src')

/** `core/api` is where paths are *supposed* to live, so it is exempt by definition. */
const EXEMPT_DIRS = [join(ROOT, 'src/core/api')]

const METHODS = 'get|post|put|patch|delete|postForm|patchForm|putForm|head'
const strict = process.argv.includes('--strict')

/**
 * Any quoted first argument reaching a transport. Matching on the transport call (rather
 * than on every `'/…'` string in the file) keeps route definitions, i18n keys and storage
 * keys — also slash-prefixed strings — out of the results.
 */
const CALL = new RegExp(
  `(?:apiClient|fetcher)\\.(?:${METHODS})\\s*(?:<[\\s\\S]*?>)?\\s*\\(\\s*(['"\`])([^'"\`]*)\\1`,
  'g'
)

/**
 * Does this argument hard-code part of the URL?
 *
 * The target form composes a path from an `endpoints` reference plus `toQuery(...)`, which
 * is still a template literal — so the test cannot be "is it a literal". What matters is
 * whether any PATH text was typed at the call site, so drop every interpolation and look
 * for a remaining `/`:
 *
 *   `${endpoints.users.list}${toQuery(p)}`        → ''            OK
 *   `${endpoints.users.list}?${sp.toString()}`    → '?'           OK — query, not path
 *   `${endpoints.users.list}/bump`                → '/bump'       breach
 *   '/users/batch/delete'                         → '/users/…'    breach
 */
function hardcodesPath(arg) {
  return arg.replace(/\$\{[^}]*\}/g, '').includes('/')
}

/** A module-local base constant — the specific anti-pattern this refactor removes. */
const BASE_CONST =
  /(?:^|\n)\s*const\s+[A-Za-z_$][\w$]*\s*=\s*(['"`])(\/(?:api)[^'"`]*)\1/g

function collectSourceFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules') continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      out.push(...collectSourceFiles(full))
      continue
    }
    if (/\.tsx?$/.test(full) && !/\.test\.tsx?$/.test(full)) out.push(full)
  }
  return out
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length
}

const breaches = []

for (const file of collectSourceFiles(SCAN_DIR)) {
  if (EXEMPT_DIRS.some((dir) => file.startsWith(dir))) continue

  const text = readFileSync(file, 'utf8')
  const rel = relative(ROOT, file)

  /**
   * The base-const rule only applies where a transport is in scope. A UI route constant —
   * `const LIST_ROUTE = '/platform/users'` is a TanStack Router path, not an endpoint — must
   * not be flagged, or it would be forced into `endpoints`, where it does not belong.
   */
  const hasTransport = /\b(?:apiClient|fetcher)\./.test(text)

  for (const [pattern, what] of [
    [CALL, 'path literal passed to apiClient'],
    ...(hasTransport ? [[BASE_CONST, 'module-local base constant']] : []),
  ]) {
    pattern.lastIndex = 0
    let m
    while ((m = pattern.exec(text))) {
      if (!hardcodesPath(m[2])) continue
      breaches.push({ rel, line: lineOf(text, m.index), what, snippet: m[2] })
    }
  }
}

if (breaches.length === 0) {
  console.log('✓ api paths: every URL comes from core/api/endpoints')
  process.exit(0)
}

breaches.sort((a, b) => a.rel.localeCompare(b.rel) || a.line - b.line)

const label = strict ? 'ERROR' : 'WARN'
console.log(
  `${label} — ${breaches.length} URL(s) declared outside core/api/endpoints:\n`
)
for (const b of breaches) {
  console.log(`  ${b.rel}:${b.line}  ${b.snippet}  (${b.what})`)
}
console.log('\nMove these into src/core/api/endpoints and import them instead.')
process.exit(strict ? 1 : 0)
