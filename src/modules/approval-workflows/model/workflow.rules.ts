import type { StageKind, StepRole } from '@/modules/approvals/model/types'
import {
  MAX_SLA_DAYS,
  type StageDraft,
  type StagePayload,
  type StageProblem,
  type WorkflowOverview,
  type WorkflowVersion,
} from './workflow.types'

let seq = 0
const nextKey = () => `stage-${++seq}`

/** An acknowledgement can only be acknowledged — it is never sent back (as the backend). */
export function withKind(s: StageDraft, kind: StageKind): StageDraft {
  return {
    ...s,
    kind,
    allow_return: kind === 'ACKNOWLEDGE' ? false : s.allow_return,
  }
}

export function newStage(name: string): StageDraft {
  return {
    key: nextKey(),
    name,
    kind: 'REVIEW',
    role_id: null,
    sla_days: 2,
    allow_return: true,
    require_comment: false,
    assignee_ids: [],
  }
}

/** A saved version as editable stages. People who left are dropped: they can no longer decide. */
export function stagesOf(v: WorkflowVersion): StageDraft[] {
  return v.stages.map((s) => ({
    key: nextKey(),
    name: s.name,
    kind: s.kind,
    role_id: s.role?.id ?? null,
    sla_days: s.sla_days,
    allow_return: s.allow_return,
    require_comment: s.require_comment,
    assignee_ids: s.assignees.filter((a) => a.active).map((a) => a.id),
  }))
}

/**
 * Where the editor starts: the saved draft, else the published version, else the built-in chain
 * (reviewer → approver) with nobody assigned yet. `nameOf` gives the built-in step names.
 */
export function startingStages(
  o: WorkflowOverview,
  nameOf: (role: StepRole) => string
): StageDraft[] {
  const saved = o.draft ?? o.published
  if (saved) return stagesOf(saved)
  return o.builtin.map((b) => ({
    ...newStage(nameOf(b.role)),
    kind: b.role === 'REVIEWER' ? 'REVIEW' : 'APPROVE',
    require_comment: b.role === 'APPROVER',
  }))
}

export function toPayload(stages: readonly StageDraft[]): StagePayload[] {
  return stages.map(({ key: _key, ...s }) => ({ ...s, name: s.name.trim() }))
}

/** Same stage list as saved? (keys are local, so they are ignored.) */
export function sameStages(
  a: readonly StageDraft[],
  b: readonly StageDraft[]
): boolean {
  return JSON.stringify(toPayload(a)) === JSON.stringify(toPayload(b))
}

export function totalDays(stages: readonly StageDraft[]): number {
  return stages.reduce((sum, s) => sum + (Number(s.sla_days) || 0), 0)
}

export function moveStage<T>(list: readonly T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir
  if (j < 0 || j >= list.length) return [...list]
  const next = [...list]
  ;[next[i], next[j]] = [next[j] as T, next[i] as T]
  return next
}

export function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
}

/**
 * Why the workflow cannot be published (mirrors the backend `publishProblems`): a name, 1–30
 * days, at least one person — and two stages may not hang on the same single person, because one
 * person cannot decide two steps of a request.
 */
export function stageProblems(
  stages: readonly StageDraft[]
): Array<{ index: number; problem: StageProblem }> {
  const out: Array<{ index: number; problem: StageProblem }> = []
  const sole = new Set<string>()
  stages.forEach((s, index) => {
    if (!s.name.trim()) out.push({ index, problem: 'no_name' })
    if (
      !Number.isInteger(s.sla_days) ||
      s.sla_days < 1 ||
      s.sla_days > MAX_SLA_DAYS
    )
      out.push({ index, problem: 'bad_days' })
    if (s.assignee_ids.length === 0) out.push({ index, problem: 'unassigned' })
    const only = s.assignee_ids.length === 1 ? s.assignee_ids[0] : undefined
    if (only !== undefined) {
      if (sole.has(only)) out.push({ index, problem: 'same_person' })
      sole.add(only)
    }
  })
  return out
}

/** The badge next to the title: a draft (next + version in use), published, or built-in. */
export type VersionState =
  | { kind: 'draft'; next: number; current: number | null }
  | { kind: 'published'; version: number }
  | { kind: 'builtin' }

export function versionState(
  o: WorkflowOverview,
  dirty: boolean
): VersionState {
  const current = o.published?.version ?? null
  if (o.draft || dirty) {
    return {
      kind: 'draft',
      next: o.draft?.version ?? (current ?? 0) + 1,
      current,
    }
  }
  return current === null
    ? { kind: 'builtin' }
    : { kind: 'published', version: current }
}

/** People offered for a stage: those holding its role (all when no role), plus anyone already picked. */
export function peopleFor<P extends { id: string; role_id: string | null }>(
  people: readonly P[],
  stage: Pick<StageDraft, 'role_id' | 'assignee_ids'>
): P[] {
  return people.filter(
    (p) =>
      stage.role_id === null ||
      p.role_id === stage.role_id ||
      stage.assignee_ids.includes(p.id)
  )
}

/** Avatar letter. Lao vowels written before the consonant (ເ ແ ໂ ໃ ໄ) are skipped. */
export function initialOf(name: string): string {
  return (
    name
      .trim()
      .replace(/^[ເແໂໃໄ]/, '')
      .charAt(0) || '?'
  )
}
