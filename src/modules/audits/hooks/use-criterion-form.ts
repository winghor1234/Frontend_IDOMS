import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { SECTORS, type Sector } from '@/modules/projects/model/types'
import { auditsApi } from '../api/client'
import { useCriteriaWrite } from '../api/queries'
import {
  criterionProblems,
  weightAfterSave,
  weightInRange,
} from '../model/audit.rules'
import type {
  AuditCategory,
  CriteriaLibrary,
  Criterion,
  CriterionPayload,
} from '../model/types'

export interface CriterionFormState {
  name: string
  category: AuditCategory | ''
  weight: string
  pass_if: string
  partial_if: string
  evidence_hint: string
  is_mandatory: boolean
  /** Empty = every sector. */
  sectors: Sector[]
}

const fromCriterion = (c?: Criterion): CriterionFormState => ({
  name: c?.name ?? '',
  category: c?.category ?? '',
  weight: c ? String(c.weight) : '',
  pass_if: c?.pass_if ?? '',
  partial_if: c?.partial_if ?? '',
  evidence_hint: c?.evidence_hint ?? '',
  is_mandatory: c?.is_mandatory ?? false,
  sectors: c?.sectors ?? [],
})

/** "ເພີ່ມເກນ / ແກ້ໄຂເກນ": values, problems, the weight total after saving, save. */
export function useCriterionForm(lib: CriteriaLibrary, editing?: Criterion) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.criterionForm',
  })
  const navigate = useNavigate()
  const [f, setF] = useState(() => fromCriterion(editing))
  const write = useCriteriaWrite((body: CriterionPayload) =>
    editing
      ? auditsApi.updateCriterion(editing.id, body)
      : auditsApi.createCriterion(body)
  )
  const set = <K extends keyof CriterionFormState>(
    key: K,
    value: CriterionFormState[K]
  ) => setF((s) => ({ ...s, [key]: value }))
  const after = weightAfterSave(
    lib.weight_total,
    editing,
    Number(f.weight) || 0
  )
  const save = async () => {
    try {
      const saved = await write.mutateAsync({
        name: f.name.trim(),
        category: f.category as AuditCategory,
        weight: Number(f.weight),
        pass_if: f.pass_if.trim(),
        partial_if: f.partial_if.trim() || null,
        evidence_hint: f.evidence_hint.trim() || null,
        is_mandatory: f.is_mandatory,
        sectors: f.sectors,
      })
      const code = editing?.code ?? saved.items.at(-1)?.code ?? ''
      toast.success(k('savedToast', { code }))
      navigate({ to: '/audits/criteria' })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }
  return {
    f,
    set,
    /** A sector is on when the list is empty (all) or names it. */
    sectorOn: (s: Sector) => f.sectors.length === 0 || f.sectors.includes(s),
    /** Toggle one sector; at least one stays on, and all on is stored as "every sector". */
    toggleSector: (s: Sector) => {
      const on = f.sectors.length ? f.sectors : [...SECTORS]
      const next = on.includes(s) ? on.filter((x) => x !== s) : [...on, s]
      if (next.length)
        set('sectors', next.length === SECTORS.length ? [] : next)
    },
    problems: criterionProblems(f),
    weightBad: f.weight !== '' && !weightInRange(f.weight),
    after,
    busy: write.isPending,
    save,
  }
}

export type CriterionForm = ReturnType<typeof useCriterionForm>
