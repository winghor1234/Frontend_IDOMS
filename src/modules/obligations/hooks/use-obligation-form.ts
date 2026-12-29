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
  cycleStartOk,
  formProblems,
  type OblFormValues,
} from '../model/form.rules'
import type { CycleStartPayload, ObligationDetail } from '../model/types'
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

const sentCycle = (c: CycleStartPayload): CycleStartPayload =>
  c.mode === 'CUSTOM' ? c : { mode: c.mode }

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
  // ວັນເລີ່ມນັບງວດ picked in the form; null = what the server proposes / saved.
  const [cycle, setCycle] = useState<CycleStartPayload | null>(null)
  // The server's terms for the business: its cycle type, amount and due date (set by a department
  // period when one covers the cycle) and, for its first obligation, the cycle start choice.
  const terms = useDefaultTerms(
    values.project_id || undefined,
    values.obligation_type_id || undefined,
    cycle
  ).data
  const offered = terms?.cycle_start ?? null
  const choice: CycleStartPayload | null =
    cycle ?? (offered && { mode: offered.mode, date: offered.date })

  // New: take every default. Edit: only the due date of a changed cycle start.
  useEffect(() => {
    if (!terms) return
    if (o) {
      if (cycle) setValues((v) => ({ ...v, due_date: terms.due_date }))
      return
    }
    setValues((v) => ({
      ...v,
      obligation_type_id: terms.obligation_type_id,
      due_date: terms.due_date,
      amount: terms.amount === '0' ? v.amount : terms.amount,
    }))
  }, [terms, o, cycle])

  const pickType = (id: string) => set({ obligation_type_id: id })

  const period =
    o && !(offered && cycle)
      ? { start: o.period_start, end: o.period_end }
      : terms && { start: terms.period_start, end: terms.period_end }
  const cycleOk = cycleStartOk(offered, choice)

  const save = useSaveObligation()
  const submit = useSubmitObligation()
  const problems = formProblems(values, evidence.items.length, today, cycleOk)

  async function persist(send: boolean) {
    try {
      const saved = await save.mutateAsync({
        id: o?.id,
        create: {
          ...values,
          cycle_start: offered && choice ? sentCycle(choice) : undefined,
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
    /** ວັນເລີ່ມນັບງວດ — offered for the business's first obligation only. */
    cycleStart:
      offered && choice
        ? { offered, choice, ok: cycleOk, pick: setCycle }
        : null,
    /** Cycles end the day the next begins; automatic ones stop at `stopDate`. */
    anchored: terms?.anchored ?? false,
    stopDate: terms?.stop_date ?? null,
    /** The department period that set the proposed due date, if any. */
    duePeriod: o ? null : (terms?.period ?? null),
    evidence,
    problems,
    canSaveDraft: canSaveDraft(values) && cycleOk,
    busy: save.isPending || submit.isPending,
    saveDraft: () => persist(false),
    saveAndSend: () => persist(true),
  }
}
