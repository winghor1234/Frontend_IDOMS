import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { AlertTriangle, Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { Field, SimpleSelect } from '@/modules/common/components/field'
import { Pills } from '@/modules/common/components/pills'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Switch } from '@/shared/components/ui/switch'
import { messagingApi } from '../api/client'
import { useSaveTemplate, useTemplateQuery } from '../api/queries'
import { MessageBodyField } from '../components/message-body-field'
import { EmailPreview, SmsPreview } from '../components/message-preview'
import { Panel } from '../components/panel'
import {
  CATEGORIES,
  type Channel,
  type Template,
  type TemplateInput,
} from '../model/types'

const BLANK: TemplateInput = {
  name: '',
  category: 'OBLIGATION',
  subject: '',
  body: '',
  is_active: true,
}

const inputOf = (t: Template): TemplateInput => ({
  name: t.name,
  category: t.category,
  subject: t.subject ?? '',
  body: t.body,
  is_active: t.is_active,
})

export function TemplateNewPage() {
  return <TemplateForm />
}

export function TemplateEditPage() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.templateForm',
  })
  const { templateId } = useParams({
    from: '/_app/messaging/templates/$templateId',
  })
  const query = useTemplateQuery(templateId)
  if (query.isLoading) return <LoadingState />
  if (!query.data) return <EmptyState title={k('notFound')} />
  return <TemplateForm template={query.data} />
}

/** ແມ່ແບບ: name, category, subject (= email), text with variables, active; previews and a test send. */
function TemplateForm({ template }: { template?: Template }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const canManage = useCan('messaging.manage')
  const navigate = useNavigate()
  const save = useSaveTemplate()
  const [f, setF] = useState<TemplateInput>(
    template ? inputOf(template) : BLANK
  )
  const [preview, setPreview] = useState<Channel>('SMS')
  const [tried, setTried] = useState(false)
  const [testing, setTesting] = useState(false)
  useEffect(() => {
    if (template) setF(inputOf(template))
  }, [template])
  const set = (patch: Partial<TemplateInput>) =>
    setF((cur) => ({ ...cur, ...patch }))
  const valid = !!f.name.trim() && !!f.body.trim()
  const title = !canManage
    ? k('templateForm.viewTitle')
    : template
      ? k('templateForm.editTitle')
      : k('templateForm.createTitle')
  const fail = (e: unknown) =>
    toast.error(errorText(e, t('modules.common.loadError')))

  async function submit() {
    setTried(true)
    if (!valid) return
    try {
      await save.mutateAsync({ id: template?.id, input: f })
      toast.success(k('templateForm.savedToast'))
      navigate({ to: '/messaging/templates' })
    } catch (e) {
      fail(e)
    }
  }

  async function test() {
    setTesting(true)
    try {
      const r = await messagingApi.testTemplate({
        channel: preview,
        subject: f.subject,
        body: f.body,
      })
      toast.success(
        k('templateForm.tested', { channel: k(`channel.${preview}`), to: r.to })
      )
    } catch (e) {
      fail(e)
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-5 pb-24">
      <DetailTitle
        listTo="/messaging/templates"
        listLabel={k('templates.title')}
        current={template?.name ?? k('templateForm.createTitle')}
        backLabel={t('modules.common.back')}
        title={title}
        sub={k('templateForm.hint')}
      />
      {!canManage && (
        <Banner tone="info" icon={Lock}>
          {k('readOnlyManage')}
        </Banner>
      )}
      {tried && !valid && (
        <Banner tone="bad" icon={AlertTriangle}>
          {k('templateForm.required')}
        </Banner>
      )}
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Panel title={title}>
          <fieldset
            disabled={!canManage}
            className="m-0 grid gap-4 border-0 p-0"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`${k('templateForm.name')} *`} htmlFor="tpl-name">
                <Input
                  id="tpl-name"
                  value={f.name}
                  maxLength={120}
                  aria-invalid={tried && !f.name.trim()}
                  onChange={(e) => set({ name: e.target.value })}
                />
              </Field>
              <Field label={k('templateForm.category')}>
                <SimpleSelect
                  value={f.category}
                  onChange={(category) => set({ category })}
                  options={CATEGORIES.map((c) => ({
                    value: c,
                    label: k(`category.${c}`),
                  }))}
                />
              </Field>
            </div>
            <Field label={k('templateForm.subject')} htmlFor="tpl-subject">
              <Input
                id="tpl-subject"
                value={f.subject}
                maxLength={200}
                onChange={(e) => set({ subject: e.target.value })}
              />
              <small className="text-muted-foreground">
                {k('templateForm.subjectHint')}
              </small>
            </Field>
            <MessageBodyField
              id="tpl-body"
              value={f.body}
              onChange={(body) => set({ body })}
              sms={preview === 'SMS'}
              invalid={tried && !f.body.trim()}
              disabled={!canManage}
            />
            <Label className="flex items-center gap-2 font-normal">
              <Switch
                checked={f.is_active}
                onCheckedChange={(is_active) => set({ is_active })}
              />
              {k('templateForm.active')}
            </Label>
          </fieldset>
        </Panel>
        <div className="space-y-3 lg:sticky lg:top-4 lg:self-start">
          <Pills
            label={k('templateForm.phone')}
            value={preview}
            onChange={setPreview}
            options={[
              { value: 'SMS', label: k('channel.SMS') },
              { value: 'EMAIL', label: k('channel.EMAIL') },
            ]}
          />
          {preview === 'SMS' ? (
            <SmsPreview body={f.body} sender="OTS-GOV" />
          ) : (
            <EmailPreview
              subject={f.subject}
              body={f.body}
              from={k('templateForm.emailTo')}
              footer={k('templateForm.footer')}
            />
          )}
        </div>
      </div>
      {canManage && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-6 py-3 backdrop-blur md:left-(--sidebar-width)">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
            <span className="mr-auto text-muted-foreground text-sm">
              {k('templateForm.note')}
            </span>
            <Button asChild variant="ghost">
              <Link to="/messaging/templates">
                {t('modules.common.cancel')}
              </Link>
            </Button>
            <Button
              variant="outline"
              disabled={testing || !f.body.trim()}
              onClick={test}
            >
              {k('templateForm.test')}
            </Button>
            <Button disabled={save.isPending} onClick={submit}>
              {k('templateForm.save')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
