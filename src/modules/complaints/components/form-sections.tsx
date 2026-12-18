import { Building2, MessageCircle, Paperclip, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { FilePickButton } from '@/modules/common/components/file-pick-button'
import { FormSection } from '@/modules/common/components/form-section'
import { PillButton } from '@/modules/common/components/pills'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'
import { Switch } from '@/shared/components/ui/switch'
import { Textarea } from '@/shared/components/ui/textarea'
import type { ComplaintForm } from '../hooks/use-complaint-form'
import { SLA_DAYS } from '../model/complaint.rules'
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_CHANNELS,
  COMPLAINT_PRIORITIES,
  type ComplaintPriority,
} from '../model/types'
import { BusinessSearch } from './business-search'
import { FieldError } from './form-dialog'

type Props = { form: ComplaintForm; tried: boolean }

const useK = () =>
  useTranslation(undefined, { keyPrefix: 'modules.complaints' }).t
const req = (label: string) => `${label} *`

/** 1. ຜູ້ຮ້ອງ — anonymous switch, name, phone, email, channel. */
export function ComplainantSection({ form, tried }: Props) {
  const k = useK()
  const { f, set } = form
  const named = !f.is_anonymous
  return (
    <FormSection n={1} icon={User} title={k('form.s1')} hint={k('form.s1Hint')}>
      <div className="space-y-4">
        <label
          htmlFor="c-anon"
          className="flex items-center justify-between gap-4 rounded-md border p-3"
        >
          <span>
            <b className="block text-sm">{k('form.anonymous')}</b>
            <small className="text-muted-foreground">
              {k('form.anonymousHint')}
            </small>
          </span>
          <Switch
            id="c-anon"
            checked={f.is_anonymous}
            onCheckedChange={(v) => set('is_anonymous', v)}
          />
        </label>
        <FormGrid>
          <Field
            label={named ? req(k('form.name')) : k('form.name')}
            htmlFor="c-name"
          >
            <Input
              id="c-name"
              value={f.complainant_name}
              aria-invalid={tried && named && !f.complainant_name.trim()}
              onChange={(e) => set('complainant_name', e.target.value)}
            />
          </Field>
          <Field label={k('form.phone')} htmlFor="c-phone">
            <Input
              id="c-phone"
              type="tel"
              placeholder="020 5555 5555"
              value={f.complainant_phone}
              aria-invalid={
                tried &&
                named &&
                !f.complainant_phone.trim() &&
                !f.complainant_email.trim()
              }
              onChange={(e) => set('complainant_phone', e.target.value)}
            />
          </Field>
          <Field label={k('form.email')} htmlFor="c-email">
            <Input
              id="c-email"
              type="email"
              value={f.complainant_email}
              onChange={(e) => set('complainant_email', e.target.value)}
            />
          </Field>
          <Field label={k('form.channel')} htmlFor="c-channel">
            <SimpleSelect
              id="c-channel"
              value={f.channel}
              onChange={(v) => set('channel', v)}
              options={COMPLAINT_CHANNELS.map((c) => ({
                value: c,
                label: k(`channel.${c}`),
              }))}
            />
          </Field>
        </FormGrid>
        <p className="m-0 text-muted-foreground text-sm">
          {k('form.contactHint')}
        </p>
      </div>
    </FormSection>
  )
}

