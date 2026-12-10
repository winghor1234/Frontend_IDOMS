import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import type { DecisionKind } from '@/modules/obligations/api/queries'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { useDecideRequest } from '../hooks/use-decide-request'
import { currentStep, stepAfter } from '../model/queue.rules'
import type { ApprovalRequest } from '../model/types'

const LOOK = {
  approve: { tone: 'ok', icon: CheckCircle2 },
  return: { tone: 'warn', icon: RotateCcw },
  reject: { tone: 'bad', icon: XCircle },
} as const

/** What a decision will do, in one sentence (the dialog's coloured banner). */
function useOutcomeText(r: ApprovalRequest, mode: DecisionKind) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.decide',
  })
  const who = r.submitted_by_name ?? k('submitter')
  if (mode !== 'approve') return k(`${mode}Dest.${r.type}`, { name: who })
  const next = stepAfter(r)
  return next
    ? k('approveNext', {
        step: next.name ?? t(`modules.approvals.role.${next.role}`),
      })
    : k(`approveFinal.${r.type}`)
}

/** Approve (optional comment) / send back / reject (reason required) one request. */
export function DecideDialog({
  request,
  mode,
  onClose,
  onDecided,
}: {
  request: ApprovalRequest
  mode: DecisionKind | null
  onClose: () => void
  onDecided: (mode: DecisionKind) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.decide',
  })
  const decide = useDecideRequest()
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)
  const step = currentStep(request)
  const dest = useOutcomeText(request, mode ?? 'approve')

  useEffect(() => {
    if (mode) {
      setText('')
      setInvalid(false)
    }
  }, [mode])
  if (!mode) return null

  const needed = mode !== 'approve' || Boolean(step?.require_comment)
  const look = LOOK[mode]

  async function confirm() {
    if (!mode) return
    if (needed && !text.trim()) {
      setInvalid(true)
      return
    }
    try {
      await decide.mutateAsync({
        request,
        decision: mode,
        comment: text.trim() || undefined,
      })
      toast.success(k(`done.${mode}`, { code: request.code ?? request.id }))
      onDecided(mode)
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !decide.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{k(`title.${mode}`)}</DialogTitle>
          <DialogDescription>
            {request.code ?? request.id} · {request.company ?? '—'}
          </DialogDescription>
        </DialogHeader>
        <Banner tone={look.tone} icon={look.icon}>
          {dest}
        </Banner>
        <div className="space-y-1.5">
          <Label htmlFor="decide-text">
            {k(
              `label.${mode === 'approve' && needed ? 'approveRequired' : mode}`
            )}
            {needed && <span className="text-(--tone-bad)"> *</span>}
          </Label>
          <Textarea
            id="decide-text"
            value={text}
            aria-invalid={invalid}
            onChange={(e) => {
              setText(e.target.value)
              setInvalid(false)
            }}
          />
          {invalid && (
            <p className="m-0 text-(--tone-bad) text-xs">{k('required')}</p>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={decide.isPending}
            onClick={onClose}
          >
            {k('cancel')}
          </Button>
          <Button
            variant={mode === 'reject' ? 'destructive' : 'default'}
            disabled={decide.isPending}
            onClick={confirm}
          >
            {k(`confirm.${mode}`)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
