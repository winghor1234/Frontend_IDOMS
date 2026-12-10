import { AlertTriangle, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import type { StageKind } from '@/modules/approvals/model/types'
import { Chip, type Tone } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import { initialOf, totalDays } from '../model/workflow.rules'
import { MAX_STAGES, type StageDraft } from '../model/workflow.types'

export const KIND_TONE: Record<StageKind, Tone> = {
  REVIEW: 'info',
  APPROVE: 'accent',
  ACKNOWLEDGE: 'muted',
}

/** The stage cards of one workflow (design `wf` grid): number, kind, name, role · days, people. */
export function WorkflowStageGrid({
  title,
  stages,
  index,
  nameOf,
  roleOf,
  canEdit,
  onSelect,
  onAdd,
}: {
  title: string
  stages: readonly StageDraft[]
  index: number
  nameOf: (userId: string) => string
  roleOf: (roleId: string | null) => string
  canEdit: boolean
  onSelect: (i: number) => void
  onAdd: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvalWorkflows',
  })
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2 className="m-0 font-semibold text-base">{title}</h2>
        <span className="text-muted-foreground text-sm">
          {k('summary', { count: stages.length, days: totalDays(stages) })}
        </span>
      </div>
      <div className="space-y-4 p-4">
        <ol className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3 p-0">
          {stages.map((s, i) => (
            <li key={s.key}>
              <StageCard
                n={i + 1}
                stage={s}
                on={i === index}
                role={roleOf(s.role_id)}
                nameOf={nameOf}
                onClick={() => onSelect(i)}
              />
            </li>
          ))}
        </ol>
        {canEdit && (
          <Button
            variant="outline"
            onClick={onAdd}
            disabled={stages.length >= MAX_STAGES}
          >
            <Plus className="mr-2 size-4" />
            {k('addStage')}
          </Button>
        )}
      </div>
    </section>
  )
}

function StageCard({
  n,
  stage,
  on,
  role,
  nameOf,
  onClick,
}: {
  n: number
  stage: StageDraft
  on: boolean
  role: string
  nameOf: (userId: string) => string
  onClick: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvalWorkflows',
  })
  const unassigned = stage.assignee_ids.length === 0
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'flex h-full w-full flex-col items-start gap-2 rounded-lg border bg-background p-3 text-left',
        'aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary/20',
        unassigned && 'border-(--tone-warn-line) bg-(--tone-warn-bg)'
      )}
    >
      <span className="flex w-full items-center justify-between gap-2">
        <span
          className={cn(
            'grid size-7 place-items-center rounded-full border font-semibold text-xs tabular-nums',
            on && 'border-primary bg-primary text-primary-foreground'
          )}
        >
          {n}
        </span>
        <Chip tone={KIND_TONE[stage.kind]}>{k(`kind.${stage.kind}`)}</Chip>
      </span>
      <b className="text-sm">{stage.name.trim() || '—'}</b>
      <span className="text-muted-foreground text-xs">
        {role} · {k('days', { count: stage.sla_days })}
      </span>
      {stage.assignee_ids.length > 0 && (
        <span className="flex flex-wrap gap-1">
          {stage.assignee_ids.map((id) => (
            <span
              key={id}
              title={nameOf(id)}
              className="grid size-7 place-items-center rounded-full bg-muted font-semibold text-xs"
            >
              {initialOf(nameOf(id))}
            </span>
          ))}
        </span>
      )}
      {unassigned && (
        <Chip tone="warn" icon={AlertTriangle}>
          {k('notAssigned')}
        </Chip>
      )}
    </button>
  )
}
