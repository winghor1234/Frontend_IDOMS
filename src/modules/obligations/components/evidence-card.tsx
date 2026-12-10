import { useTranslation } from 'react-i18next'
import { useCan } from '@/core/permissions/permission-hooks'
import { Card, CardContent } from '@/shared/components/ui/card'
import { useEvidence } from '../hooks/use-evidence'
import type { ObligationDetail } from '../model/types'
import { EvidenceList } from './evidence-list'

/** Detail tab "ຫຼັກຖານ": attach until the obligation is finished, remove while it is a draft. */
export function EvidenceCard({ o }: { o: ObligationDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.evidence',
  })
  const canManage = useCan('obligations.manage')
  const evidence = useEvidence(o)
  const finished = o.status === 'CLOSED' || o.status === 'CANCELLED'
  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        <p className="m-0 text-muted-foreground text-sm">{k('hint')}</p>
        <EvidenceList
          evidence={evidence}
          canAdd={canManage && !finished}
          canRemove={canManage && o.editable}
        />
      </CardContent>
    </Card>
  )
}
