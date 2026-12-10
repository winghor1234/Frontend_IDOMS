import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import type { ObligationDetail } from '../model/types'

/** `ລາຍລະອຽດ`: the facts, and "ແກ້ໄຂ" (the edit page) while DRAFT / RETURNED. */
export function DetailsCard({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  const canEdit = useCan('obligations.manage') && o.editable
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.details',
  })

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{k('title')}</CardTitle>
        {canEdit && (
          <Button asChild size="sm" variant="outline">
            <Link
              to="/obligations/$obligationId/edit"
              params={{ obligationId: o.id }}
            >
              {k('edit')}
            </Link>
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-muted-foreground">{k('amount')}</dt>
          <dd className="m-0 text-right font-bold">{kip(o.amount)}</dd>
          {o.balance !== o.amount && (
            <>
              <dt className="text-muted-foreground">{k('balance')}</dt>
              <dd className="m-0 text-right">{kip(o.balance)}</dd>
            </>
          )}
          {o.waived_total !== '0' && (
            <>
              <dt className="text-muted-foreground">{k('waived')}</dt>
              <dd className="m-0 text-right">{kip(o.waived_total)}</dd>
            </>
          )}
          <dt className="text-muted-foreground">{k('due')}</dt>
          <dd className="m-0 text-right">
            {dmy(o.due_date)}
            {o.overdue && (
              <small className="ml-1 text-red-600">
                {t('modules.obligations.overdue')}
              </small>
            )}
          </dd>
          <dt className="text-muted-foreground">{k('type')}</dt>
          <dd className="m-0 text-right">{o.type.name}</dd>
          <dt className="text-muted-foreground">{k('period')}</dt>
          <dd className="m-0 text-right">
            {dmy(o.period_start)} – {dmy(o.period_end)}
          </dd>
          <dt className="text-muted-foreground">{k('project')}</dt>
          <dd className="m-0 text-right">
            <Link
              to="/projects/$projectId"
              params={{ projectId: o.project.id }}
              className="text-primary"
            >
              {o.project.code} {o.project.name}
            </Link>
          </dd>
          <dt className="text-muted-foreground">{k('tin')}</dt>
          <dd className="m-0 text-right">{o.company.tin}</dd>
          {o.note && (
            <>
              <dt className="text-muted-foreground">{k('note')}</dt>
              <dd className="m-0 text-right">{o.note}</dd>
            </>
          )}
        </dl>
      </CardContent>
    </Card>
  )
}
