import {
  ACTIONS,
  type Action,
  ADMIN_AREAS,
  AREAS,
  DANGER_CODES,
  MAKER_CHECKER,
  PERSONAL_CODES,
  SENSITIVE_CODES,
} from './permission-map'
import type { Role, RoleTab } from './types'

export interface MatrixRow {
  key: string
  /** Set only for a code the map does not know — shown as the raw code. */
  code?: string
  cells: Partial<Record<Action, string>>
}

export interface MatrixArea {
  key: string
  rows: MatrixRow[]
  codes: string[]
}

export type Pair = [MatrixRow, Action]

export const rowCodes = (row: MatrixRow): string[] =>
  ACTIONS.flatMap((a) => (row.cells[a] ? [row.cells[a]] : []))

/** The matrix for the codes the backend offers (danger-zone codes are never grantable). */
export function buildMatrix(catalog: string[]): MatrixArea[] {
  const known = new Set(catalog.filter((c) => !DANGER_CODES.includes(c)))
  const areas = AREAS.map((area) => ({
    key: area.key,
    rows: area.resources
      .map((r) => ({
        key: r.key,
        cells: Object.fromEntries(
          Object.entries(r.cells).filter(([, code]) => known.has(code))
        ),
      }))
      .filter((r) => rowCodes(r).length > 0),
  }))
  const placed = new Set(areas.flatMap((a) => a.rows.flatMap(rowCodes)))
  const rest = [...known].filter((c) => !placed.has(c)).sort()
  if (rest.length)
    areas.push({
      key: 'other',
      rows: rest.map((code) => ({ key: code, code, cells: { manage: code } })),
    })
  return areas
    .filter((a) => a.rows.length > 0)
    .map((a) => ({ ...a, codes: a.rows.flatMap(rowCodes) }))
}

export const allCodes = (matrix: MatrixArea[]) => matrix.flatMap((a) => a.codes)

export const countIn = (codes: string[], granted: ReadonlySet<string>) =>
  codes.filter((c) => granted.has(c)).length

export type Coverage = 'none' | 'partial' | 'full'

export function coverage(n: number, max: number): Coverage {
  if (n === 0) return 'none'
  return n === max ? 'full' : 'partial'
}

/** Areas ("ໝວດ") where the role holds at least one code. */
export const areasReached = (
  matrix: MatrixArea[],
  granted: ReadonlySet<string>
) => matrix.filter((a) => countIn(a.codes, granted) > 0).length

/**
 * One cell. Doing something implies seeing it: any other action also turns on the row's
 * "view"; turning "view" off clears the whole row.
 */
export function setCell(
  granted: ReadonlySet<string>,
  row: MatrixRow,
  action: Action,
  on: boolean
): Set<string> {
  const next = new Set(granted)
  const code = row.cells[action]
  if (!code) return next
  if (on) {
    next.add(code)
    if (action !== 'view' && row.cells.view) next.add(row.cells.view)
  } else if (action === 'view') {
    for (const c of rowCodes(row)) next.delete(c)
  } else {
    next.delete(code)
  }
  return next
}

/** A column / row / area toggle: everything on unless it already is, then everything off. */
export function toggleMany(
  granted: ReadonlySet<string>,
  pairs: Pair[]
): Set<string> {
  const on = !pairs.every(([r, a]) => granted.has(r.cells[a] ?? ''))
  return pairs.reduce<Set<string>>(
    (acc, [r, a]) => setCell(acc, r, a, on),
    new Set(granted)
  )
}

export const columnPairs = (matrix: MatrixArea[], action: Action): Pair[] =>
  matrix.flatMap((a) =>
    a.rows.filter((r) => r.cells[action]).map((r): Pair => [r, action])
  )

export const rowPairs = (row: MatrixRow): Pair[] =>
  ACTIONS.filter((a) => row.cells[a]).map((a): Pair => [row, a])

export function setArea(
  granted: ReadonlySet<string>,
  area: MatrixArea,
  on: boolean
): Set<string> {
  const next = new Set(granted)
  for (const c of area.codes) on ? next.add(c) : next.delete(c)
  return next
}

const TAB_TEST: Record<RoleTab, (r: Role) => boolean> = {
  all: () => true,
  system: (r) => r.is_system,
  custom: (r) => !r.is_system,
  active: (r) => r.is_active,
  inactive: (r) => !r.is_active,
}

export const inTab = (role: Role, tab: RoleTab) => TAB_TEST[tab](role)

export function matchesQuery(role: Role, q: string): boolean {
  const needle = q.trim().toLowerCase()
  return (
    !needle ||
    `${role.name} ${role.description ?? ''}`.toLowerCase().includes(needle)
  )
}

/** Why a role cannot be deleted, if it cannot. */
export function deleteBlock(role: Role): 'system' | 'members' | null {
  if (role.is_system) return 'system'
  return role.member_count > 0 ? 'members' : null
}

/** System roles the "start from" presets copy (matched by name, as the seed does). */
export const PRESET_ROLE_NAMES = {
  tracking: 'ຝ່າຍຕິດຕາມພັນທະ',
  inspection: 'ຝ່າຍກວດກາ',
} as const

export const PRESETS = [
  'blank',
  'read',
  'tracking',
  'inspection',
  'full',
] as const
export type Preset = (typeof PRESETS)[number]

/** The codes a preset starts from; `null` when its source role is missing. */
export function presetCodes(
  preset: Preset,
  matrix: MatrixArea[],
  roles: Role[]
): string[] | null {
  const offered = new Set(allCodes(matrix))
  if (preset === 'blank') return []
  if (preset === 'full') return [...offered]
  if (preset === 'read')
    return [
      ...matrix
        .filter((a) => !ADMIN_AREAS.includes(a.key))
        .flatMap((a) => a.rows.flatMap((r) => r.cells.view ?? [])),
      ...PERSONAL_CODES.filter((c) => offered.has(c)),
    ]
  const source = roles.find(
    (r) => r.is_system && r.name === PRESET_ROLE_NAMES[preset]
  )
  return source ? source.permission_codes.filter((c) => offered.has(c)) : null
}

export function roleWarnings(granted: ReadonlySet<string>) {
  return {
    sensitive: SENSITIVE_CODES.some((c) => granted.has(c)),
    makerChecker: MAKER_CHECKER.every((c) => granted.has(c)),
  }
}

export interface RoleDraft {
  name: string
  description: string
  codes: ReadonlySet<string>
}

/** Unsaved changes: each permission flipped, plus the name and the description. */
export function changeCount(base: RoleDraft, next: RoleDraft): number {
  const flipped = new Set(
    [...base.codes, ...next.codes].filter(
      (c) => base.codes.has(c) !== next.codes.has(c)
    )
  ).size
  return (
    flipped +
    Number(base.name !== next.name) +
    Number(base.description !== next.description)
  )
}

export function isNameTaken(
  roles: Role[],
  name: string,
  excludeId?: string
): boolean {
  const n = name.trim()
  return !!n && roles.some((r) => r.id !== excludeId && r.name.trim() === n)
}

export type FormProblem = 'name' | 'dup' | 'perms'

export function formProblems(draft: RoleDraft, dup: boolean): FormProblem[] {
  const out: FormProblem[] = []
  if (!draft.name.trim()) out.push('name')
  else if (dup) out.push('dup')
  if (draft.codes.size === 0) out.push('perms')
  return out
}
