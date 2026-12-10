import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { workflowsApi } from '../api/client'
import { useWorkflowWrite } from '../api/queries'
import type { EditorTab } from '../components/workflow-stage-editor'
import { stageProblems, toPayload } from '../model/workflow.rules'
import type { WorkflowType } from '../model/workflow.types'
import type { WorkflowEditor } from './use-workflow-editor'

/**
 * ບັນທຶກຮ່າງ / ຍົກເລີກຮ່າງ / ເຜີຍແຜ່. Publishing first checks the stages (and jumps to the first
 * stage that needs work), saves unsaved edits, then publishes after the confirmation.
 */
export function useWorkflowActions(
  type: WorkflowType,
  editor: WorkflowEditor,
  hasDraft: boolean,
  openTab: (t: EditorTab) => void
) {
  const { t } = useTranslation()
  const k = (key: string, vars?: Record<string, unknown>) =>
    t(`modules.approvalWorkflows.${key}`, vars)
  const [confirming, setConfirming] = useState(false)
  const save = useWorkflowWrite(type, () =>
    workflowsApi.saveDraft(type, toPayload(editor.stages))
  )
  const discard = useWorkflowWrite(type, () => workflowsApi.discardDraft(type))
  const publish = useWorkflowWrite(type, async () => {
    if (editor.dirty)
      await workflowsApi.saveDraft(type, toPayload(editor.stages))
    return workflowsApi.publish(type)
  })
  const fail = (e: unknown) =>
    toast.error(errorText(e, t('modules.common.loadError')))

  return {
    busy: save.isPending || discard.isPending || publish.isPending,
    confirming,
    cancelPublish: () => setConfirming(false),
    notifyRemoved: (name: string) =>
      toast(k('removed', { name: name.trim() || '—' })),
    save: () =>
      save
        .mutateAsync(undefined)
        .then(() => toast.success(k('toast.saved')), fail),
    discard: () => {
      if (!hasDraft) {
        editor.reset()
        toast.success(k('toast.discarded'))
        return
      }
      discard
        .mutateAsync(undefined)
        .then(() => toast.success(k('toast.discarded')), fail)
    },
    askPublish: () => {
      const first = stageProblems(editor.stages)[0]
      if (!first) return setConfirming(true)
      editor.select(first.index)
      openTab(
        first.problem === 'unassigned' || first.problem === 'same_person'
          ? 'people'
          : 'general'
      )
      toast.error(k(`problem.${first.problem}`))
    },
    publish: () =>
      publish.mutateAsync(undefined).then(
        (o) => {
          setConfirming(false)
          toast.success(k('toast.published', { version: o.published?.version }))
        },
        (e) => {
          setConfirming(false)
          fail(e)
        }
      ),
  }
}
