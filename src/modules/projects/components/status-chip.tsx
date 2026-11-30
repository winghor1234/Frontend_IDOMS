import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import type { ProjectStatus, RequestStatus } from '../model/types'

/** Chip colours of the prototype (`.c-draft`, `.c-review`, `.c-returned`, `.c-closed` …). */
export const TONE = {
  muted: 'bg-muted text-muted-foreground',
  info: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  bad: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
  warn: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  ok: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  accent: 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300',
} as const
export type Tone = keyof typeof TONE

const STATUS_TONE: Record<ProjectStatus, Tone> = {
  DRAFT: 'muted',
  PENDING_REVIEW: 'info',
  RETURNED: 'bad',
  ACTIVE: 'ok',
  SUSPENDED: 'warn',
  CLOSED: 'muted',
}

const DECISION_TONE: Record<RequestStatus, Tone> = {
  PENDING: 'info',
  APPROVED: 'ok',
  RETURNED: 'bad',
  REJECTED: 'bad',
  CANCELLED: 'muted',
}

export function Chip({
  tone,
  children,
  className,
}: {
  tone: Tone
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 font-medium text-xs',
        TONE[tone],
        className
      )}
    >
      {children}
    </span>
  )
}

export function ProjectStatusChip({ status }: { status: ProjectStatus }) {
  const { t } = useTranslation()
  return (
    <Chip tone={STATUS_TONE[status]}>
      {t(`modules.projects.status.${status}`)}
    </Chip>
  )
}

export function DecisionChip({ status }: { status: RequestStatus }) {
  const { t } = useTranslation()
  return (
    <Chip tone={DECISION_TONE[status]}>
      {t(`modules.projects.approval.decision.${status}`)}
    </Chip>
  )
}
