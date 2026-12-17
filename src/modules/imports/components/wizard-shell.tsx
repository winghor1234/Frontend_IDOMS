import { X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { Stepper } from '@/modules/common/components/stepper'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import { WIZARD_STEPS } from '../model/types'

/** The wizard frame: title, the 7-step bar and "ຍົກເລີກການນຳເຂົ້າ" (asks first). */
export function WizardShell({
  title,
  description,
  step,
  onAbort,
  aborting = false,
  children,
}: {
  title: string
  description: string
  step: number
  /** Unset when the import can no longer be cancelled. */
  onAbort?: () => void
  aborting?: boolean
  children: React.ReactNode
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const [asking, setAsking] = useState(false)
  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        actions={
          onAbort && (
            <Button variant="outline" onClick={() => setAsking(true)}>
              <X className="mr-2 size-4" />
              {k('wizard.abort')}
            </Button>
          )
        }
      />
      <div className="rounded-lg border bg-card px-4 py-3">
        <Stepper
          steps={WIZARD_STEPS.map((s) => k(`steps.${s}`))}
          current={step}
        />
      </div>
      {children}
      {onAbort && (
        <ConfirmDialog
          open={asking}
          title={k('wizard.abortTitle')}
          text={k('wizard.abortText')}
          confirm={k('wizard.abort')}
          danger
          busy={aborting}
          onCancel={() => setAsking(false)}
          onConfirm={onAbort}
        />
      )}
    </div>
  )
}
