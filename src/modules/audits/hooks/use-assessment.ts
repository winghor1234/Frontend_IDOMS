import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { auditsApi } from '../api/client'
import { useAuditWrite } from '../api/queries'
import { assessProblem, liveResult } from '../model/audit.rules'
import type { AuditDetail, AuditMark, MarkPayload } from '../model/types'

type Marks = Record<string, { result: AuditMark | null; note: string }>

/** The assess page: marks + notes kept locally, the live score, save as draft and send. */
export function useAssessment(a: AuditDetail) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.assess',
  })
  const navigate = useNavigate()
  const [marks, setMarks] = useState<Marks>(() =>
    Object.fromEntries(
      a.items.map((i) => [i.id, { result: i.result, note: i.note ?? '' }])
    )
  )
  const [tried, setTried] = useState(false)
  const items = a.items.map((i) => ({ ...i, ...marks[i.id] }))
  const live = liveResult(items, a.thresholds)
  const problem = assessProblem(items)
  const payload = (): MarkPayload[] =>
    items.map((i) => ({
      item_id: i.id,
      result: i.result,
      note: i.note.trim() || null,
    }))
  const draft = useAuditWrite(() => auditsApi.saveMarks(a.id, payload()))
  const send = useAuditWrite(() => auditsApi.submit(a.id, payload()))

  const patch = (id: string, p: Partial<Marks[string]>) =>
    setMarks((m) => ({
      ...m,
      [id]: { ...(m[id] ?? { result: null, note: '' }), ...p },
    }))

  const saveDraft = async () => {
    try {
      await draft.mutateAsync(undefined)
      toast.success(k('draftToast'))
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const submit = async () => {
    try {
      await send.mutateAsync(undefined)
      navigate({
        to: '/audits/$auditId',
        params: { auditId: a.id },
        search: { done: 'submitted' },
      })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return {
    items,
    live,
    problem,
    tried,
    /** Opens the confirm step, or shows what is missing. */
    ask: () => {
      setTried(true)
      return problem === null
    },
    setMark: (id: string, result: AuditMark) => patch(id, { result }),
    setNote: (id: string, note: string) => patch(id, { note }),
    findingsToOpen: live.count('PARTIAL') + live.count('FAIL'),
    saveDraft,
    submit,
    busy: draft.isPending || send.isPending,
  }
}

export type Assessment = ReturnType<typeof useAssessment>
