import { CloudCheck, Fingerprint, MoreHorizontal, Trash2 } from 'lucide-react'

import { formatDateTime, formatRelative } from '@/core/utils/date'
import type { BiometricDevice } from '@/core/webauthn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'

/** "Added 3 March · last used 10 minutes ago", or just the first half if never used. */
function metaLine(device: BiometricDevice): string {
  return [
    `Added ${formatDateTime(device.created_at)}`,
    device.last_used_at
      ? `last used ${formatRelative(device.last_used_at)}`
      : 'never used',
  ].join(' · ')
}

/**
 * One registered device. Mirrors `SessionRow` on purpose — the two lists sit on the same
 * screen and describe the same physical devices, so they should read the same way.
 */
export function PasskeyRow({
  device,
  onRemove,
  removing,
}: {
  device: BiometricDevice
  onRemove: () => void
  removing: boolean
}) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&>svg]:size-[1.05rem]"
          aria-hidden
        >
          <Fingerprint />
        </span>
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-medium">{device.device_name}</p>
            {/* A synced passkey survives losing the device it was created on — worth
                saying, because it changes what "remove" actually costs the user. */}
            {device.backed_up ? (
              <Badge variant="muted" size="sm" leadingIcon={<CloudCheck />}>
                Synced
              </Badge>
            ) : null}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {metaLine(device)}
          </p>
        </div>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${device.device_name}`}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            variant="destructive"
            disabled={removing}
            onSelect={onRemove}
          >
            <Trash2 className="size-4" />
            Remove device
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
