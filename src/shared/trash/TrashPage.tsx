import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon, Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import { TrashResourceTable } from './TrashResourceTable'
import { getTrashResource } from './trash-registry'
import type { TrashResource } from './types'
import { useResourceName } from './use-resource-name'
import { useTrashSummaryQuery } from './use-trash-queries'

/**
 * The one per-module Trash page. Every module's `/<x>/trash` route renders THIS with a
 * different `resource` — the backend already normalises each model to the same row shape, so a
 * per-module page would be copies of one screen drifting apart.
 *
 * The table itself lives in `TrashResourceTable`, which the Trash Center reuses under its own
 * header. All this adds is the header and the way back to the module's list.
 */
export function TrashPage({ resource }: { resource: TrashResource }) {
  const { t } = useTranslation()
  const config = getTrashResource(resource)
  const { summary } = useTrashSummaryQuery()
  const resourceName = useResourceName(resource).other

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <PageHeader
        icon={<Trash2Icon />}
        eyebrow={t('trash.title')}
        title={t('trash.pageTitle', { resource: resourceName })}
        description={t('trash.description', {
          resource: resourceName,
          days: summary.retention_days,
        })}
        actions={
          config ? (
            <Button variant="outline" asChild>
              <Link to={config.backHref}>
                <ArrowLeftIcon className="size-4" />
                {t('trash.backToList', { resource: resourceName })}
              </Link>
            </Button>
          ) : null
        }
      />

      <TrashResourceTable resource={resource} />
    </div>
  )
}
