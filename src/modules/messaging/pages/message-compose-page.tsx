import { Link, useParams, useSearch } from '@tanstack/react-router'
import { AlertTriangle, Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { Field, SimpleSelect } from '@/modules/common/components/field'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useMessageQuery } from '../api/queries'
import { ChoiceCard } from '../components/choice-card'
import { MessageBodyField } from '../components/message-body-field'
import { EmailPreview, SmsPreview } from '../components/message-preview'
import { Panel } from '../components/panel'
import { RecipientPicker } from '../components/recipient-picker'
import { useCompose } from '../hooks/use-compose'
import { toggleChannel } from '../model/messaging.rules'
import {
  AUDIENCES,
  CATEGORIES,
  CHANNELS,
  type MessageDetail,
} from '../model/types'

const FREE = '_free'

/** "ສ້າງການແຈ້ງເຕືອນ" (design `Ntf` create). */
export function MessageComposePage() {
  const { companies } = useSearch({ from: '/_app/messaging/new' })
  return <Compose picked={companies?.split(',')} />
}

/** "ແກ້ໄຂການແຈ້ງເຕືອນທີ່ຕັ້ງເວລາ": the same form for one scheduled message. */
export function MessageEditPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const { messageId } = useParams({
    from: '/_app/messaging/history/$messageId/edit',
  })
  const query = useMessageQuery(messageId)
  if (query.isLoading) return <LoadingState />
  if (!query.data) return <EmptyState title={k('detail.notFound')} />
  if (query.data.status !== 'SCHEDULED')
    return <EmptyState title={k('compose.notEditable')} />
  return <Compose editing={query.data} />
}

