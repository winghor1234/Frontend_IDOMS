import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { errorText } from '@/modules/common/api/errors'
import { useEvidence } from '@/modules/obligations/hooks/use-evidence'
import { useExtensionOptions, useExtensionWrite } from '../api/queries'
import {
  daysBetween,
  formProblems,
  isDraftable,
  usesParts,
} from '../model/extension.rules'
import {
  type ExtensionOption,
  type ExtensionType,
  INSTALLMENT_PARTS,
} from '../model/types'

export interface ExtensionValues {
  obligationId: string
  type: ExtensionType
  newDue: string
  parts: number
  reason: string
}

/** State + save of `/extensions/new` (design `Per_ExtensionCreate`). */
export function useExtensionForm(obligationId = '') {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.form',
  })
  const navigate = useNavigate()
  const write = useExtensionWrite()
  const evidence = useEvidence()
  const [search, setSearch] = useState('')
  const options = useExtensionOptions(useDebounce(search, 300))
  const [values, setValues] = useState<ExtensionValues>({
    obligationId,
    type: 'EXTENSION',
    newDue: '',
    parts: INSTALLMENT_PARTS[0],
    reason: '',
  })
  const set = (patch: Partial<ExtensionValues>) =>
    setValues((v) => ({ ...v, ...patch }))

  const items = options.data?.items ?? []
  // Kept apart from the list so a new search does not lose the chosen obligation.
  const [chosen, setChosen] = useState<ExtensionOption>()
  const picked = chosen ?? items.find((o) => o.id === values.obligationId)
  const pick = (id: string) => {
    setChosen(items.find((o) => o.id === id))
    set({ obligationId: id })
  }
  const problems = formProblems(
    { ...values, files: evidence.items.length },
    picked?.due_date
  )

  function save(submit: boolean) {
    const body = {
      obligation_id: values.obligationId,
      type: values.type,
      new_due_date: values.newDue,
      installments: usesParts(values.type) ? values.parts : undefined,
      reason: values.reason.trim(),
      file_ids: evidence.items.map((e) => e.fileId),
      submit,
    }
    write.mutate(
      { kind: 'create', body },
      {
        onSuccess: (x) => {
          toast.success(
            submit ? t('modules.extensions.detail.sent') : k('drafted')
          )
          navigate({
            to: '/extensions/$extensionId',
            params: { extensionId: x.id },
          })
        },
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
    loadingOptions: options.isLoading,
    picked,
    extraDays: daysBetween(picked?.due_date, values.newDue),
    evidence,
    problems,
    canDraft: isDraftable(problems),
    busy: write.isPending || evidence.uploading,
    save,
  }
}

export type ExtensionForm = ReturnType<typeof useExtensionForm>
