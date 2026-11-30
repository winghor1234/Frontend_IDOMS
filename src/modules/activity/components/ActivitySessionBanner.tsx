import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import { deviceIcon } from '@/shared/lib/device-format'

import type { ActivityItem } from '../model/types'

/**
 * "You are looking at one sign-in" — shown whenever `?session_id=` is in the URL.
 *
 * Without it, arriving via the detail pane's session link looks like a broken empty
 * filter: the feed silently loses 90% of its rows and nothing on screen says why. The
 * device line is read off the first row rather than fetched, so the banner costs no
 * extra request and is still specific enough to recognise ("that was the Chrome laptop").
 */
export function ActivitySessionBanner({
  firstItem,
  total,
  onClear,
}: {
  firstItem: ActivityItem | undefined
  total: number
  onClear: () => void
}) {
  const { t } = useTranslation()
  const DeviceIcon = deviceIcon(firstItem?.device_type)

  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-primary/25 bg-primary/[0.06] px-3 py-2 text-[12.5px]">
      <DeviceIcon className="size-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1">
        {t('modules.activity.session.banner', { count: total })}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 shrink-0 gap-1 text-muted-foreground"
        onClick={onClear}
      >
        <X className="size-3" aria-hidden />
        {t('modules.activity.filter.clear')}
      </Button>
    </div>
  )
}