/** 2. ເລື່ອງທີ່ຮ້ອງ — subject, type, date, priority (with its days), details, request, place. */
export function SubjectSection({ form, tried }: Props) {
  const k = useK()
  const { f, set, today } = form
  const future = Boolean(f.incident_date) && f.incident_date > today
  return (
    <FormSection
      n={2}
      icon={MessageCircle}
      title={k('form.s2')}
      hint={k('form.s2Hint')}
    >
      <FormGrid>
        <Field full label={req(k('form.title'))} htmlFor="c-title">
          <Input
            id="c-title"
            placeholder={k('form.titleHint')}
            value={f.title}
            aria-invalid={tried && !f.title.trim()}
            onChange={(e) => set('title', e.target.value)}
          />
        </Field>
        <Field label={req(k('form.category'))} htmlFor="c-category">
          <SimpleSelect
            id="c-category"
            value={f.category as (typeof COMPLAINT_CATEGORIES)[number] | ''}
            placeholder={k('form.pickCategory')}
            onChange={(v) => set('category', v)}
            options={COMPLAINT_CATEGORIES.map((c) => ({
              value: c,
              label: k(`category.${c}`),
            }))}
          />
        </Field>
        <Field label={k('form.incident')} htmlFor="c-incident">
          <Input
            id="c-incident"
            type="date"
            max={today}
            value={f.incident_date}
            aria-invalid={future}
            onChange={(e) => set('incident_date', e.target.value)}
          />
          {future && (
            <FieldError>
              {k('form.incidentFuture', { date: dmy(today) })}
            </FieldError>
          )}
        </Field>
        <Field full label={req(k('form.priority'))}>
          <div className="flex flex-wrap gap-2">
            {COMPLAINT_PRIORITIES.map((p) => (
              <PillButton
                key={p}
                pressed={f.priority === p}
                onClick={() => set('priority', p)}
              >
                {k(`priority.${p}`)}
              </PillButton>
            ))}
          </div>
          <small className="text-muted-foreground">
            {f.priority
              ? k('form.slaDays', {
                  n: SLA_DAYS[f.priority as ComplaintPriority],
                })
              : k('form.slaHint')}
          </small>
        </Field>
        <Field full label={req(k('form.details'))} htmlFor="c-desc">
          <Textarea
            id="c-desc"
            rows={4}
            value={f.description}
            aria-invalid={tried && !f.description.trim()}
            onChange={(e) => set('description', e.target.value)}
          />
        </Field>
        <Field full label={k('form.request')} htmlFor="c-request">
          <Input
            id="c-request"
            value={f.request}
            onChange={(e) => set('request', e.target.value)}
          />
        </Field>
        <Field full label={k('form.place')} htmlFor="c-place">
          <Input
            id="c-place"
            placeholder={k('form.placeHint')}
            value={f.place}
            onChange={(e) => set('place', e.target.value)}
          />
        </Field>
      </FormGrid>
    </FormSection>
  )
}

/** 3. ໜ່ວຍທຸລະກິດທີ່ຖືກຮ້ອງ — the chosen one, or search + "not known yet". */
export function BusinessSection({ form }: Props) {
  const k = useK()
  const { f, set, pickBusiness } = form
  return (
    <FormSection
      n={3}
      icon={Building2}
      title={k('form.s3')}
      hint={k('form.s3Hint')}
    >
      {f.business ? (
        <div className="flex items-center gap-3 rounded-md border px-3 py-2">
          <Building2 aria-hidden className="size-5 text-primary" />
          <span className="min-w-0 flex-1">
            <b className="block truncate text-sm">{f.business.name}</b>
            <small className="text-muted-foreground">
              TIN {f.business.tin}
              {f.business.province && ` · ${f.business.province}`}
            </small>
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => pickBusiness(null)}
          >
            {k('form.change')}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <BusinessSearch action={k('form.pick')} onPick={pickBusiness} />
          <label
            htmlFor="c-unknown"
            className="flex items-center gap-2 text-sm"
          >
            <Checkbox
              id="c-unknown"
              checked={f.unknown_business}
              onCheckedChange={(v) => set('unknown_business', v === true)}
            />
            {k('form.unknownBusiness')}
          </label>
        </div>
      )}
    </FormSection>
  )
}

/** 4. ໄຟລ໌ແນບ — uploaded at once; only new ones can be removed. */
export function FilesSection({ form }: Props) {
  const k = useK()
  const { f } = form
  return (
    <FormSection
      n={4}
      icon={Paperclip}
      title={k('form.s4')}
      hint={k('form.filesHint')}
    >
      <div className="space-y-2">
        {f.files.map((x) => (
          <div
            key={x.id}
            className="flex items-center gap-3 rounded-md border px-3 py-2 text-sm"
          >
            <Paperclip aria-hidden className="size-4 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{x.name}</span>
            {form.removable(x.id) && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => form.removeFile(x.id)}
              >
                {k('form.remove')}
              </Button>
            )}
          </div>
        ))}
        <FilePickButton
          label={k('form.pickFile')}
          busyLabel={k('form.pickFile')}
          busy={form.uploading}
          onFiles={form.upload}
        />
      </div>
    </FormSection>
  )
}
