#!/usr/bin/env node
// Inventory of every URL this app asks the backend for, as `METHOD /path` lines.
//
// Why this exists: moving ~300 path literals into `core/api/endpoints` is a refactor
// `tsc` cannot check. A mistyped segment still compiles — it fails at runtime as a 404
// on whichever page nobody clicked. So we fingerprint the URLs the app produces BEFORE
// the move and diff against the same fingerprint AFTER. An empty diff means the refactor
// was URL-preserving; every remaining line is either a deliberate fix or a mistake.
//
//   node scripts/api-path-inventory.mjs             # print
//   node scripts/api-path-inventory.mjs --write     # write the committed baseline
//   node scripts/api-path-inventory.mjs --diff      # compare against the baseline
//
// The inventory is always read from CALL SITES, never from the `endpoints` object alone:
// only a call site knows the HTTP method, and a path that no longer has a caller is
// exactly the kind of drift worth seeing. To stay readable across the refactor the
// resolver understands both spellings of a path — the inline literal it starts as, and
// the `endpoints.a.b(id)` reference it becomes.

import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const SCAN_DIR = join(ROOT, 'src')
const ENDPOINTS = join(ROOT, 'src/core/api/endpoints.ts')
const ENDPOINTS_DIR = join(ROOT, 'src/core/api/endpoints')
const BASELINE = join(ROOT, 'scripts/.api-paths.baseline.txt')

/**
 * Base-path constants that live in their own module, so a file referencing one has no
 * local declaration for the resolver to find. These are the very constants the refactor
 * deletes; the inventory still needs their values to reconstruct the pre-refactor URLs.
 */
const IMPORTED_CONSTS = {
  API_BASE: '',
  // A handful of call sites build an absolute URL themselves instead of going through
  // `buildApiUrl` (hard-delete confirmations, EventSource streams). Resolving the origin
  // to empty leaves the `/api/v1/...` tail, which is the comparable part.
  'env.apiBaseUrl': '',
  'env.VITE_API_BASE_URL': '',
}

/**
 * Rewrite every `${…}` in a resolved path, telling path params apart from appended query
 * strings by what PRECEDES them.
 *
 * A path parameter always follows a `/` — `/users/${id}`, or `${base}${id}` once `base` has
 * been resolved to `/users/`. An appended query string never does: it butts
 * straight against the last path character, as in `${base}lookup${qs}`,
 * `${endpoints.auditLogs.list}${buildQuery(f)}` or `${endpoints.roles.list}${toQuery(p)}`.
 *
 * Deciding this by POSITION rather than by a list of helper names matters, because the
 * names are per-file inventions — `qs`, `qs(params)`, `sp.toString()`, `buildQuery(f)`,
 * `toQuery(p)` — and any name the list missed would leave a `:p` glued to the path, so the
 * identical request fingerprints as `/x` before the refactor and `/x:p` after, making a
 * clean move look like a change.
 *
 * Brace depth is tracked because `toQuery({ page: 1 })` contains a `}` of its own; a
 * `\$\{[^}]*\}` pattern stops at that inner brace and corrupts the rest of the path.
 */
function rewriteInterpolations(text) {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '$' || text[i + 1] !== '{') {
      out += text[i]
      continue
    }
    let depth = 1
    let j = i + 2
    for (; j < text.length && depth > 0; j++) {
      if (text[j] === '{') depth++
      else if (text[j] === '}') depth--
    }
    // Unterminated (the capture was cut mid-expression) — drop the remainder.
    if (depth > 0) return out

    const expression = text.slice(i + 2, j - 1)
    // An expression that embeds a literal `?` inside a string is building a query, not a
    // path segment: `${qs ? `?${qs}` : ''}` is the idiom used ~50 times here. This has to
    // outrank the positional test, because a base const with a trailing slash
    // (`'/users/'`) makes an appended query look exactly like a path param.
    const buildsQuery = /['"`]\?/.test(expression)
    out += !buildsQuery && out.endsWith('/') ? PLACEHOLDER : ''
    i = j - 1
  }
  return out
}

const METHODS = 'get|post|put|patch|delete|postForm|patchForm|putForm|head'
const PLACEHOLDER = ':p'

