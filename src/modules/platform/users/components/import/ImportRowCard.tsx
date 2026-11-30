import { Lock } from 'lucide-react'
import * as React from 'react'
import { useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  ImportRowIssues,
  ImportRowSummary,
  type LabelledOption,
  type ReviewIssue,
  type RowBadge,
} from '@/shared/import/review'

import { resolveIssues, resolveServerMessage } from '../../import/issues'
import type { RowVerdict } from '../../import/verdicts'
import { ImportRowFields } from './ImportRowFields'
import type { UserRowIssues } from './useUserReviewGrid'

const k = (suffix: string) => `users.import.${suffix}`

export interface ImportRowCardProps {
  index: number
  verdict: RowVerdict
  /** Which of `verdict.issues` sit under an input, and which are left for the banner. */
  partition: UserRowIssues
  roleOptions: LabelledOption[]
  expanded: boolean
  onToggle: () => void
  onRemove: () => void
  canRemove: boolean
}

/**
 * One row in the review grid: a summary line that expands into the editable fields.
 *
 * The fields are mounted only while expanded. RHF's default `shouldUnregister: false` keeps their
 * values alive across unmount, so collapsing a row does not throw away what was typed in it — the
 * whole virtualization strategy rests on that.
 *
 * It is also why a collapsed row shows every problem in its banner: with no inputs mounted there is
 * nothing to hang them on.
 */
export const ImportRowCard = React.memo(function ImportRowCard({
  index,
  verdict,
  partition,
  roleOptions,
  expanded,
  onToggle,
  onRemove,
  canRemove,
}: ImportRowCardProps) {
  const { t } = useTranslation()
  const prefix = `rows.${index}`
  // Only what the collapsed line shows — watching the whole row would re-render every card on every
  // keystroke anywhere in the grid.
  const [email, name, role, sheetRow] = useWatch({
    name: [
      `${prefix}.email`,
      `${prefix}.name`,
      `${prefix}.role`,
      `${prefix}.sheet_row`,
    ],
  }) as [string, string, string, number]

  const resolve = React.useCallback(
    (item: ReviewIssue) => resolveIssues(t, [item]),
    [t]
  )

  const badge: RowBadge = verdict.ok
    ? verdict.action === 'UPDATE'
      ? {
          kind: 'update',
          // Names WHO it will change, in the org's spelling rather than the sheet's.
          label: verdict.matchedName
            ? t(k('badge.updateNamed'), { name: verdict.matchedName })
            : t(k('badge.update')),
        }
      : { kind: 'create', label: t(k('badge.invite')) }
    : verdict.seatBlocked
      ? // Its own badge: this row is not malformed, it simply has nowhere to go. Telling the
        // operator to "fix" it would send them hunting for a mistake that isn't there.
        {
          kind: 'issues',
          label: t(k('badge.noSeat')),
          icon: <Lock className="mr-1 h-3 w-3" aria-hidden />,
        }
      : {
          kind: 'issues',
          label: t(k('badge.problems'), { count: verdict.problemCount }),
        }

  return (
    <div className="space-y-0" data-row-index={index}>
      <ImportRowSummary
        index={index}
        title={email || t(k('untitledRow'))}
        subtitle={[name, role, t(k('sheetRow'), { row: sheetRow ?? 0 })]
          .filter(Boolean)
          .join(' · ')}
        badge={badge}
        expanded={expanded}
        onToggle={onToggle}
        onRemove={onRemove}
        canRemove={canRemove}
        removeLabel={t(k('removeRow'))}
      />

      {/*
        Without this a row whose cells the operator only partly filled in silently keeps whatever
        the org already has saved for everything else, and nothing else on screen says so.
      */}
      {verdict.ok && verdict.action === 'UPDATE' ? (
        <p className="rounded-b-lg border border-t-0 bg-muted/40 px-3 py-2 text-muted-foreground text-xs">
          {t(k('blanksKept'))}
        </p>
      ) : null}

      {/*
        Problems stay visible while COLLAPSED — that is the point of the collapsed view, and
        `partition.orphans` is the whole list until the row is opened.
      */}
      <ImportRowIssues issues={partition.orphans} resolve={resolve} />

      {/*
        The server's own sentence, translated when we recognise its code. Suppressed once the row
        has a local issue — the two overlap, and the local one is already in the operator's
        language — and once it has been placed under the input it names.

        A seat rejection always lands here rather than under a control, because it names no field:
        no cell on this card can free a seat.
      */}
      {verdict.serverMessage &&
      verdict.issues.length === 0 &&
      !partition.serverInline ? (
        <p className="rounded-b-lg border border-destructive/40 border-t-0 bg-destructive/5 px-3 py-2 text-destructive text-xs">
          {resolveServerMessage(t, verdict)}
        </p>
      ) : null}

      {expanded && (
        <div className="rounded-b-lg border border-t-0 bg-card">
          <ImportRowFields prefix={prefix} roleOptions={roleOptions} />
        </div>
      )}
    </div>
  )
})
