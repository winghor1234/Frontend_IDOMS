import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { useCancel, useCommit, useSetMapping } from '../api/queries'
import { canAbort } from '../model/imports.rules'
import type { Job, JobStep, Mapping } from '../model/types'

/** The job page's state and writes: header toggle, column choices, step moves, commit, cancel. */
export function useJobWizard(job: Job) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const navigate = useNavigate()
  const [headerRow, setHeaderRow] = useState(job.header_row)
  const [mapping, setMapping] = useState<Mapping>(job.mapping)
  const [confirming, setConfirming] = useState(false)
  const saveMapping = useSetMapping(job.id)
  const commit = useCommit(job.id)
  const cancel = useCancel(job.id)
  const fail = (e: unknown) => toast.error(errorText(e, k('actionError')))

  const go = (step: JobStep) =>
    void navigate({
      to: '/imports/$jobId',
      params: { jobId: job.id },
      search: { step },
    })

  return {
    headerRow,
    setHeaderRow,
    mapping,
    setMapping,
    confirming,
    setConfirming,
    go,
    editable: canAbort(job),
    busy: saveMapping.isPending || commit.isPending || cancel.isPending,
    cancelling: cancel.isPending,
    check: () =>
      saveMapping.mutate(
        { headerRow, mapping },
        { onSuccess: () => go('validate'), onError: fail }
      ),
    commit: () =>
      commit.mutate(undefined, {
        onSuccess: () => {
          setConfirming(false)
          void navigate({
            to: '/imports/$jobId',
            params: { jobId: job.id },
            search: {},
          })
        },
        onError: fail,
      }),
    abort: () =>
      cancel.mutate(undefined, {
        onSuccess: () => {
          toast.success(k('wizard.aborted'))
          void navigate({ to: '/imports' })
        },
        onError: fail,
      }),
  }
}
