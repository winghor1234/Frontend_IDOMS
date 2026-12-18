import { CheckCircle2, CircleAlert, CircleX, Paperclip } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { FilePickButton } from '@/modules/common/components/file-pick-button'
import { Chip } from '@/modules/common/components/status-chip'
import { Textarea } from '@/shared/components/ui/textarea'
import type { Assessment } from '../hooks/use-assessment'
import { needsNote } from '../model/audit.rules'
import type { AuditMark } from '../model/types'

const BUTTONS: { mark: AuditMark; icon: typeof CheckCircle2; on: string }[] = [
  {
    mark: 'PASS',
    icon: CheckCircle2,
    on: 'aria-pressed:border-(--tone-ok) aria-pressed:bg-(--tone-ok-bg) aria-pressed:text-(--tone-ok)',
  },
  {
    mark: 'PARTIAL',
    icon: CircleAlert,
    on: 'aria-pressed:border-(--tone-warn) aria-pressed:bg-(--tone-warn-bg) aria-pressed:text-(--tone-warn)',
  },
  {
    mark: 'FAIL',
    icon: CircleX,
    on: 'aria-pressed:border-(--tone-bad) aria-pressed:bg-(--tone-bad-bg) aria-pressed:text-(--tone-bad)',
  },
]

/** One criterion on the assess page: pass / partial / fail, the auditor's note and evidence. */
export function CriterionMark({
  item,
  s,
  files,
  upload,
}: {
  item: Assessment['items'][number]
  s: Assessment
  files: number
  upload: { busy: boolean; onFiles: (files: File[]) => void }
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const id = useId()
  const need = item.result === 'PARTIAL' || item.result === 'FAIL'
  return (
    <div className="space-y-3 border-t px-4 py-4">
      <div className="flex flex-wrap items-start gap-2">
        <span className="min-w-0 flex-1">
          <span className="block font-medium">
            {item.code} · {item.name}
          </span>
          <small className="block text-muted-foreground">
            {k('assess.passIf', { text: item.pass_if })}
          </small>
          {item.partial_if && (
            <small className="block text-muted-foreground">
              {k('assess.partialIf', { text: item.partial_if })}
            </small>
          )}
        </span>
        <span className="rounded border px-2 py-0.5 text-xs">
          {k('weight', { n: item.weight })}
        </span>
        {item.is_mandatory && <Chip tone="bad">{k('mandatory')}</Chip>}
      </div>
      <fieldset
        aria-label={k('assess.resultOf', { code: item.code })}
        className="flex flex-wrap gap-2"
      >
        {BUTTONS.map((b) => (
          <button
            key={b.mark}
            type="button"
            aria-pressed={item.result === b.mark}
            onClick={() => s.setMark(item.id, b.mark)}
            className={cn(
              'flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm',
              b.on
            )}
          >
            <b.icon aria-hidden className="size-4" />
            {k(`mark.${b.mark}`)}
          </button>
        ))}
      </fieldset>
      <div className="space-y-1.5">
        <label htmlFor={id} className="font-semibold text-sm">
          {k('assess.note')}{' '}
          <span className="font-normal text-muted-foreground">
            ({k(need ? 'assess.noteNeeded' : 'assess.noteOptional')})
          </span>
        </label>
        <Textarea
          id={id}
          value={item.note}
          maxLength={1000}
          className="min-h-14"
          aria-invalid={s.tried && needsNote(item)}
          onChange={(e) => s.setNote(item.id, e.target.value)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <FilePickButton
          label={k('assess.attach')}
          busyLabel={k('evidence.uploading')}
          busy={upload.busy}
          onFiles={upload.onFiles}
        />
        <span className="flex items-center gap-1 text-muted-foreground">
          <Paperclip aria-hidden className="size-3.5" />
          {files ? k('assess.files', { n: files }) : k('assess.noFiles')}
        </span>
        {item.evidence_hint && (
          <small className="text-muted-foreground">
            {k('assess.evidenceHint', { text: item.evidence_hint })}
          </small>
        )}
      </div>
    </div>
  )
}
