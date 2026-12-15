import {
  AlertTriangle,
  Banknote,
  Building2,
  FileText,
  Info,
  Landmark,
  Paperclip,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Banner } from '@/modules/common/components/banner'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { FormSection } from '@/modules/common/components/form-section'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { BANKS } from '@/modules/projects/model/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import type { RecordForm } from '../hooks/use-record-form'
import { matchKind, usesBank } from '../model/finance.rules'
import { PAYMENT_CHANNELS, type PaymentChannel } from '../model/types'
import { SlipField } from './slip-field'

const CHANNEL_ICON: Record<PaymentChannel, typeof Wallet> = {
  BANK_TRANSFER: Landmark,
  TAXRIS: Building2,
  CASH: Banknote,
  OTHER: Wallet,
}

/** 1. ພັນທະ — an obligation that can take a payment now. */
export function ObligationSection({ form }: { form: RecordForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.record',
  })
  const { items, picked } = form
  const options =
    picked && !items.some((o) => o.id === picked.id)
      ? [picked, ...items]
      : items
  return (
    <FormSection n={1} icon={FileText} title={k('s1')} hint={k('s1Hint')}>
      <div className="space-y-2">
        <SearchInput
          value={form.search}
          onChange={form.setSearch}
          placeholder={k('searchObligation')}
        />
        <SimpleSelect
          id="pm-obligation"
          value={form.values.obligationId}
          onChange={form.pick}
          placeholder={options.length ? k('pickObligation') : k('noObligation')}
          options={options.map((o) => ({
            value: o.id,
            label: `${o.code} · ${o.company} · ${kip(o.balance)}`,
          }))}
        />
        {picked && (
          <small className="block text-muted-foreground">
            {k('cycle', {
              type: picked.type,
              from: dmy(picked.period_start),
              to: dmy(picked.period_end),
              due: dmy(picked.due_date),
            })}
          </small>
        )}
      </div>
    </FormSection>
  )
}

/** 2. ຍອດ ແລະວິທີຊຳລະ — as the slip shows it. */
export function AmountSection({ form }: { form: RecordForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.record',
  })
  const { values, set, balance, amount, duplicate } = form
  const future = values.date > todayIso()
  return (
    <FormSection n={2} icon={Wallet} title={k('s2')} hint={k('s2Hint')}>
      <div className="space-y-4">
        <Field label={k('amount')} htmlFor="pm-amount">
          <Input
            id="pm-amount"
            inputMode="numeric"
            className="tabular-nums"
            value={
              values.amount ? Number(values.amount).toLocaleString('en-US') : ''
            }
            onChange={(e) => set({ amount: e.target.value.replace(/\D/g, '') })}
          />
        </Field>
        {balance !== undefined && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => set({ amount: String(balance) })}
            >
              {k('fillFull')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => set({ amount: String(Math.floor(balance / 2)) })}
            >
              {k('fillHalf')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => set({ amount: '' })}
            >
              {k('fillClear')}
            </Button>
          </div>
        )}
        {balance !== undefined && amount > 0 && (
          <AmountNote amount={amount} balance={balance} />
        )}

        <fieldset className="m-0 grid gap-2 border-0 p-0 sm:grid-cols-2">
          <legend className="mb-1.5 font-semibold text-sm">
            {k('channel')}
          </legend>
          {PAYMENT_CHANNELS.map((c) => {
            const Icon = CHANNEL_ICON[c]
            return (
              <label
                key={c}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm',
                  values.channel === c && 'border-primary bg-primary/5'
                )}
              >
                <input
                  type="radio"
                  name="pm-channel"
                  className="sr-only"
                  checked={values.channel === c}
                  onChange={() => set({ channel: c })}
                />
                <Icon aria-hidden className="size-5 text-primary" />
                <span>
                  <strong className="block">{k(`channelName.${c}`)}</strong>
                  <small className="text-muted-foreground">
                    {k(`channelNote.${c}`)}
                  </small>
                </span>
              </label>
            )
          })}
        </fieldset>

        <FormGrid>
          <Field label={k('paidDate')} htmlFor="pm-date">
            <Input
              id="pm-date"
              type="date"
              max={todayIso()}
              aria-invalid={future}
              value={values.date}
              onChange={(e) => set({ date: e.target.value })}
            />
            {future && (
              <small className="text-(--tone-bad)">{k('futureDate')}</small>
            )}
          </Field>
          {usesBank(values.channel) && (
            <Field label={k('bank')} htmlFor="pm-bank">
              <SimpleSelect
                id="pm-bank"
                value={values.bank}
                onChange={(b) => set({ bank: b })}
                options={BANKS.map((b) => ({
                  value: b,
                  label: b.replace('_', ' '),
                }))}
              />
            </Field>
          )}
          <Field label={k('reference')} htmlFor="pm-ref" full>
            <Input
              id="pm-ref"
              className="font-mono"
              maxLength={64}
              placeholder={k('referenceExample')}
              value={values.reference}
              onChange={(e) => set({ reference: e.target.value })}
            />
            <small className="text-muted-foreground">
              {k('referenceHint')}
            </small>
          </Field>
        </FormGrid>
        {duplicate && (
          <Banner tone="warn" icon={AlertTriangle}>
            {k('duplicate', {
              code: duplicate.code,
              company: duplicate.company,
            })}
          </Banner>
        )}
      </div>
    </FormSection>
  )
}

/** Partial / full / too much, against the balance. */
function AmountNote({ amount, balance }: { amount: number; balance: number }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.record',
  })
  const kind = matchKind(amount, balance)
  if (kind === 'FULL')
    return (
      <Banner tone="ok" icon={Info}>
        {k('noteFull')}
      </Banner>
    )
  return kind === 'PARTIAL' ? (
    <Banner tone="warn" icon={Info}>
      {k('notePartial', { amount: kip(balance - amount) })}
    </Banner>
  ) : (
    <Banner tone="bad" icon={AlertTriangle}>
      {k('noteOver', { amount: kip(balance) })}
    </Banner>
  )
}

/** 3. ຫຼັກຖານ — the slip is required; a note is optional. */
export function EvidenceSection({ form }: { form: RecordForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.record',
  })
  return (
    <FormSection n={3} icon={Paperclip} title={k('s3')} hint={k('s3Hint')}>
      <div className="space-y-4">
        <SlipField slip={form.slip} />
        <Field label={k('note')} htmlFor="pm-note">
          <Textarea
            id="pm-note"
            rows={3}
            maxLength={1000}
            value={form.values.note}
            onChange={(e) => form.set({ note: e.target.value })}
          />
        </Field>
      </div>
    </FormSection>
  )
}
