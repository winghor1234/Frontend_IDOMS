import { useNavigate, useSearch } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ApiError } from '@/core/api/api-error'
import { errorText } from '@/modules/common/api/errors'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useImportSummary, useUpload } from '../api/queries'
import { TypePicker } from '../components/type-picker'
import { UploadBox } from '../components/upload-box'
import { WizardShell } from '../components/wizard-shell'
import type { ImportType } from '../model/types'

/** Wizard steps 1–2 (/imports/new?type=): choose the kind, then upload; reading the file opens the job. */
export function ImportStartPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const search = useSearch({ from: '/_app/imports/new' })
  const navigate = useNavigate({ from: '/imports/new' })
  const summary = useImportSummary()
  const upload = useUpload()
  const [file, setFile] = useState<File | null>(null)
  const type = search.type
  const card = (x: ImportType) => summary.data?.types.find((c) => c.type === x)
  const setType = (x: ImportType) =>
    void navigate({ search: { type: x }, replace: true })

  const read = () => {
    if (!type || !file) return
    upload.mutate(
      { type, file },
      {
        onSuccess: (job) =>
          void navigate({ to: '/imports/$jobId', params: { jobId: job.id } }),
        onError: (e) => toast.error(uploadError(e, k, k('actionError'))),
      }
    )
  }

  if (summary.isLoading) return <LoadingState />
  return (
    <WizardShell
      title={k('wizard.newTitle')}
      description={k('wizard.newDesc')}
      step={type ? 1 : 0}
      onAbort={() => void navigate({ to: '/imports' })}
    >
      <TypePicker
        value={type}
        allowed={(x) => !!card(x)?.can_run}
        requiredOf={(x) =>
          (card(x)?.required ?? []).map((f) => k(`fields.${f}`)).join(', ')
        }
        onChange={setType}
      />
      {type && (
        <section className="space-y-3">
          <p className="m-0 text-muted-foreground text-sm">
            {k(`typeEffect.${type}`)}
          </p>
          <UploadBox file={file} onFile={setFile} />
          <div className="flex justify-end">
            <Button disabled={!file || upload.isPending} onClick={read}>
              {k('upload.read')}
            </Button>
          </div>
        </section>
      )}
    </WizardShell>
  )
}

/** The server's file problem ("ໄຟລ໌ມີເກີນ 5,000 ແຖວ") in Lao, else its message. */
function uploadError(
  e: unknown,
  k: (key: string) => string,
  fallback: string
): string {
  const reason =
    e instanceof ApiError && e.code === 'import_file'
      ? e.meta?.reason
      : undefined
  return reason ? k(`fileError.${reason}`) : errorText(e, fallback)
}
