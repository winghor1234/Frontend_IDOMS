import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { errorText } from '@/modules/common/api/errors'
import { todayIso } from '@/modules/common/model/constants'
import {
  usePayableQuery,
  useRecordPayment,
  useReferenceCheck,
} from '../api/queries'
import {
  differsFromTerms,
  prepayTotal,
  recordDefaults,
  recordProblems,
  usesBank,
} from '../model/finance.rules'
import type { BankCode, PayableOption, PaymentChannel } from '../model/types'
import { useSlip } from './use-slip'

export interface RecordValues {
  obligationId: string
  /** 1 = this cycle only; 6 / 12 = ຈ່າຍລ່ວງໜ້າ. */
  months: number
  amount: string
  channel: PaymentChannel
  bank: BankCode
  date: string
  reference: string
  note: string
}

/** State + save of `/finance/record` (design `Fin` record). */
export function useRecordForm(obligationId = '') {
  const { t } = useTranslation()
  const record = useRecordPayment()
  const slip = useSlip()
  const [search, setSearch] = useState('')
  const payable = usePayableQuery(useDebounce(search, 300))
  const [chosen, setChosen] = useState<PayableOption>()
  const [done, setDone] = useState(false)
  const [tried, setTried] = useState(false)
  const [values, setValues] = useState<RecordValues>({
    obligationId,
    months: 1,
    amount: '',
    channel: 'BANK_TRANSFER',
    bank: 'BCEL',
    date: todayIso(),
    reference: '',
    note: '',
  })
  const set = (patch: Partial<RecordValues>) =>
    setValues((v) => ({ ...v, ...patch }))
  const reference = useDebounce(values.reference.trim(), 400)
  const duplicate = useReferenceCheck(reference).data?.match ?? null

  const items = payable.data?.items ?? []
  // Kept apart from the list so a new search does not lose the chosen obligation.
  const picked = chosen ?? items.find((o) => o.id === values.obligationId)
  // What the chosen months owe: this obligation's balance (+ the next cycles when paying ahead).
  const balance = picked ? prepayTotal(picked, values.months) : undefined
  const ahead = values.months > 1
  const amount = Number(values.amount || 0)

  const pick = (id: string) => {
    const o = items.find((x) => x.id === id)
    setChosen(o)
    set(
      o
        ? { obligationId: id, ...recordDefaults(o, values) }
        : { obligationId: id, months: 1, amount: '' }
    )
  }

  // Opened from an obligation (`?obligation=`): fill section 5's defaults once the list has it
  // (a state update during render — React's "adjust state when data arrives" pattern, no effect).
  const preset = chosen
    ? undefined
    : items.find((o) => o.id === values.obligationId)
  if (preset) {
    setChosen(preset)
    set(recordDefaults(preset, values))
  }
  const offTerms = picked ? differsFromTerms(picked.terms, values) : false

  /** "ຈຳນວນງວດທີ່ຊຳລະ": a new choice refills the amount with what it owes. */
  const pickMonths = (months: number) =>
    picked && set({ months, amount: String(prepayTotal(picked, months)) })

  const problems = recordProblems(
    { ...values, amount, ahead, evidence: Boolean(slip.slip) },
    balance,
    todayIso()
  )

  function save() {
    if (!picked || !slip.slip) return
    record.mutate(
      {
        obligationId: picked.id,
        body: {
          amount,
          paid_date: values.date,
          channel: values.channel,
          bank: usesBank(values.channel) ? values.bank : null,
          bank_reference: values.reference.trim(),
          evidence_file_id: slip.slip.id,
          note: values.note.trim() || undefined,
          ...(ahead ? { months: values.months } : {}),
        },
      },
      {
        onSuccess: () => setDone(true),
        onError: (e) =>
          toast.error(errorText(e, t('modules.common.loadError'))),
      }
    )
  }

  return {
    values,
    set,
    search,
    setSearch,
    items,
    pick,
    pickMonths,
    picked,
    /** Channel / bank differ from the business's section 5. */
    offTerms,
    balance,
    ahead,
    amount,
    slip,
    duplicate,
    problems,
    tried,
    /** True when the form can be sent; otherwise shows every missing field. */
    attempt: () => {
      setTried(true)
      return problems.length === 0
    },
    busy: record.isPending || slip.uploading,
    save,
    done,
  }
}

export type RecordForm = ReturnType<typeof useRecordForm>