/**
 * Local wrappers that forward their first argument to `apiClient` — a 404-tolerant
 * `tryGet`, a 401-tolerant `postSensitive`. Their call sites hold the only copy of the
 * path, so without listing them here those requests are invisible to the inventory.
 * Each entry maps a function name to the HTTP verb it performs.
 */
const TRANSPORT_WRAPPERS = {
  // Raw-`fetch` sender for routes where 401 is a domain signal, not session expiry.
  postSensitive: 'POST',
  // The same sender as a PUT (`PUT /me/username`).
  putSensitive: 'PUT',
}

/** @returns {string[]} absolute paths of every non-test .ts/.tsx under dir */
function collectSourceFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '__tests__') continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      out.push(...collectSourceFiles(full))
      continue
    }
    if (/\.tsx?$/.test(full) && !/\.test\.tsx?$/.test(full)) out.push(full)
  }
  return out
}

/**
 * Blank out comments while preserving every other byte's offset.
 *
 * A two-regex version of this (`/\*[\s\S]*?\*\//` then `//[^\n]*`) is not safe here, and
 * failed loudly: an endpoints file once documented its routes as `every /users/* call`
 * inside a LINE comment, and that stray `/*` paired with the next real `*\/` further down
 * the file, deleting everything between them. The result was an endpoints table with one
 * entry and an inventory of zero requests — which, run as `--diff`, would have read as
 * "every URL in this app was removed".
 *
 * So track state instead, and skip over string and template literals so their contents are
 * never mistaken for a comment opener. Comments are replaced by spaces rather than removed
 * so that reported line numbers still match the real file.
 */
function stripComments(text) {
  let out = ''
  let i = 0

  while (i < text.length) {
    const two = text.slice(i, i + 2)

    if (two === '//') {
      while (i < text.length && text[i] !== '\n') {
        out += ' '
        i++
      }
      continue
    }

    if (two === '/*') {
      while (i < text.length && text.slice(i, i + 2) !== '*/') {
        out += text[i] === '\n' ? '\n' : ' '
        i++
      }
      out += '  '
      i += 2
      continue
    }

    const ch = text[i]
    if (ch === '"' || ch === "'" || ch === '`') {
      const quoted = readQuoted(text, i)
      if (quoted) {
        out += text.slice(i, quoted.end)
        i = quoted.end
        continue
      }
    }

    out += ch
    i++
  }

  return out
}

/**
 * Flatten the `endpoints` object(s) into `dotted.key → '/path'`.
 *
 * When `endpoints` is a barrel, each file's keys are prefixed with the namespace `index.ts`
 * mounts it under. That prefix is load-bearing rather than cosmetic: two files can
 * define the same namespace with a `detail`, so keying on the bare suffix let one route
 * overwrite the other and it vanished from the inventory entirely.
 */
