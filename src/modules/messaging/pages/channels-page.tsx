import { Lock, Mail, MessageSquare } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { Field, SimpleSelect } from '@/modules/common/components/field'
import { Chip } from '@/modules/common/components/status-chip'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Switch } from '@/shared/components/ui/switch'
import { messagingApi } from '../api/client'
import { useChannelSettingsQuery, useSaveChannelSettings } from '../api/queries'
import { MessagingNav } from '../components/messaging-nav'
import { Panel } from '../components/panel'
import { type Channel, type ChannelSettings, SMS_WINDOWS } from '../model/types'

const SENDER_RE = /^[A-Za-z0-9][A-Za-z0-9 -]{0,10}$/

/** ການແຈ້ງເຕືອນ ▸ ຊ່ອງທາງການສົ່ງ: SMS gateway and email; secrets stay on the server (read-only here). */
export function ChannelsPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const canManage = useCan('messaging.manage')
  const query = useChannelSettingsQuery()
  const save = useSaveChannelSettings()
  const [f, setF] = useState<ChannelSettings | null>(null)
  const [testTo, setTestTo] = useState<Record<Channel, string>>({
    SMS: '',
    EMAIL: '',
  })
  const [testing, setTesting] = useState<Channel | null>(null)
  const v = query.data
  useEffect(() => {
    if (v) setF({ sms: v.sms, email: v.email })
  }, [v])

  if (query.isLoading || !v || !f) return <LoadingState />
  const dirty =
    JSON.stringify(f) !== JSON.stringify({ sms: v.sms, email: v.email })
  const senderOk = SENDER_RE.test(f.sms.sender_id)
  const fail = (e: unknown) =>
    toast.error(errorText(e, t('modules.common.loadError')))
  const sms = (patch: Partial<ChannelSettings['sms']>) =>
    setF({ ...f, sms: { ...f.sms, ...patch } })
  const email = (patch: Partial<ChannelSettings['email']>) =>
    setF({ ...f, email: { ...f.email, ...patch } })

  const smsState = !f.sms.enabled
    ? 'off'
    : v.server.sms_configured
      ? 'connected'
      : 'notConnected'
  const mailState = f.email.enabled ? 'connected' : 'off'
  const tone = (s: string) =>
    s === 'connected' ? 'ok' : s === 'off' ? 'muted' : 'warn'

  async function test(channel: Channel) {
    setTesting(channel)
    try {
      await messagingApi.testChannel(channel, testTo[channel])
      toast.success(k('channels.testOk'))
    } catch (e) {
      fail(e)
    } finally {
      setTesting(null)
    }
  }

  const testRow = (channel: Channel) => (
    <Field
      label={k(channel === 'SMS' ? 'channels.testPhone' : 'channels.testMail')}
      htmlFor={`test-${channel}`}
    >
      <div className="flex gap-2">
        <Input
          id={`test-${channel}`}
          value={testTo[channel]}
          onChange={(e) => setTestTo({ ...testTo, [channel]: e.target.value })}
          placeholder={channel === 'SMS' ? '020 5555 1234' : 'name@example.la'}
        />
        <Button
          variant="outline"
          disabled={!testTo[channel].trim() || testing === channel || dirty}
          onClick={() => test(channel)}
        >
          {k('channels.test')}
        </Button>
      </div>
    </Field>
  )

  const readOnly = (label: string, value: string, hint?: string) => (
    <Field label={label}>
      <Input value={value} disabled />
      {hint && <small className="text-muted-foreground">{hint}</small>}
    </Field>
  )

  return (
    <div className="space-y-5 pb-24">
      <PageHeader
        title={k('channels.title')}
        description={k('channels.description')}
      />
      <MessagingNav />
      {!canManage && (
        <Banner tone="info" icon={Lock}>
          {k('readOnlyManage')}
        </Banner>
      )}
      <fieldset
        disabled={!canManage}
        className="m-0 grid gap-4 border-0 p-0 lg:grid-cols-2"
      >
        <Panel
          title={k('channels.sms')}
          aside={
            <Chip tone={tone(smsState)} icon={MessageSquare}>
              {k(`channels.${smsState}`)}
            </Chip>
          }
        >
          <div className="grid gap-4">
            <Label className="flex items-center gap-2 font-normal">
              <Switch
                checked={f.sms.enabled}
                onCheckedChange={(enabled) => sms({ enabled })}
              />
              {k('channels.smsOn')}
            </Label>
            {readOnly(
              k('channels.provider'),
              v.server.sms_provider === 'log'
                ? k('channels.providerLog')
                : v.server.sms_configured
                  ? v.server.sms_provider
                  : k('channels.providerNone')
            )}
            <Field label={k('channels.senderId')} htmlFor="sms-sender">
              <Input
                id="sms-sender"
                value={f.sms.sender_id}
                maxLength={11}
                aria-invalid={!senderOk}
                onChange={(e) => sms({ sender_id: e.target.value })}
              />
              <small
                className={
                  senderOk ? 'text-muted-foreground' : 'text-destructive'
                }
              >
                {k('channels.senderIdHint')}
              </small>
            </Field>
            {readOnly(
              k('channels.apiKey'),
              k(
                v.server.sms_api_key_set
                  ? 'channels.apiKeySet'
                  : 'channels.apiKeyUnset'
              ),
              k('channels.apiKeyHint')
            )}
            <div className="grid grid-cols-2 gap-4">
              <Field label={k('channels.limit')} htmlFor="sms-limit">
                <Input
                  id="sms-limit"
                  inputMode="numeric"
                  value={String(f.sms.daily_limit)}
                  onChange={(e) =>
                    sms({
                      daily_limit:
                        Number(e.target.value.replace(/\D/g, '')) || 0,
                    })
                  }
                />
              </Field>
              <Field label={k('channels.window')}>
                <SimpleSelect
                  value={f.sms.window}
                  onChange={(window) => sms({ window })}
                  options={SMS_WINDOWS.map((w) => ({
                    value: w,
                    label: k(`channels.windowOpt.${w}`),
                  }))}
                />
              </Field>
            </div>
            {canManage && testRow('SMS')}
          </div>
        </Panel>
        <Panel
          title={k('channels.email')}
          aside={
            <Chip tone={tone(mailState)} icon={Mail}>
              {k(`channels.${mailState}`)}
            </Chip>
          }
        >
          <div className="grid gap-4">
            <Label className="flex items-center gap-2 font-normal">
              <Switch
                checked={f.email.enabled}
                onCheckedChange={(enabled) => email({ enabled })}
              />
              {k('channels.mailOn')}
            </Label>
            <div className="grid grid-cols-[2fr_1fr] gap-4">
              {readOnly(
                k('channels.host'),
                v.server.smtp_host ??
                  k('channels.mailProvider', { name: v.server.mail_provider }),
                k('channels.serverSide')
              )}
              {readOnly(k('channels.port'), String(v.server.smtp_port))}
            </div>
            <Field label={k('channels.fromName')} htmlFor="mail-from-name">
              <Input
                id="mail-from-name"
                value={f.email.from_name}
                maxLength={120}
                onChange={(e) => email({ from_name: e.target.value })}
              />
            </Field>
            {readOnly(
              k('channels.fromEmail'),
              v.server.from_email ?? '—',
              k('channels.serverSide')
            )}
            {readOnly(
              k('channels.password'),
              v.server.smtp_password_set ? '••••••••' : '—',
              k('channels.passwordHint')
            )}
            {canManage && testRow('EMAIL')}
          </div>
        </Panel>
      </fieldset>
      {canManage && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-6 py-3 backdrop-blur md:left-(--sidebar-width)">
          <div className="mx-auto flex max-w-6xl items-center gap-2">
            <span className="mr-auto text-muted-foreground text-sm">
              {k(dirty ? 'channels.dirty' : 'channels.clean')}
            </span>
            <Button
              disabled={
                !dirty ||
                !senderOk ||
                f.sms.daily_limit < 1 ||
                !f.email.from_name.trim() ||
                save.isPending
              }
              onClick={() =>
                save
                  .mutateAsync(f)
                  .then(() => toast.success(k('channels.savedToast')), fail)
              }
            >
              {k('channels.save')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
