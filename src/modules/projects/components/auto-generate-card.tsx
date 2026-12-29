import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { usePutSchedule } from '../api/queries'
import type { ProjectDetail, ProjectSchedule } from '../model/types'

/**
 * ການສ້າງພັນທະອັດຕະໂນມັດ — after the first obligation is approved, the system creates every
 * next cycle (section 5 frequency). Shows the next cycle and lets tracking pause / resume it.
 */
export function AutoGenerateCard({
  p,
  s,
  canManage,
}: {
  p: ProjectDetail
  s: ProjectSchedule
  canManage: boolean
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.autoGen',
  })
  const put = usePutSchedule(p.id)
  const started = s.next_cycle_start !== null
  const on = s.auto_generate

  async function toggle() {
    try {
      await put.mutateAsync({ auto_generate: !on })
      toast.success(on ? k('paused') : k('resumed'))
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{k('title')}</CardTitle>
        <Chip tone={!on || s.stopped ? 'warn' : started ? 'ok' : 'muted'}>
          {!on
            ? k('off')
            : s.stopped
              ? k('stopped')
              : started
                ? k('on')
                : k('waiting')}
        </Chip>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="m-0 text-muted-foreground">
          {s.stopped && s.stop
            ? k(`stoppedHint.${s.stop.reason}`, { date: dmy(s.stop.date) })
            : started && on
              ? k('next', {
                  date: dmy(s.next_cycle_start),
                  cycle: t(`modules.projects.schedule.freq.${s.frequency}`),
                })
              : started
                ? k('pausedHint')
                : k('waitingHint')}
        </p>
        {s.cycle_start && (
          <p className="m-0 text-muted-foreground">
            {k(`cycleStart.${s.cycle_start.mode}`, {
              date: dmy(s.cycle_start.date),
            })}
          </p>
        )}
        {s.stop && !s.stopped && (
          <p className="m-0 text-muted-foreground">
            {k(`until.${s.stop.reason}`, { date: dmy(s.stop.date) })}
          </p>
        )}
        {canManage && started && (
          <Button
            size="sm"
            variant="outline"
            disabled={put.isPending}
            onClick={toggle}
          >
            {put.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {on ? k('pause') : k('resume')}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
