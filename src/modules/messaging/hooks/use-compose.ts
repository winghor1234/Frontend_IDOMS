import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { dmy } from '@/modules/common/model/constants'
import {
  useChannelSettingsQuery,
  useCreateMessage,
  useEditMessage,
  useRecipientsQuery,
  useTemplatesQuery,
} from '../api/queries'
import {
  type ComposeState,
  composeProblems,
  fillSample,
  laoIsoDate,
  laoTime,
  sendAtOf,
  smsParts,
} from '../model/messaging.rules'
import type { Category, MessageDetail } from '../model/types'

const DRAFT_KEY = 'messaging.compose.draft'

const BLANK: ComposeState = {
  category: 'OBLIGATION',
  audience: 'DUE_SOON',
  companyIds: [],
  channels: ['SMS', 'EMAIL'],
  templateId: '',
  subject: '',
  body: '',
  when: 'now',
  date: '',
  time: '08:00',
}

/** A saved draft ("ບັນທຶກຮ່າງ") lives on this device only. */
function loadDraft(): ComposeState {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw
      ? { ...BLANK, ...(JSON.parse(raw) as Partial<ComposeState>) }
      : BLANK
  } catch {
    return BLANK
  }
}

const fromMessage = (m: MessageDetail): ComposeState => ({
  ...BLANK,
  category: m.category,
  audience: 'PICK',
  companyIds: m.company_id ? [m.company_id] : [],
  channels: [m.channel],
  subject: m.subject ?? '',
  body: m.body,
  when: 'later',
  date: laoIsoDate(m.scheduled_at),
  time: laoTime(m.scheduled_at),
})

/** "ສ້າງການແຈ້ງເຕືອນ" (or edit a scheduled one): form state, checks, the confirm step and the send. */
export function useCompose(editing?: MessageDetail, picked?: string[]) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.compose',
  })
  const navigate = useNavigate()
  const [f, setF] = useState<ComposeState>(() =>
    editing
      ? fromMessage(editing)
      : picked?.length
        ? { ...BLANK, audience: 'PICK', companyIds: picked }
        : loadDraft()
  )
  const [tried, setTried] = useState(false)
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    if (editing) setF(fromMessage(editing))
  }, [editing])

  const templates = (useTemplatesQuery().data?.items ?? []).filter(
    (x) => x.is_active
  )
  const settings = useChannelSettingsQuery().data
  const preview = useRecipientsQuery(
    { audience: f.audience },
    !editing && f.audience !== 'PICK'
  )
  const recipients = editing
    ? 1
    : f.audience === 'PICK'
      ? f.companyIds.length
      : (preview.data?.total ?? 0)
  const today = laoIsoDate(new Date().toISOString())
  const problems = composeProblems(f, recipients, today)
  const off = settings
    ? f.channels.filter(
        (c) => !(c === 'SMS' ? settings.sms.enabled : settings.email.enabled)
      )
    : []
  const create = useCreateMessage()
  const edit = useEditMessage()

  const set = (patch: Partial<ComposeState>) =>
    setF((cur) => ({ ...cur, ...patch }))
  const pickTemplate = (id: string) => {
    const tpl = templates.find((x) => x.id === id)
    set(
      tpl
        ? {
            templateId: id,
            category: tpl.category,
            subject: tpl.subject ?? '',
            body: tpl.body,
          }
        : { templateId: '' }
    )
  }
  const toggleCompany = (id: string) =>
    set({
      companyIds: f.companyIds.includes(id)
        ? f.companyIds.filter((x) => x !== id)
        : [...f.companyIds, id],
    })

  const whenText =
    f.when === 'now' ? k('whenNow') : `${f.date ? dmy(f.date) : '—'} ${f.time}`
  const smsTotal = f.channels.includes('SMS')
    ? recipients * smsParts(fillSample(f.body))
    : 0

  const saveDraft = () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(f))
    toast.success(k('draftSaved'))
  }

  const askSend = () => {
    setTried(true)
    if (!problems.length) setConfirming(true)
  }

  async function send() {
    try {
      if (editing) {
        await edit.mutateAsync({
          id: editing.id,
          input: { subject: f.subject, body: f.body, send_at: sendAtOf(f) },
        })
        toast.success(
          f.when === 'now'
            ? k('queued', { count: 1 })
            : k('scheduled', { when: whenText })
        )
        navigate({
          to: '/messaging/history/$messageId',
          params: { messageId: editing.id },
        })
        return
      }
      const r = await create.mutateAsync({
        category: f.category as Category,
        audience: f.audience,
        company_ids: f.audience === 'PICK' ? f.companyIds : [],
        channels: f.channels,
        template_id: f.templateId || null,
        subject: f.channels.includes('EMAIL') ? f.subject : '',
        body: f.body,
        send_at: sendAtOf(f),
      })
      localStorage.removeItem(DRAFT_KEY)
      toast.success(
        r.scheduled_at
          ? k('scheduled', { when: whenText })
          : k('queued', { count: r.created })
      )
      navigate({
        to: '/messaging/history',
        search: r.scheduled_at ? { tab: 'scheduled' } : {},
      })
    } catch (e) {
      setConfirming(false)
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return {
    f,
    set,
    pickTemplate,
    toggleCompany,
    templates,
    settings,
    recipients,
    problems: tried ? problems : [],
    off,
    whenText,
    smsTotal,
    saveDraft,
    askSend,
    confirming,
    closeConfirm: () => setConfirming(false),
    send,
    busy: create.isPending || edit.isPending,
    today,
  }
}
