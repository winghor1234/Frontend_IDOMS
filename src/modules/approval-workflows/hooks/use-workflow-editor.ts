import { useEffect, useRef, useState } from 'react'
import type { StageKind, StepRole } from '@/modules/approvals/model/types'
import {
  moveStage,
  newStage,
  sameStages,
  startingStages,
  withKind,
} from '../model/workflow.rules'
import type { StageDraft, WorkflowOverview } from '../model/workflow.types'

export type StagePatch = Partial<Omit<StageDraft, 'key' | 'kind'>>

/**
 * Local edit state of one workflow type: the stage list, which stage is open in the editor and
 * whether it differs from what the server has. A fresh overview (load, save, publish, discard)
 * resets it.
 */
export function useWorkflowEditor(
  overview: WorkflowOverview | undefined,
  builtinName: (role: StepRole) => string,
  newName: string
) {
  const [stages, setStages] = useState<StageDraft[]>([])
  const [baseline, setBaseline] = useState<StageDraft[]>([])
  const [selected, setSelected] = useState(0)
  const nameRef = useRef(builtinName)
  nameRef.current = builtinName

  useEffect(() => {
    if (!overview) return
    const start = startingStages(overview, nameRef.current)
    setStages(start)
    setBaseline(start)
    setSelected((i) => Math.min(i, Math.max(0, start.length - 1)))
  }, [overview])

  const index = Math.min(selected, Math.max(0, stages.length - 1))
  const patch = (p: StagePatch) =>
    setStages((list) => list.map((s, i) => (i === index ? { ...s, ...p } : s)))

  return {
    stages,
    index,
    stage: stages[index] as StageDraft | undefined,
    dirty: !sameStages(stages, baseline),
    select: setSelected,
    patch,
    setKind: (kind: StageKind) =>
      setStages((list) =>
        list.map((s, i) => (i === index ? withKind(s, kind) : s))
      ),
    add: () => {
      setStages((list) => [...list, newStage(newName)])
      setSelected(stages.length)
    },
    move: (dir: -1 | 1) => {
      setStages((list) => moveStage(list, index, dir))
      setSelected(index + dir)
    },
    remove: () => {
      setStages((list) => list.filter((_, i) => i !== index))
      setSelected(Math.max(0, index - 1))
    },
    reset: () => setStages(baseline),
  }
}

export type WorkflowEditor = ReturnType<typeof useWorkflowEditor>
