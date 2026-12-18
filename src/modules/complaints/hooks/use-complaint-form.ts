import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { filesApi } from '@/modules/common/api/files'
import { todayIso } from '@/modules/common/model/constants'
import { complaintsApi } from '../api/client'
import { useComplaintWrite } from '../api/queries'
import {
  addDays,
  type ComplaintFormValues,
  formProblems,
  SLA_DAYS,
} from '../model/complaint.rules'
import type {
  ComplaintBusiness,
  ComplaintCategory,
  ComplaintChannel,
  ComplaintDetail,
  ComplaintPayload,
  ComplaintPriority,
} from '../model/types'

const DRAFT_KEY = 'complaints.form.draft'

export interface ComplaintFormState
  extends Omit<ComplaintFormValues, 'project_id'> {
  channel: ComplaintChannel
  request: string
  place: string
  business: ComplaintBusiness | null
  /** Files already attached (edit) or uploaded in this form. */
  files: { id: string; name: string }[]
}

const blank = (): ComplaintFormState => ({
  is_anonymous: false,
  complainant_name: '',
  complainant_phone: '',
  complainant_email: '',
  channel: 'PHONE',
  title: '',
  category: '',
  priority: '',
  incident_date: '',
  description: '',
  request: '',
  place: '',
  business: null,
  unknown_business: false,
  files: [],
})

const fromComplaint = (c: ComplaintDetail): ComplaintFormState => ({
  is_anonymous: c.complainant.anonymous,
  complainant_name: c.complainant.name ?? '',
  complainant_phone: c.complainant.phone ?? '',
  complainant_email: c.complainant.email ?? '',
  channel: c.channel,
  title: c.title,
  category: c.category,
  priority: c.priority,
  incident_date: c.incident_date ?? '',
  description: c.description,
  request: c.request ?? '',
  place: c.place ?? '',
  business: c.business,
  unknown_business: !c.business,
  files: c.files.map((f) => ({ id: f.file_id, name: f.name ?? f.file_id })),
})

function readDraft(): ComplaintFormState | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw
      ? { ...blank(), ...(JSON.parse(raw) as Partial<ComplaintFormState>) }
      : null
  } catch {
    return null
  }
}

const orNull = (s: string) => s.trim() || null

/** "ບັນທຶກຄຳຮ້ອງ" / "ແກ້ໄຂ": values, what is missing, the due date preview, files and saving. */
export function useComplaintForm(editing?: ComplaintDetail) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.form',
  })
  const navigate = useNavigate()
  const [f, setF] = useState<ComplaintFormState>(() =>
    editing ? fromComplaint(editing) : (readDraft() ?? blank())
  )
  const [uploading, setUploading] = useState(false)
  const write = useComplaintWrite((body: ComplaintPayload) =>
    editing
      ? complaintsApi.update(editing.id, body)
      : complaintsApi.create(body)
  )
  const today = todayIso()
  const problems = formProblems(
    { ...f, project_id: f.business?.project_id ?? '' },
    today
  )
  const set = <K extends keyof ComplaintFormState>(
    key: K,
    value: ComplaintFormState[K]
  ) => setF((s) => ({ ...s, [key]: value }))
  const received = editing?.received_date ?? today
  const due = f.priority
    ? addDays(received, SLA_DAYS[f.priority as ComplaintPriority])
    : null

  const body = (): ComplaintPayload => ({
    is_anonymous: f.is_anonymous,
    complainant_name: orNull(f.complainant_name),
    complainant_phone: orNull(f.complainant_phone),
    complainant_email: orNull(f.complainant_email),
    channel: f.channel,
    title: f.title.trim(),
    category: f.category as ComplaintCategory,
    priority: f.priority as ComplaintPriority,
    incident_date: f.incident_date || null,
    description: f.description.trim(),
    request: orNull(f.request),
    place: orNull(f.place),
    project_id: f.business?.project_id ?? null,
    file_ids: f.files.map((x) => x.id),
  })

  const save = async () => {
    try {
      const c = await write.mutateAsync(body())
      if (editing) {
        toast.success(k('savedToast'))
        navigate({
          to: '/complaints/$complaintId',
          params: { complaintId: c.id },
        })
      } else {
        localStorage.removeItem(DRAFT_KEY)
        navigate({
          to: '/complaints/$complaintId',
          params: { complaintId: c.id },
          search: { done: 'created' },
        })
      }
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const upload = async (files: File[]) => {
    setUploading(true)
    try {
      for (const file of files) {
        const up = await filesApi.upload(file)
        setF((s) => ({
          ...s,
          files: [...s.files, { id: up.id, name: up.filename ?? file.name }],
        }))
      }
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    } finally {
      setUploading(false)
    }
  }

  /** Only files added in this form can be removed (attached ones stay on the record). */
  const known = new Set(editing?.files.map((x) => x.file_id) ?? [])

  return {
    f,
    set,
    today,
    received,
    due,
    problems,
    editing: Boolean(editing),
    code: editing?.code,
    busy: write.isPending,
    uploading,
    upload,
    removable: (id: string) => !known.has(id),
    removeFile: (id: string) =>
      set(
        'files',
        f.files.filter((x) => x.id !== id)
      ),
    pickBusiness: (b: ComplaintBusiness | null) =>
      setF((s) => ({
        ...s,
        business: b,
        unknown_business: b ? false : s.unknown_business,
      })),
    save,
    saveDraft: () => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(f))
      toast.success(k('draftToast'))
    },
  }
}

export type ComplaintForm = ReturnType<typeof useComplaintForm>
