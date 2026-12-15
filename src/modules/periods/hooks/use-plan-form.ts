import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { todayIso } from '@/modules/common/model/constants'
import { SECTORS } from '@/modules/projects/model/types'
import { usePeriodWrite } from '../api/queries'
import {
  blankPlan,
  type PlanForm,
  planFormOf,
  planPayload,
  planProblems,
} from '../model/period.rules'
import type { PlanView } from '../model/types'

/** Toggle one value in or out of a list (the multi-choice pills). */
export const toggle = <T>(list: readonly T[], v: T): T[] =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v]

/**
 * State and saving of the plan form. A new plan starts in the current year for every sector;
 * an existing one from its saved values. Saving opens the plan's first period.
 */
export function usePlanForm(plan?: PlanView) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.form',
  })
  const navigate = useNavigate()
  const write = usePeriodWrite()
  const [initial] = useState<PlanForm>(() =>
    plan ? planFormOf(plan) : blankPlan(Number(todayIso().slice(0, 4)), SECTORS)
  )
  const [form, setForm] = useState(initial)
  const set = (patch: Partial<PlanForm>) => setForm((f) => ({ ...f, ...patch }))

  const save = (publish: boolean) => {
    const body = planPayload(form, publish)
    write.mutate(
      plan
        ? { kind: 'update', planId: plan.id, body }
        : { kind: 'create', body },
      {
        onSuccess: ({ period_id }) => {
          toast.success(
            k(
              publish && plan?.status !== 'ACTIVE'
                ? 'published'
                : plan
                  ? 'saved'
                  : 'savedDraft'
            )
          )
          navigate({
            to: '/periods/$periodId',
            params: { periodId: period_id },
          })
        },
        onError: (e) =>
          toast.error(errorText(e, t('modules.common.loadError'))),
      }
    )
  }

  return {
    form,
    set,
    problems: planProblems(form),
    dirty: JSON.stringify(form) !== JSON.stringify(initial),
    /** An active plan keeps its year and cycle (they define its periods). */
    active: plan?.status === 'ACTIVE',
    isNew: !plan,
    save,
    saving: write.isPending,
  }
}

export type PlanFormState = ReturnType<typeof usePlanForm>
