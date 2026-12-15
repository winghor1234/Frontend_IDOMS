import { useTranslation } from 'react-i18next'

import { formatDate } from '@/core/utils/date'
import { dmy } from '@/modules/common/model/constants'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import type { FollowUpView, ObligationDetail } from '../model/types'

/** The "ການຕິດຕາມ" tab: every logged contact with the company, newest first. */
export function FollowUpsCard({ o }: { o: ObligationDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.followUp',
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{k('listTitle')}</CardTitle>
      </CardHeader>
      <CardContent>
        {o.follow_ups.length === 0 ? (
          <p className="m-0 text-muted-foreground text-sm">{k('none')}</p>
        ) : (
          <ol className="m-0 list-none space-y-3 p-0">
            {o.follow_ups.map((f) => (
              <li key={f.id} className="border-l-2 pl-3">
                <b className="text-sm">{k(`type.${f.type}`)}</b>
                <p className="m-0 text-sm">{f.result}</p>
                <small className="text-muted-foreground">
                  <FollowUpMeta f={f} />
                </small>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

/** "actor · date · ນັດຄັ້ງຕໍ່ໄປ date" under a follow-up. */
export function FollowUpMeta({ f }: { f: FollowUpView }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.followUp',
  })
  const parts = [f.actor?.name ?? k('someone'), formatDate(f.contacted_at)]
  if (f.next_follow_up) parts.push(k('nextOn', { date: dmy(f.next_follow_up) }))
  return <>{parts.join(' · ')}</>
}
