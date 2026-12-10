import { useNavigate, useSearch } from '@tanstack/react-router'
import { AlertTriangle, Info, Lock, Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PERMISSIONS } from '@/core/constants/permissions'
import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { PillButton } from '@/modules/common/components/pills'
import { Chip } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import { useWorkflow, useWorkflowOptions } from '../api/queries'
import { WorkflowPublishDialog } from '../components/workflow-publish-dialog'
import {
  type EditorTab,
  WorkflowStageEditor,
} from '../components/workflow-stage-editor'
import { WorkflowStageGrid } from '../components/workflow-stage-grid'
import { useWorkflowActions } from '../hooks/use-workflow-actions'
import { useWorkflowEditor } from '../hooks/use-workflow-editor'
import { totalDays, versionState } from '../model/workflow.rules'
import {
  WORKFLOW_TYPES,
  type WorkflowOptions,
  type WorkflowOverview,
} from '../model/workflow.types'

/** Names of everyone and every role the page may show (option list + saved versions). */
function lookups(
  o: WorkflowOverview | undefined,
  opts: WorkflowOptions | undefined
) {
  const people = new Map<string, string>()
  const roles = new Map<string, string>()
  for (const v of [o?.published, o?.draft]) {
    for (const s of v?.stages ?? []) {
      for (const a of s.assignees) people.set(a.id, a.name)
      if (s.role) roles.set(s.role.id, s.role.name)
    }
  }
  for (const p of opts?.people ?? []) people.set(p.id, p.name)
  for (const r of opts?.roles ?? []) roles.set(r.id, r.name)
  return { people, roles }
}

/** ຂັ້ນຕອນອະນຸມັດ (design `Apv` workflow): versioned stages per request type. */
export function WorkflowPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvalWorkflows',
  })
  const type =
    useSearch({ from: '/_app/approval-workflows/' }).type ?? 'OBLIGATION_ISSUE'
  const navigate = useNavigate({ from: '/approval-workflows/' })
  const canEdit = useCan(PERMISSIONS.APPROVAL_WORKFLOWS_MANAGE)
  const overview = useWorkflow(type)
  const options = useWorkflowOptions(canEdit)
  const [tab, setTab] = useState<EditorTab>('general')
  const editor = useWorkflowEditor(
    overview.data,
    (role) => k(`builtinStep.${role}`),
    k('newStage')
  )
  const actions = useWorkflowActions(
    type,
    editor,
    Boolean(overview.data?.draft),
    setTab
  )
  const names = useMemo(
    () => lookups(overview.data, options.data),
    [overview.data, options.data]
  )
  const nameOf = (id: string) => names.people.get(id) ?? '—'
  const roleOf = (id: string | null) =>
    id ? (names.roles.get(id) ?? '—') : k('noRole')

  const typeName = t(`modules.approvals.type.${type}`)
  const state = overview.data ? versionState(overview.data, editor.dirty) : null
  const isDraft = state?.kind === 'draft'
  const unassigned = editor.stages.filter(
    (s) => s.assignee_ids.length === 0
  ).length

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="m-0 font-semibold text-2xl/tight">{k('title')}</h1>
            {state && (
              <Chip
                tone={
                  isDraft ? 'warn' : state.kind === 'published' ? 'ok' : 'muted'
                }
              >
                {state.kind === 'draft'
                  ? state.current === null
                    ? k('badge.draftFirst', { next: state.next })
                    : k('badge.draft', {
                        next: state.next,
                        current: state.current,
                      })
                  : state.kind === 'published'
                    ? k('badge.published', { version: state.version })
                    : k('badge.builtin')}
              </Chip>
            )}
          </div>
          <p className="m-0 max-w-prose text-muted-foreground text-sm">
            {k('description')}
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!isDraft || actions.busy}
              onClick={actions.discard}
            >
              {k('discard')}
            </Button>
            <Button
              variant="outline"
              disabled={!editor.dirty || actions.busy}
              onClick={actions.save}
            >
              {k('save')}
            </Button>
            <Button
              disabled={!isDraft || actions.busy}
              onClick={actions.askPublish}
            >
              <Send className="mr-2 size-4" />
              {k('publish')}
            </Button>
          </div>
        )}
      </div>

      {!canEdit && (
        <Banner tone="info" icon={Lock}>
          {k('readOnly')}
        </Banner>
      )}

      <fieldset
        aria-label={k('typesLabel')}
        className="m-0 flex flex-wrap gap-1.5 border-0 p-0"
      >
        {WORKFLOW_TYPES.map((wt) => (
          <PillButton
            key={wt}
            pressed={wt === type}
            onClick={() => {
              setTab('general')
              editor.select(0)
              navigate({
                search: wt === 'OBLIGATION_ISSUE' ? {} : { type: wt },
                replace: true,
              })
            }}
          >
            {t(`modules.approvals.type.${wt}`)}
          </PillButton>
        ))}
      </fieldset>

      {state?.kind === 'builtin' ||
      (state?.kind === 'draft' && state.current === null) ? (
        <Banner tone="info" icon={Info}>
          {k('builtinNote')}
        </Banner>
      ) : null}
      {Boolean(overview.data?.pending_requests) && (
        <Banner tone="info" icon={Info}>
          {k('pendingNote', { count: overview.data?.pending_requests })}
        </Banner>
      )}
      {unassigned > 0 && (
        <Banner tone="warn" icon={AlertTriangle}>
          {k('unassigned', { count: unassigned })}
        </Banner>
      )}

      {overview.data && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <WorkflowStageGrid
            title={typeName}
            stages={editor.stages}
            index={editor.index}
            nameOf={nameOf}
            roleOf={roleOf}
            canEdit={canEdit}
            onSelect={editor.select}
            onAdd={() => {
              editor.add()
              setTab('general')
            }}
          />
          <WorkflowStageEditor
            editor={editor}
            tab={tab}
            onTab={setTab}
            canEdit={canEdit}
            options={options.data}
            nameOf={nameOf}
            roleOf={roleOf}
            onRemove={(s) => {
              editor.remove()
              actions.notifyRemoved(s.name)
            }}
          />
        </div>
      )}

      {state?.kind === 'draft' && (
        <WorkflowPublishDialog
          open={actions.confirming}
          version={state.next}
          typeName={typeName}
          stages={editor.stages.length}
          days={totalDays(editor.stages)}
          busy={actions.busy}
          onCancel={actions.cancelPublish}
          onConfirm={actions.publish}
        />
      )}
    </div>
  )
}
