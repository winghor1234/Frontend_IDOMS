import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  FileText,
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
  RequiredMark,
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
import {
  cyclesOf,
  matchKind,
  monthChoices,
  prepayTotal,
  type RecordProblem,
  usesBank,
} from '../model/finance.rules'
import {
  type PayableOption,
  type PaymentChannel,
  RECORD_CHANNELS,
} from '../model/types'
import { SlipField } from './slip-field'

const CHANNEL_ICON: Record<PaymentChannel, typeof Wallet> = {
  BANK_TRANSFER: Landmark,
  TAXRIS: Building2,
  CASH: Banknote,
  OTHER: Wallet,
}

const useRecordText = () =>
  useTranslation(undefined, { keyPrefix: 'modules.finance.record' }).t

/** A field is shown red once the user tried to send with it missing or wrong. */
const invalid = (form: RecordForm, p: RecordProblem) =>
  form.tried && form.problems.includes(p)

/** The red "ຍັງຕື່ມບໍ່ຄົບ" banner above the sections after a failed send. */
export function MissingBanner({ form }: { form: RecordForm }) {
  const k = useRecordText()
  if (!form.tried || form.problems.length === 0) return null
  return (
    <Banner tone="bad" icon={AlertTriangle}>
      {k('missing', {
        list: form.problems.map((p) => k(`problem.${p}`)).join(', '),
      })}
    </Banner>
  )
}

/** 1. ພັນທະ ແລະງວດ — an obligation that can take a payment now. */
export function ObligationSection({ form }: { form: RecordForm }) {
  const k = useRecordText()
  const { items, picked } = form
  const options =
    picked && !items.some((o) => o.id === picked.id)
      ? [picked, ...items]
      : items
  return (
    <FormSection n={1} icon={FileText} title={k('s1')} hint={k('s1Hint')}>
      <div className="space-y-4">
        <Field label={k('obligation')} htmlFor="pm-obligation" required>
          <SearchInput
            value={form.search}
            onChange={form.setSearch}
            placeholder={k('searchObligation')}
          />
          <SimpleSelect
            id="pm-obligation"
            value={form.values.obligationId}
            onChange={form.pick}
            placeholder={
              options.length ? k('pickObligation') : k('noObligation')
            }
            options={options.map((o) => ({
              value: o.id,
              label: `${o.code} · ${o.company} · ${kip(o.balance)}`,
            }))}
          />
        </Field>
        {picked && <PeriodCards form={form} picked={picked} />}
      </div>
    </FormSection>
  )
}

/**
 * "ຈຳນວນງວດທີ່ຊຳລະ": this cycle, or 6 / 12 months ahead when the server offers it (only on the
 * project's latest cycle). Paying ahead creates the next cycles when the payment is recorded.
 */
function PeriodCards({
  form,
  picked,
}: {
  form: RecordForm
  picked: PayableOption
}) {
  const k = useRecordText()
  return (
    <div className="space-y-1.5">
      <span className="font-semibold text-sm">{k('periods')}</span>
      <div className="grid gap-2 sm:grid-cols-3">
        {monthChoices(picked.prepay).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={form.values.months === m}
            onClick={() => form.pickMonths(m)}
            className={cn(
              'flex flex-col rounded-lg border p-3 text-left text-sm',
              form.values.months === m && 'border-primary bg-primary/5'
            )}
          >
            <strong>{m === 1 ? k('thisCycle') : k('monthsN', { n: m })}</strong>
            <span className="font-bold text-primary tabular-nums">
              {kip(prepayTotal(picked, m))}
            </span>
            <small className="text-muted-foreground">
              {m === 1
                ? `${dmy(picked.period_start)} – ${dmy(picked.period_end)}`
                : k(m === 12 ? 'aheadYear' : 'aheadHalf', {
                    n: cyclesOf(m, picked.prepay),
                  })}
            </small>
          </button>
        ))}
      </div>
      <small className="block text-muted-foreground">
        {form.ahead
          ? k('aheadNote')
          : k('cycleNote', { type: picked.type, due: dmy(picked.due_date) })}
      </small>
    </div>
  )
}

