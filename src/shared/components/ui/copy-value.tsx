import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'

/**
 * Copy-to-clipboard for the values people actually paste elsewhere — an IP address, a
 * request id, a raw user agent.
 *
 * The icon stays invisible until hover so a grid of these reads as text, not as a wall
 * of buttons; the check mark is the only confirmation, held for 1.5s. A clipboard write
 * that fails (denied permission, insecure origin) is swallowed on purpose: there is
 * nothing useful to tell someone whose browser refused, and the value is still on screen
 * to select by hand.
 *
 * `alwaysShowIcon` opts out of the hover-reveal, and exists because hover does not happen
 * on a touchscreen: where copying IS the point of the screen — a value that has to be pasted
 * into another app on a phone — an affordance nobody can see is the same as no affordance. It stays opt-in so the default (a grid of
 * ids and user agents that should read as text) is unchanged.
 */
export function CopyValue({
  value,
  className,
  alwaysShowIcon = false,
}: {
  value: string
  className?: string
  alwaysShowIcon?: boolean
}) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const label = t('shared.copy.action', { defaultValue: 'Copy' })
  return (
    <button
      type="button"
      className={cn(
        'group inline-flex max-w-full items-start gap-1.5 text-left hover:text-primary',
        className
      )}
      onClick={() => {
        navigator.clipboard?.writeText(value).then(
          () => {
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
          },
          () => undefined
        )
      }}
      title={label}
      aria-label={`${label}: ${value}`}
    >
      <span className="min-w-0 break-all">{value}</span>
      {copied ? (
        <Check className="mt-0.5 size-3 shrink-0 text-success" />
      ) : (
        <Copy
          className={cn(
            'mt-0.5 size-3 shrink-0 transition-opacity group-hover:opacity-60',
            alwaysShowIcon ? 'opacity-60' : 'opacity-0'
          )}
        />
      )}
    </button>
  )
}
