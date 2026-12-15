import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { todayIso } from '@/modules/common/model/constants'
import { useProjectQuery } from '@/modules/projects/api/queries'
import {
  useDefaultTerms,
  useObligationTypesQuery,
  useSaveObligation,
  useSubmitObligation,
} from '../api/queries'
import {
  canSaveDraft,
  formProblems,
  type OblFormValues,
} from '../model/form.rules'
import type { ObligationDetail } from '../model/types'
import { useEvidence } from './use-evidence'

const valuesOf = (o: ObligationDetail): OblFormValues => ({
  project_id: o.project.id,
  obligation_type_id: o.type.id,
  amount: o.amount === '0' ? '' : o.amount,
  due_date: o.due_date,
  note: o.note ?? '',
})

const EMPTY: OblFormValues = {
  project_id: '',
  obligation_type_id: '',
  amount: '',
  due_date: '',
  note: '',
}

/**
 * State of the obligation form (design `Obl` create / edit): the fields, defaults from the
 * business (section 5) on create, the evidence, and save / send for review.
 * `o` = the draft being edited; `projectId` = the business to start a new one with.
 */
export function useObligationForm(o?: ObligationDetail, projectId?: string) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const today = todayIso()
  const [values, setValues] = useState<OblFormValues>(() =>
    o ? valuesOf(o) : { ...EMPTY, project_id: projectId ?? '' }
  )
  const set = (patch: Partial<OblFormValues>) =>
    setValues((v) => ({ ...v, ...patch }))
  const types = useObligationTypesQuery().data?.items ?? []
  const type = types.find((x) => x.id === values.obligation_type_id)
  const project = useProjectQuery(
    o ? undefined : values.project_id || undefined
  ).data
  const evidence = useEvidence(o)
  // A new obligation starts from the server's terms for the business: its cycle type, amount
  // and due date (set by a department period when one covers the cycle).
  const terms = useDefaultTerms(
    o ? undefined : values.project_id || undefined,
    values.obligation_type_id || undefined
  ).data

  useEffect(() => {
    if (!terms) return
    setValues((v) => ({
      ...v,
      obligation_type_id: terms.obligation_type_id,
      due_date: terms.due_date,
      amount: terms.amount === '0' ? v.amount : terms.amount,
    }))
  }, [terms])

  const pickType = (id: string) => set({ obligation_type_id: id })

  const period = o
    ? { start: o.period_start, end: o.period_end }
    : terms && { start: terms.period_start, end: terms.period_end }

  const save = useSaveObligation()
  const submit = useSubmitObligation()
  const problems = formProblems(values, evidence.items.length, today)

  async function persist(send: boolean) {
    try {
      const saved = await save.mutateAsync({
        id: o?.id,
        create: {
          ...values,
          amount: Number(values.amount || 0),
          due_date: values.due_date || undefined,
          obligation_type_id: values.obligation_type_id || undefined,
          file_ids: o ? undefined : evidence.items.map((e) => e.fileId),
        },
      })
      if (send) await sendSaved(saved.id)
      else toast.success(t('modules.obligations.form.saved'))
      navigate({
        to: '/obligations/$obligationId',
        params: { obligationId: saved.id },
      })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  // The draft is saved either way; a failed send is reported on its detail page.
  async function sendSaved(id: string) {
    try {
      await submit.mutateAsync(id)
      toast.success(t('modules.obligations.form.sent'))
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return {
    business: o?.company.name ?? project?.company.name,
    values,
    set,
    pickType,
    types,
    type,
    period,
    /** The department period that set the proposed due date, if any. */
    duePeriod: o ? null : (terms?.period ?? null),
    evidence,
    problems,
    canSaveDraft: canSaveDraft(values),
    busy: save.isPending || submit.isPending,
    saveDraft: () => persist(false),
    saveAndSend: () => persist(true),
  }
}
