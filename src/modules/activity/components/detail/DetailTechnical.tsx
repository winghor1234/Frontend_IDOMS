import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { CopyValue } from '@/shared/components/ui/copy-value'

import type { ActivityDetail } from '../../model/types'
import { Row, Section } from './detail-primitives'

/**
 * The engineering fields, folded away.
 *
 * Everything a person needs is above this; what's left is what an engineer needs to
 * correlate the row with a log line. It stays collapsed because the people who open
 * Activity most are owners checking a price or a void, and a wall of monospace at the
 * top is what made the page read as a server log.
 */
export function DetailTechnical({ detail }: { detail: ActivityDetail }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Section title={t('modules.activity.detail.technical')}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground"
        aria-expanded={open}
      >
        <ChevronRight
          className={cn('size-3.5 transition-transform', open && 'rotate-90')}
          aria-hidden
        />
        {open
          ? t('modules.activity.detail.hideTechnical')
          : t('modules.activity.detail.showTechnical')}
      </button>

      {open && (
        <div className="mt-3 space-y-2">
          <Row label={t('modules.activity.detail.endpoint')}>
            <span className="font-mono text-[12px]">
              {detail.request.method} {detail.request.path ?? '—'}
            </span>
          </Row>
          <Row label={t('modules.activity.detail.result')}>
            <span className="font-mono text-[12px]">
              {detail.request.status_code ?? '—'}
            </span>
            {detail.request.duration_ms !== null && (
              <span className="ml-1.5 text-muted-foreground">
                · {detail.request.duration_ms} ms
              </span>
            )}
          </Row>
          {detail.request.id && (
            <Row label={t('modules.activity.detail.requestId')}>
              <CopyValue
                value={detail.request.id}
                className="font-mono text-[12px] text-muted-foreground"
              />
            </Row>
          )}
          <Row label={t('modules.activity.detail.eventId')}>
            <CopyValue
              value={detail.id}
              className="font-mono text-[12px] text-muted-foreground"
            />
          </Row>
          {detail.device.user_agent && (
            <Row label={t('modules.activity.detail.browser')}>
              <CopyValue
                value={detail.device.user_agent}
                className="text-[11.5px] text-muted-foreground"
              />
            </Row>
          )}
        </div>
      )}
    </Section>
  )
}