/** 2. ຍອດ ແລະວິທີຊຳລະ — as the slip shows it. */
export function AmountSection({ form }: { form: RecordForm }) {
  const k = useRecordText()
  const { values, set, balance, amount } = form
  const future = values.date > todayIso()
  return (
    <FormSection n={2} icon={Wallet} title={k('s2')} hint={k('s2Hint')}>
      <div className="space-y-4">
        <Field label={k('amount')} htmlFor="pm-amount" required>
          <Input
            id="pm-amount"
            inputMode="numeric"
            placeholder="0"
            className="tabular-nums"
            aria-invalid={invalid(form, 'amount')}
            value={
              values.amount ? Number(values.amount).toLocaleString('en-US') : ''
            }
            onChange={(e) => set({ amount: e.target.value.replace(/\D/g, '') })}
          />
          <small className="text-muted-foreground">
            {amount ? kip(amount) : k('amountHint')}
          </small>
        </Field>
        {balance !== undefined && <FillButtons form={form} balance={balance} />}
        {balance !== undefined && amount > 0 && (
          <AmountNote amount={amount} balance={balance} ahead={form.ahead} />
        )}
        <ChannelCards form={form} />
        <TermsNote form={form} />
        <FormGrid>
          <Field label={k('paidDate')} htmlFor="pm-date" required>
            <Input
              id="pm-date"
              type="date"
              max={todayIso()}
              aria-invalid={future || invalid(form, 'date')}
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
          <Field
            // label={k(`reference.${values.channel}`)}
            label={k(`reference`)}
            htmlFor="pm-ref"
            required
            full
          >
            <Input
              id="pm-ref"
              className="font-mono"
              maxLength={64}
              placeholder={k('referenceExample')}
              aria-invalid={invalid(form, 'reference')}
              value={values.reference}
              onChange={(e) => set({ reference: e.target.value })}
            />
            <small className="text-muted-foreground">
              {k('referenceHint')}
            </small>
          </Field>
        </FormGrid>
        <DuplicateBanner form={form} />
      </div>
    </FormSection>
  )
}

function FillButtons({ form, balance }: { form: RecordForm; balance: number }) {
  const k = useRecordText()
  const fill = (n: number | '') => form.set({ amount: String(n) })
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={() => fill(balance)}>
        {k('fillFull')}
      </Button>
      {!form.ahead && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => fill(Math.floor(balance / 2))}
        >
          {k('fillHalf')}
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={() => fill('')}>
        {k('fillClear')}
      </Button>
    </div>
  )
}

/** Exact / short / too much, against what is still owed. */
function AmountNote({
  amount,
  balance,
  ahead,
}: {
  amount: number
  balance: number
  ahead: boolean
}) {
  const k = useRecordText()
  const kind = matchKind(amount, balance)
  if (kind === 'FULL')
    return (
      <Banner tone="ok" icon={CheckCircle2}>
        {k('noteFull')}
      </Banner>
    )
  return (
    <Banner tone="warn" icon={AlertTriangle}>
      {kind === 'PARTIAL'
        ? k(ahead ? 'noteAheadPartial' : 'notePartial', {
            amount: kip(balance - amount),
          })
        : k('noteOver', { amount: kip(amount - balance) })}
    </Banner>
  )
}

/** "ວິທີຊຳລະ": three radio cards in one row. */
function ChannelCards({ form }: { form: RecordForm }) {
  const k = useRecordText()
  const { values, set } = form
  return (
    <fieldset className="m-0 grid gap-2 border-0 p-0 sm:grid-cols-3">
      <legend className="mb-1.5 font-semibold text-sm">
        {k('channel')}
        <RequiredMark />
      </legend>
      {RECORD_CHANNELS.map((c) => {
        const Icon = CHANNEL_ICON[c]
        return (
          <label
            key={c}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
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
            <Icon aria-hidden className="size-5 shrink-0 text-primary" />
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
  )
}

/** Says the channel / bank come from section 5, or warns when they were changed. */
function TermsNote({ form }: { form: RecordForm }) {
  const k = useRecordText()
  const terms = form.picked?.terms
  if (!terms?.channel) return null
  const label = [
    k(`channelName.${terms.channel}`),
    terms.bank?.replace('_', ' '),
  ]
    .filter(Boolean)
    .join(' · ')
  if (form.offTerms)
    return (
      <Banner tone="warn" icon={AlertTriangle}>
        {k('termsOff', { terms: label })}
      </Banner>
    )
  return (
    <small className="block text-muted-foreground">
      {k('termsSame', { terms: label })}
    </small>
  )
}

/** "ເລກອ້າງອີງນີ້ມີແລ້ວ" — a warning only; the link opens the other payment in a new tab. */
function DuplicateBanner({ form }: { form: RecordForm }) {
  const k = useRecordText()
  const { duplicate } = form
  if (!duplicate) return null
  return (
    <Banner tone="warn" icon={AlertTriangle}>
      <span className="flex flex-wrap items-center gap-2">
        <span className="flex-1">
          <strong>{k('duplicateTitle')}</strong>{' '}
          {k('duplicate', {
            code: duplicate.code,
            company: duplicate.company,
          })}
        </span>
        <Button asChild size="sm" variant="outline">
          <Link
            to="/finance/payments/$paymentId"
            params={{ paymentId: duplicate.id }}
            target="_blank"
          >
            {k('duplicateOpen')}
          </Link>
        </Button>
      </span>
    </Banner>
  )
}

/** 3. ຫຼັກຖານ — the slip is required; a note is optional. */
export function EvidenceSection({ form }: { form: RecordForm }) {
  const k = useRecordText()
  return (
    <FormSection n={3} icon={Paperclip} title={k('s3')} hint={k('s3Hint')}>
      <div className="space-y-4">
        <SlipField slip={form.slip} missing={invalid(form, 'evidence')} />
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