function buildEndpointsTable() {
  const files = []
  if (existsSync(ENDPOINTS)) files.push(ENDPOINTS)
  if (existsSync(ENDPOINTS_DIR))
    files.push(...collectSourceFiles(ENDPOINTS_DIR))

  /**
   * Read `index.ts` for how each part is mounted: `...coreEndpoints` lands at the top level,
   * `sub: subEndpoints` under `sub.`.
   */
  const prefixes = {}
  const indexFile = join(ENDPOINTS_DIR, 'index.ts')
  if (existsSync(indexFile)) {
    const indexText = stripComments(readFileSync(indexFile, 'utf8'))
    for (const m of indexText.matchAll(/\.\.\.\s*([A-Za-z_$][\w$]*)/g)) {
      prefixes[m[1]] = ''
    }
    for (const m of indexText.matchAll(
      /([A-Za-z_$][\w$]*)\s*:\s*([A-Za-z_$][\w$]*)\s*,/g
    )) {
      prefixes[m[2]] = `${m[1]}.`
    }
  }

  const table = new Map()
  for (const file of files) {
    if (file === indexFile) continue
    const text = stripComments(readFileSync(file, 'utf8'))
    const exported = /export const ([A-Za-z_$][\w$]*)/.exec(text)?.[1]
    const prefix = exported && exported in prefixes ? prefixes[exported] : ''
    // A file may build its paths from a private base const (`const BASE = '/users'`), so
    // those values start with `${BASE}` rather than `/`. Resolve the file's own consts before
    // recording anything, or every path built from a base silently drops out of the table.
    const localConsts = collectLocalConsts(text)
    const stack = []
    // Ordered alternation: an object-opening key must be recognised before a value key,
    // and consuming a whole quoted value keeps any `}` inside a template from being read
    // as a closing brace. The last alternative covers a value that is a bare const
    // reference — `root: categoriesRoot` — which a quotes-only pattern skips, so every
    // collection-level route (`GET /users`) went missing from the table.
    const token =
      /([A-Za-z_$][\w$]*)\s*:\s*\{|\}|([A-Za-z_$][\w$]*)\s*:\s*(?:\([^)]*\)\s*=>\s*)?(['"`])([^'"`]*)\3|([A-Za-z_$][\w$]*)\s*:\s*([A-Za-z_$][\w$]*)\s*,/g
    let m
    while ((m = token.exec(text))) {
      const [whole, openKey, valueKey, , raw, refKey, refName] = m
      if (openKey) {
        stack.push(openKey)
        continue
      }
      if (whole === '}') {
        stack.pop()
        continue
      }

      const key = valueKey ?? refKey
      const value = valueKey !== undefined ? raw : localConsts[refName]
      if (!key || value === undefined) continue

      const resolved = value.replace(
        /\$\{\s*([A-Za-z_$][\w$.]*)\s*\}/g,
        (all, ref) => (ref in localConsts ? localConsts[ref] : all)
      )
      if (resolved.startsWith('/')) {
        table.set(prefix + [...stack, key].join('.'), resolved)
      }
    }
  }
  return table
}

/** Longest-suffix lookup: `endpoints.sub.users.detail` → `users.detail`. */
function lookupEndpoint(table, reference) {
  const parts = reference.replace(/^endpoints\./, '').split('.')
  for (let i = 0; i < parts.length; i++) {
    const candidate = parts.slice(i).join('.')
    if (table.has(candidate)) return table.get(candidate)
  }
  return null
}

/**
 * Collect `const x = '...'` and `const x = \`${OTHER}/tail\`` declarations, resolving
 * references against already-known names. Two passes, because a file may declare its
 * base after the const it is built from.
 */
function collectLocalConsts(text) {
  const known = { ...IMPORTED_CONSTS }
  // Covers both a plain base (`const base = '/users/'`) and an arrow-function path
  // builder (`const scope = (id: string) => \`/users/${id}\``), which
  // several clients use in place of a base so the id lands mid-path.
  const decl =
    /(?:^|\n)\s*const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)\s*=>\s*)?(['"`])([^'"`]*)\2/g
  for (let pass = 0; pass < 2; pass++) {
    decl.lastIndex = 0
    let m
    while ((m = decl.exec(text))) {
      const [, name, , raw] = m
      const resolved = raw.replace(
        /\$\{\s*([A-Za-z_$][\w$.]*)\s*\}/g,
        (whole, ref) => (ref in known ? known[ref] : whole)
      )
      known[name] = resolved
    }
  }
  return known
}

/**
 * Aliases onto an `endpoints` subtree (`const ep = endpoints.platformAdmin`), so a call
 * site written as `ep.planFeature` can be rewritten to its full dotted name.
 */
function collectEndpointAliases(text) {
  const aliases = {}
  const decl =
    /(?:^|\n)\s*const\s+([A-Za-z_$][\w$]*)\s*=\s*(endpoints\.[\w$.]+)\s*(?:$|\n|;)/g
  let m
  while ((m = decl.exec(text))) aliases[m[1]] = m[2]
  return aliases
}

/**
 * Normalize a path expression into something comparable across the refactor: every
 * interpolation becomes `:p`, query strings are dropped (they moved to `toQuery`), and a
 * trailing slash is stripped — `/users/` and `/users` hit the same
 * Express route, and normalizing here keeps that cosmetic difference out of the diff.
 */
function normalizePath(raw, consts, table) {
  let p = raw

  // `${endpoints.a.b(id)}` inside a template — an invoked path builder. Resolve it and
  // collapse the argument it interpolates, so it fingerprints the same as the literal
  // template the call site used to hold. Must run before the bare-reference rule, whose
  // pattern stops at the opening paren.
  p = p.replace(
    /\$\{\s*(endpoints\.[\w$.]+)\([\s\S]*?\)\s*\}/g,
    (whole, ref) => {
      const hit = lookupEndpoint(table, ref)
      return hit ? hit.replace(/\$\{[^}]*\}/g, PLACEHOLDER) : whole
    }
  )

  // `${endpoints.a.b}` inside a template — resolve before the generic interpolation rule
  // turns it into a placeholder.
  p = p.replace(/\$\{\s*(endpoints\.[\w$.]+)\s*\}/g, (whole, ref) => {
    const hit = lookupEndpoint(table, ref)
    return hit ?? whole
  })

  // Resolve named consts before classifying what is left: `${base}${id}` only reveals that
  // `${id}` is a path param once `base` is known to end in `/`.
  p = p.replace(/\$\{\s*([A-Za-z_$][\w$.]*)\s*\}/g, (whole, ref) =>
    ref in consts ? consts[ref] : whole
  )

  p = rewriteInterpolations(p).split('?')[0].trim()

  if (!p || !p.startsWith('/')) return null
  p = p.replace(/\/{2,}/g, '/')
  if (p.length > 1) p = p.replace(/\/+$/, '')
  return p
}