function Compose({
  editing,
  picked,
}: {
  editing?: MessageDetail
  /** Businesses chosen before opening the form (skips the saved draft). */
  picked?: string[]
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const canSend = useCan('messaging.send')
  const c = useCompose(editing, picked)
  const { f, set } = c
  const uses = (ch: 'SMS' | 'EMAIL') => f.channels.includes(ch)
  const channelsText =
    f.channels.map((ch) => k(`channel.${ch}`)).join(' + ') || '—'
  const sendLabel =
    f.when === 'now'
      ? k('compose.send')
      : editing
        ? k('compose.saveSchedule')
        : k('compose.schedule')

  return (
    <div className="space-y-5 pb-24">
      <DetailTitle
        listTo="/messaging"
        listLabel={k('crumb')}
        current={editing ? editing.code : k('compose.title')}
        backLabel={t('modules.common.back')}
        title={editing ? k('compose.editTitle') : k('compose.title')}
        sub={
          editing
            ? k('compose.editDescription', { code: editing.code })
            : k('compose.description')
        }
      />
      {!canSend && (
        <Banner tone="info" icon={Lock}>
          {k('readOnlySend')}
        </Banner>
      )}
      {c.problems.length > 0 && (
        <Banner tone="bad" icon={AlertTriangle}>
          {k('compose.missing', {
            list: c.problems.map((p) => k(`compose.problem.${p}`)).join(', '),
          })}
        </Banner>
      )}
      {c.off.map((ch) => (
        <Banner key={ch} tone="warn" icon={AlertTriangle}>
          {k('compose.channelOff', { channel: k(`channel.${ch}`) })}
        </Banner>
      ))}
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          <Panel title={k('compose.step1')}>
            <div className="grid gap-2 sm:grid-cols-3">
              {CATEGORIES.map((cat) => (
                <ChoiceCard
                  key={cat}
                  pressed={f.category === cat}
                  onClick={() => set({ category: cat })}
                  title={k(`category.${cat}`)}
                  text={k(`categoryDesc.${cat}`)}
                />
              ))}
            </div>
          </Panel>

          <Panel
            title={k('compose.step2')}
            aside={
              <b className="text-sm">
                {k('compose.recipientsCount', { count: c.recipients })}
              </b>
            }
          >
            {editing ? (
              <p className="m-0 text-sm">
                <b>{editing.recipient_name}</b> · {editing.address}
              </p>
            ) : (
              <div className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-4">
                  {AUDIENCES.map((a) => (
                    <ChoiceCard
                      key={a}
                      pressed={f.audience === a}
                      onClick={() => set({ audience: a })}
                      title={k(`compose.audience.${a}`)}
                    />
                  ))}
                </div>
                {f.audience === 'PICK' && (
                  <RecipientPicker
                    selected={f.companyIds}
                    onToggle={c.toggleCompany}
                  />
                )}
                <small className="block text-muted-foreground">
                  {k('compose.toPrimary')}
                  {(f.audience === 'DUE_SOON' || f.audience === 'OVERDUE') &&
                    ` · ${k('compose.perObligation')}`}
                </small>
              </div>
            )}
          </Panel>

          <Panel title={k('compose.step3')}>
            <div className="space-y-4">
              {!editing && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={`${k('compose.channels')} *`}>
                    <div className="grid grid-cols-2 gap-2">
                      {CHANNELS.map((ch) => (
                        <ChoiceCard
                          key={ch}
                          pressed={uses(ch)}
                          onClick={() =>
                            set({ channels: toggleChannel(f.channels, ch) })
                          }
                          title={k(`channel.${ch}`)}
                        />
                      ))}
                    </div>
                  </Field>
                  <Field label={k('compose.template')}>
                    <SimpleSelect
                      value={f.templateId || FREE}
                      onChange={(v) => c.pickTemplate(v === FREE ? '' : v)}
                      options={[
                        { value: FREE, label: k('compose.freeText') },
                        ...c.templates.map((x) => ({
                          value: x.id,
                          label: x.name,
                        })),
                      ]}
                    />
                  </Field>
                </div>
              )}
              {uses('EMAIL') && (
                <Field
                  label={`${k('compose.subject')} *`}
                  htmlFor="compose-subject"
                >
                  <Input
                    id="compose-subject"
                    value={f.subject}
                    maxLength={200}
                    aria-invalid={c.problems.includes('subject')}
                    onChange={(e) => set({ subject: e.target.value })}
                  />
                </Field>
              )}
              <MessageBodyField
                id="compose-body"
                value={f.body}
                onChange={(body) => set({ body })}
                sms={uses('SMS')}
                invalid={c.problems.includes('body')}
              />
            </div>
          </Panel>

          <Panel title={k('compose.step4')}>
            <div className="grid gap-2 sm:grid-cols-2">
              <ChoiceCard
                pressed={f.when === 'now'}
                onClick={() => set({ when: 'now' })}
                title={k('compose.now')}
                text={k('compose.nowHint')}
              />
              <ChoiceCard
                pressed={f.when === 'later'}
                onClick={() => set({ when: 'later' })}
                title={k('compose.later')}
                text={k('compose.laterHint')}
              />
            </div>
            {f.when === 'later' && (
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Field label={`${k('compose.date')} *`} htmlFor="compose-date">
                  <Input
                    id="compose-date"
                    type="date"
                    min={c.today}
                    value={f.date}
                    aria-invalid={c.problems.includes('date')}
                    onChange={(e) => set({ date: e.target.value })}
                  />
                </Field>
                <Field label={k('compose.time')} htmlFor="compose-time">
                  <Input
                    id="compose-time"
                    type="time"
                    value={f.time}
                    onChange={(e) => set({ time: e.target.value })}
                  />
                </Field>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          {uses('SMS') && (
            <SmsPreview
              body={f.body}
              sender={c.settings?.sms.sender_id ?? 'OTS-GOV'}
            />
          )}
          {uses('EMAIL') && (
            <EmailPreview
              subject={f.subject}
              body={f.body}
              from={k('compose.previewFrom', {
                name: c.settings?.email.from_name ?? '',
              })}
            />
          )}
          <small className="block text-muted-foreground">
            {k('compose.sample')}
          </small>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-6 py-3 backdrop-blur md:left-(--sidebar-width)">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
          <span className="mr-auto text-muted-foreground text-sm">
            {k('compose.summary', {
              count: c.recipients,
              channels: channelsText,
              when: c.whenText,
            })}
          </span>
          <Button asChild variant="ghost">
            {editing ? (
              <Link
                to="/messaging/history/$messageId"
                params={{ messageId: editing.id }}
              >
                {t('modules.common.cancel')}
              </Link>
            ) : (
              <Link to="/messaging">{t('modules.common.cancel')}</Link>
            )}
          </Button>
          {!editing && (
            <Button variant="outline" onClick={c.saveDraft}>
              {k('compose.saveDraft')}
            </Button>
          )}
          <Button disabled={!canSend || c.busy} onClick={c.askSend}>
            {sendLabel}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={c.confirming}
        title={
          f.when === 'now' ? k('compose.confirmNow') : k('compose.confirmLater')
        }
        text={k('compose.irreversible')}
        confirm={sendLabel}
        busy={c.busy}
        onCancel={c.closeConfirm}
        onConfirm={c.send}
      >
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-muted-foreground">
            {k('compose.confirmRecipients')}
          </dt>
          <dd className="m-0">
            {k('compose.recipientsCount', { count: c.recipients })}
          </dd>
          <dt className="text-muted-foreground">
            {k('compose.confirmChannels')}
          </dt>
          <dd className="m-0">{channelsText}</dd>
          <dt className="text-muted-foreground">{k('compose.confirmWhen')}</dt>
          <dd className="m-0">{c.whenText}</dd>
          <dt className="text-muted-foreground">{k('compose.confirmSms')}</dt>
          <dd className="m-0">
            {uses('SMS')
              ? k('compose.smsTotal', { count: c.smsTotal })
              : k('compose.noSms')}
          </dd>
        </dl>
      </ConfirmDialog>
    </div>
  )
}
