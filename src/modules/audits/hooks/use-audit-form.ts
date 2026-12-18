import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { errorText } from '@/modules/common/api/errors'
import { todayIso } from '@/modules/common/model/constants'
import { auditsApi } from '../api/client'
import { useAuditOptions, useAuditWrite, useCriteria } from '../api/queries'
import { auditFormProblems, weightOf } from '../model/audit.rules'
import {
  AUDIT_CATEGORIES,
  type AuditCategory,
  type AuditDetail,
  type AuditNewSearch,
  type AuditPayload,
  type AuditType,
} from '../model/types'

const DRAFT_KEY = 'audits.form.draft'

export interface AuditFormState {
  project_id: string
  project_label: string
  type: AuditType | ''
  year: number
  visit_date: string
  due_date: string
  lead_id: string
  member_ids: string[]
  categories: AuditCategory[]
  note: string
  notify_business: boolean
}

const blank = (): AuditFormState => ({
  project_id: '',
  project_label: '',
  type: '',
  year: new Date().getFullYear(),
  visit_date: '',
  due_date: '',
  lead_id: '',
  member_ids: [],
  categories: [...AUDIT_CATEGORIES],
  note: '',
  notify_business: true,
})

const fromAudit = (a: AuditDetail): AuditFormState => ({
  project_id: a.business.project_id,
  project_label: a.business.name,
  type: a.type,
  year: a.year,
  visit_date: a.visit_date,
  due_date: a.due_date ?? '',
  lead_id: a.lead?.id ?? '',
  member_ids: a.members.map((m) => m.id),
  categories: a.categories,
  note: a.note ?? '',
  notify_business: a.notify_business,
})

/** A complaint opens a follow-up audit on its business. */
const fromPrefill = (p: AuditNewSearch): AuditFormState => ({
  ...blank(),
  project_id: p.project ?? '',
  project_label: p.label ?? '',
  type: p.type ?? '',
})

function readDraft(): AuditFormState | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw
      ? { ...blank(), ...(JSON.parse(raw) as Partial<AuditFormState>) }
      : null
  } catch {
    return null
  }
}

/** "ເປີດການກວດສອບ" / "ແກ້ໄຂ": values, pickers, what is missing, the scope summary and saving. */
export function useAuditForm(editing?: AuditDetail, prefill?: AuditNewSearch) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.form',
  })
  const navigate = useNavigate()
  const [f, setF] = useState<AuditFormState>(() =>
    editing
      ? fromAudit(editing)
      : prefill?.project
        ? fromPrefill(prefill)
        : (readDraft() ?? blank())
  )
  const [q, setQ] = useState('')
  const options = useAuditOptions(useDebounce(q, 300))
  const criteria = useCriteria().data
  const write = useAuditWrite((body: AuditPayload) =>
    editing ? auditsApi.update(editing.id, body) : auditsApi.create(body)
  )

  const set = <K extends keyof AuditFormState>(
    key: K,
    value: AuditFormState[K]
  ) => setF((s) => ({ ...s, [key]: value }))
  const toggle = <T>(list: T[], v: T) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
  const scoped = (criteria?.items ?? []).filter(
    (c) => c.is_active && f.categories.includes(c.category)
  )
  const problems = auditFormProblems(f, todayIso(), Boolean(editing))
  const auditors = options.data?.auditors ?? []
  const project = options.data?.projects.find((p) => p.id === f.project_id)

  const body = (): AuditPayload => ({
    project_id: f.project_id,
    type: f.type as AuditType,
    year: f.year,
    visit_date: f.visit_date,
    due_date: f.due_date || null,
    lead_id: f.lead_id,
    member_ids: f.member_ids.filter((m) => m !== f.lead_id),
    categories: f.categories,
    note: f.note.trim() || null,
    notify_business: f.notify_business,
  })

  const save = async () => {
    try {
      const a = await write.mutateAsync(body())
      if (editing) {
        toast.success(k('savedToast'))
        navigate({ to: '/audits/$auditId', params: { auditId: a.id } })
      } else {
        localStorage.removeItem(DRAFT_KEY)
        navigate({
          to: '/audits/$auditId',
          params: { auditId: a.id },
          search: { done: 'created' },
        })
      }
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const saveDraft = () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(f))
    toast.success(k('draftToast'))
  }

  return {
    f,
    set,
    q,
    setQ,
    projects: options.data?.projects ?? [],
    project,
    pickProject: (id: string, label: string) =>
      setF((s) => ({ ...s, project_id: id, project_label: label })),
    auditors,
    leadName: auditors.find((a) => a.id === f.lead_id)?.name ?? '',
    toggleMember: (id: string) => set('member_ids', toggle(f.member_ids, id)),
    toggleCategory: (c: AuditCategory) =>
      set('categories', toggle(f.categories, c)),
    scope: { count: scoped.length, weight: weightOf(scoped) },
    teamSize:
      (f.lead_id ? 1 : 0) + f.member_ids.filter((m) => m !== f.lead_id).length,
    problems,
    editing: Boolean(editing),
    busy: write.isPending,
    save,
    saveDraft,
  }
}

export type AuditForm = ReturnType<typeof useAuditForm>
