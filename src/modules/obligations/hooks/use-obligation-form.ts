import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { todayIso } from '@/modules/common/model/constants'
import { useProjectQuery } from '@/modules/projects/api/queries'
import {
  useObligationTypesQuery,
  useSaveObligation,
  useSubmitObligation,
} from '../api/queries'
import {
  canSaveDraft,
  currentCycle,
  cycleAmount,
  defaultType,
  formProblems,
  type OblFormValues,
} from '../model/form.rules'
import type { ObligationDetail, ObligationType } from '../model/types'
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

  // A new obligation starts from the business's own terms: its cycle type and amount.
  useEffect(() => {
    if (!project || !types.length) return
    const x = defaultType(types, project.schedule?.frequency)
    if (!x) return
    setValues((v) => ({
      ...v,
      ...termsOf(x, today),
      amount: project.schedule
        ? String(cycleAmount(project.schedule.amount, x.frequency))
        : v.amount,
    }))
  }, [project, types, today])

  const pickType = (id: string) => {
    const x = types.find((tp) => tp.id === id)
    if (x) set(o ? { obligation_type_id: id } : termsOf(x, today))
  }

  const period = o
    ? { start: o.period_start, end: o.period_end }
    : type && currentCycle(today, type.frequency, type.default_due_day)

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
    evidence,
    problems,
    canSaveDraft: canSaveDraft(values),
    busy: save.isPending || submit.isPending,
    saveDraft: () => persist(false),
    saveAndSend: () => persist(true),
  }
}

/** Type + its cycle's due date (the period itself is set by the server). */
function termsOf(x: ObligationType, today: string) {
  return {
    obligation_type_id: x.id,
    due_date: currentCycle(today, x.frequency, x.default_due_day).due,
  }
}
