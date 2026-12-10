import { ArrowLeft, ArrowRight, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import type { StageKind } from '@/modules/approvals/model/types'
import { SimpleSelect } from '@/modules/common/components/field'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Switch } from '@/shared/components/ui/switch'
import type { WorkflowEditor } from '../hooks/use-workflow-editor'
import { peopleFor, toggleId } from '../model/workflow.rules'
import {
  MAX_SLA_DAYS,
  type Ref,
  STAGE_KINDS,
  type StageDraft,
  type WorkflowOptions,
} from '../model/workflow.types'

export const EDITOR_TABS = ['general', 'people', 'rules'] as const
export type EditorTab = (typeof EDITOR_TABS)[number]

const ANY_ROLE = 'any'

/** The aside of the design: the selected stage, its order buttons and three tabs. */
export function WorkflowStageEditor({
  editor,
  tab,
  onTab,
  canEdit,
  options,
  nameOf,
  roleOf,
  onRemove,
}: {
  editor: WorkflowEditor
  tab: EditorTab
  onTab: (t: EditorTab) => void
  canEdit: boolean
  options: WorkflowOptions | undefined
  nameOf: (userId: string) => string
  roleOf: (roleId: string | null) => string
  onRemove: (s: StageDraft) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvalWorkflows',
  })
  const { stage, index, stages } = editor
  if (!stage) return null
  return (
    <aside className="self-start rounded-lg border bg-card">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h3 className="m-0 min-w-0 truncate font-semibold text-sm">
          {k('stageTitle', { n: index + 1, name: stage.name.trim() || '—' })}
        </h3>
        {canEdit && (
          <div className="flex shrink-0 gap-1">
            <IconButton
              label={k('moveUp')}
              disabled={index === 0}
              onClick={() => editor.move(-1)}
            >
              <ArrowLeft className="size-4" />
            </IconButton>
            <IconButton
              label={k('moveDown')}
              disabled={index === stages.length - 1}
              onClick={() => editor.move(1)}
            >
              <ArrowRight className="size-4" />
            </IconButton>
            <IconButton
              label={k('remove')}
              disabled={stages.length < 2}
              onClick={() => onRemove(stage)}
              danger
            >
              <Trash2 className="size-4" />
            </IconButton>
          </div>
        )}
      </div>
      <div role="tablist" className="flex gap-1 border-b px-3">
        {EDITOR_TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => onTab(t)}
            className="-mb-px border-transparent border-b-2 px-3 py-2.5 font-medium text-muted-foreground text-sm aria-selected:border-primary aria-selected:text-foreground"
          >
            {k(`tabs.${t}`)}
          </button>
        ))}
      </div>
      <div className="space-y-4 p-4">
        {tab === 'general' && (
          <GeneralTab editor={editor} stage={stage} canEdit={canEdit} />
        )}
        {tab === 'people' && (
          <PeopleTab
            editor={editor}
            stage={stage}
            canEdit={canEdit}
            options={options}
            nameOf={nameOf}
            roleOf={roleOf}
          />
        )}
        {tab === 'rules' && (
          <RulesTab editor={editor} stage={stage} canEdit={canEdit} />
        )}
      </div>
    </aside>
  )
}

