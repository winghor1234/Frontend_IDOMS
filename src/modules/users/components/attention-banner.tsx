import { AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import { ATTENTION, type Attention, type UserStats } from '../model/types'

const COUNT: Record<Attention, keyof UserStats> = {
  mfa_off: 'mfa_off',
  invite_expired: 'invite_expired',
}

/** "ຕ້ອງກວດເບິ່ງ": quick filters for accounts that need the administrator. */
export function AttentionBanner({
  stats,
  value,
  onPick,
}: {
  stats: UserStats | undefined
  value?: Attention
  onPick: (a: Attention | undefined) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.attention',
  })
  const items = ATTENTION.filter((a) => (stats?.[COUNT[a]] ?? 0) > 0)
  if (!items.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-(--tone-warn-line) bg-(--tone-warn-bg) px-3 py-2 text-(--tone-warn)">
      <AlertTriangle aria-hidden className="size-4" />
      <b className="grow text-sm">{k('title')}</b>
      {items.map((a) => (
        <Button
          key={a}
          size="sm"
          variant="outline"
          aria-pressed={value === a}
          className="bg-card aria-pressed:border-primary aria-pressed:text-primary"
          onClick={() => onPick(value === a ? undefined : a)}
        >
          {k(a, { n: stats?.[COUNT[a]] ?? 0 })}
        </Button>
      ))}
    </div>
  )
}