/**
 * Read the quoted string starting at `i` and return its contents plus the index after the
 * closing delimiter.
 *
 * A regex char class cannot do this. `` `${x}${toQuery({ status: s === "ALL" ? … })}` ``
 * holds double quotes INSIDE a backtick template, so `[^'"`]*` ends the match at `"ALL"`,
 * the closing-delimiter backreference fails, and the whole call site drops out of the
 * inventory silently — the worst possible failure for a tool whose job is to prove nothing
 * was missed. So scan instead: track `${…}` depth and only treat the opening delimiter as
 * closing at depth 0.
 */
function readQuoted(text, i) {
  const quote = text[i]
  if (quote !== '"' && quote !== "'" && quote !== '`') return null

  let depth = 0
  for (let j = i + 1; j < text.length; j++) {
    const ch = text[j]
    if (ch === '\\') {
      j++
      continue
    }
    if (quote === '`') {
      if (ch === '$' && text[j + 1] === '{') {
        depth++
        j++
        continue
      }
      if (ch === '}' && depth > 0) {
        depth--
        continue
      }
    }
    if (ch === quote && depth === 0) {
      return { raw: text.slice(i + 1, j), end: j + 1 }
    }
  }
  return null
}

function buildInventory() {
  const table = buildEndpointsTable()
  const rows = new Set()
  const unresolved = []

  const wrapperNames = Object.keys(TRANSPORT_WRAPPERS)
  const transports = ['apiClient', 'fetcher', ...wrapperNames]

  for (const file of collectSourceFiles(SCAN_DIR)) {
    const original = readFileSync(file, 'utf8')
    if (!transports.some((t) => original.includes(t))) continue
    // `core/api/api-client.ts` is the transport itself: its `fetcher.get(buildApiUrl(path))`
    // calls are the plumbing every row below already travels through, not requests.
    if (file === join(ROOT, 'src/core/api/api-client.ts')) continue

    const text = stripComments(original)
    const consts = collectLocalConsts(text)
    const aliases = collectEndpointAliases(text)

    // A call site's path takes one of three shapes: a quoted literal/template, an
    // `endpoints.a.b` reference (optionally invoked), or a bare identifier — `create`
    // methods pass the module's base straight through as `apiClient.post(base, body)`.
    // `wrapper` matches a listed local forwarder, whose verb comes from the table rather
    // than the method name.
    // The wrapper group is always present — a sentinel that cannot appear in source keeps
    // the group numbering (and the `\3` backreference) identical whether or not this app
    // declares any wrappers.
    const wrapperAlt = wrapperNames.join('|') || '__no_transport_wrappers__'
    // Matches only up to the opening `(` of the argument list; the argument itself is read
    // by `readQuoted` (for a literal) or by a second, cheap pattern (for a reference).
    const call = new RegExp(
      `(?:(?:apiClient|fetcher)\\.(${METHODS})|\\b(${wrapperAlt})\\b)\\s*(?:<[\\s\\S]*?>)?\\s*\\(\\s*`,
      'g'
    )

    let m
    while ((m = call.exec(text))) {
      const [, method, wrapper] = m
      const verb = wrapper
        ? TRANSPORT_WRAPPERS[wrapper]
        : method.toUpperCase().replace('FORM', '')

      let argStart = m.index + m[0].length
      // `buildApiUrl(…)` only resolves the origin and the `/api/v1` prefix — the path is
      // its argument. Look straight through it, or the requests that cannot go via
      // `apiClient` (custom headers, download links) drop out of the inventory.
      const passthrough = /^buildApiUrl\(\s*/.exec(text.slice(argStart))
      if (passthrough) argStart += passthrough[0].length

      const quoted = readQuoted(text, argStart)
      const literal = quoted?.raw
      const refMatch = quoted
        ? null
        : /^((?:endpoints|[A-Za-z_$])[\w$.]*)(\()?/.exec(text.slice(argStart))
      const reference = refMatch?.[1]
      const invoked = refMatch?.[2]
      // A wrapper's own `function postSensitive<T>(path: string, ...)` signature looks
      // exactly like a call to it, with the parameter name standing in for the path.
      // Skip the declaration rather than report its parameter as an unresolved URL.
      if (wrapper && /\bfunction\s*$/.test(text.slice(0, m.index))) continue

      if (literal !== undefined) {
        const path = normalizePath(literal, consts, table)
        if (path) rows.add(`${verb} ${path}`)
        else unresolved.push(`${relative(ROOT, file)}: ${literal}`)
        continue
      }

      // Neither a quoted argument nor an identifier — e.g. `apiClient.get(buildUrl(x))`.
      if (!reference) {
        unresolved.push(
          `${relative(ROOT, file)}: computed argument at ${
            text.slice(0, m.index).split('\n').length
          }`
        )
        continue
      }

      const [head, ...rest] = reference.split('.')
      const dotted = aliases[head]
        ? [aliases[head], ...rest].join('.')
        : reference

      const resolved = dotted.startsWith('endpoints.')
        ? lookupEndpoint(table, dotted)
        : (consts[dotted] ?? null)
      if (!resolved) {
        unresolved.push(`${relative(ROOT, file)}: ${reference}`)
        continue
      }
      // An invoked reference is a path builder — its interpolations become placeholders,
      // matching how the same URL reads when written as a literal template.
      const path = normalizePath(
        invoked ? resolved.replace(/\$\{[^}]*\}/g, PLACEHOLDER) : resolved,
        consts,
        table
      )
      if (path) rows.add(`${verb} ${path}`)
    }

    // Anything the three shapes above could not pin down is reported by name from the
    // loop itself, so the count stays honest — a silent skip would make the inventory look
    // complete when it is not.
  }

  return { rows: [...rows].sort(), unresolved: unresolved.sort() }
}

const { rows, unresolved } = buildInventory()

// An extraction that finds nothing is a broken extractor, not an app with no requests —
// and as a `--diff` it would read as "everything was removed". Fail loudly instead.
if (!rows.length) {
  console.error('✗ resolved 0 requests — the extractor is broken, not the app')
  process.exit(2)
}
const report = [
  `# ${rows.length} distinct request(s)`,
  ...rows,
  '',
  `# ${unresolved.length} unresolved`,
  ...unresolved.map((u) => `# ${u}`),
].join('\n')

if (process.argv.includes('--write')) {
  writeFileSync(BASELINE, `${report}\n`)
  console.log(`✓ wrote ${relative(ROOT, BASELINE)} — ${rows.length} requests`)
} else if (process.argv.includes('--diff')) {
  if (!existsSync(BASELINE)) {
    console.error(
      `✗ no baseline at ${relative(ROOT, BASELINE)} — run --write first`
    )
    process.exit(1)
  }
  const before = new Set(
    readFileSync(BASELINE, 'utf8')
      .split('\n')
      .filter((l) => l && !l.startsWith('#'))
  )
  const after = new Set(rows)
  const removed = [...before].filter((r) => !after.has(r)).sort()
  const added = [...after].filter((r) => !before.has(r)).sort()

  if (!removed.length && !added.length) {
    console.log(`✓ ${after.size} requests — identical to the baseline`)
    process.exit(0)
  }
  for (const r of removed) console.log(`- ${r}`)
  for (const a of added) console.log(`+ ${a}`)
  console.log(
    `\n${removed.length} removed, ${added.length} added (baseline ${before.size} → now ${after.size})`
  )
  process.exit(1)
} else {
  console.log(report)
}