function IconButton({
  label,
  disabled,
  danger,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  danger?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      variant="outline"
      size="icon"
      className={cn('size-8', danger && 'text-destructive')}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}

type TabProps = { editor: WorkflowEditor; stage: StageDraft; canEdit: boolean }

function GeneralTab({ editor, stage, canEdit }: TabProps) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvalWorkflows',
  })
  const kinds = STAGE_KINDS.map((v) => ({ value: v, label: k(`kind.${v}`) }))
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="wf-name" className="font-semibold">
          {k('field.name')} <span className="text-destructive">*</span>
        </Label>
        <Input
          id="wf-name"
          value={stage.name}
          maxLength={120}
          disabled={!canEdit}
          aria-invalid={!stage.name.trim()}
          onChange={(e) => editor.patch({ name: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wf-kind" className="font-semibold">
          {k('field.kind')}
        </Label>
        {canEdit ? (
          <SimpleSelect<StageKind>
            id="wf-kind"
            value={stage.kind}
            options={kinds}
            onChange={editor.setKind}
          />
        ) : (
          <Input id="wf-kind" value={k(`kind.${stage.kind}`)} disabled />
        )}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wf-days" className="font-semibold">
          {k('field.days')}
        </Label>
        <Input
          id="wf-days"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_SLA_DAYS}
          className="tabular-nums"
          value={stage.sla_days || ''}
          disabled={!canEdit}
          onChange={(e) =>
            editor.patch({
              sla_days: Math.min(
                MAX_SLA_DAYS,
                Math.max(0, Number.parseInt(e.target.value, 10) || 0)
              ),
            })
          }
        />
        <p className="m-0 text-muted-foreground text-xs">
          {k('field.daysHint')}
        </p>
      </div>
    </>
  )
}

function PeopleTab({
  editor,
  stage,
  canEdit,
  options,
  nameOf,
  roleOf,
}: TabProps & {
  options: WorkflowOptions | undefined
  nameOf: (userId: string) => string
  roleOf: (roleId: string | null) => string
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvalWorkflows',
  })
  const roles = [
    { value: ANY_ROLE, label: k('noRole') },
    ...(options?.roles ?? []).map((r) => ({ value: r.id, label: r.name })),
  ]
  // Read-only viewers have no option list: they see who is assigned.
  const people: Ref[] = canEdit
    ? peopleFor(options?.people ?? [], stage)
    : stage.assignee_ids.map((id) => ({ id, name: nameOf(id) }))
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="wf-role" className="font-semibold">
          {k('field.role')}
        </Label>
        {canEdit ? (
          <SimpleSelect
            id="wf-role"
            value={stage.role_id ?? ANY_ROLE}
            options={roles}
            onChange={(v) =>
              editor.patch({ role_id: v === ANY_ROLE ? null : v })
            }
          />
        ) : (
          <Input id="wf-role" value={roleOf(stage.role_id)} disabled />
        )}
      </div>
      <fieldset className="m-0 space-y-2 border-0 p-0">
        <legend className="mb-2 p-0 font-semibold text-sm">
          {k('field.people')}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={stage.assignee_ids.includes(p.id)}
              disabled={!canEdit}
              onClick={() =>
                editor.patch({
                  assignee_ids: toggleId(stage.assignee_ids, p.id),
                })
              }
              className="rounded-full border bg-background px-3 py-1.5 text-muted-foreground text-sm disabled:cursor-default aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-foreground"
            >
              {p.name}
            </button>
          ))}
          {people.length === 0 && (
            <span className="text-muted-foreground text-sm">
              {k('field.noPeople')}
            </span>
          )}
        </div>
        <p className="m-0 text-muted-foreground text-xs">
          {k('field.peopleHint')}
        </p>
      </fieldset>
    </>
  )
}

function RulesTab({ editor, stage, canEdit }: TabProps) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvalWorkflows.rules',
  })
  const ack = stage.kind === 'ACKNOWLEDGE'
  return (
    <>
      <SwitchRow
        id="wf-return"
        label={k('allowReturn')}
        hint={ack ? k('allowReturnAck') : undefined}
        checked={stage.allow_return}
        disabled={!canEdit || ack}
        onChange={(v) => editor.patch({ allow_return: v })}
      />
      <SwitchRow
        id="wf-comment"
        label={k('requireComment')}
        checked={stage.require_comment}
        disabled={!canEdit}
        onChange={(v) => editor.patch({ require_comment: v })}
      />
      <SwitchRow
        id="wf-reason"
        label={k('reasonAlways')}
        checked
        disabled
        onChange={() => undefined}
      />
    </>
  )
}

function SwitchRow({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  id: string
  label: string
  hint?: string
  checked: boolean
  disabled: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
      <label htmlFor={id} className="text-sm">
        {label}
        {hint && (
          <span className="block text-muted-foreground text-xs">{hint}</span>
        )}
      </label>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  )
}
