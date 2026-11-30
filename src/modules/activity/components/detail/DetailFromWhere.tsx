import { useTranslation } from 'react-i18next'

import { CopyValue } from '@/shared/components/ui/copy-value'
import {
  clientAppLabelKey,
  deviceIcon,
  ipVersionLabel,
  networkLabelKey,
} from '@/shared/lib/device-format'

import type { ActivityDetail } from '../../model/types'
import { Fact, Section } from './detail-primitives'

/** `["Local network", "IPv4", "Admin portal"]` → "Local network · IPv4 · Admin portal". */
function joinDot(parts: Array<string | null | undefined>): string {
  return parts.filter(Boolean).join(' · ')
}

/**
 * The block that replaces the old two lines of raw log (`Network 127.0.0.1` /
 * `Browser curl/8.7.1`).
 *
 * Everything here is derived from the recorded user agent and IP, so it fills in for
 * rows written long before any of it was stored. Blanks stay blank: a missing city
 * renders nothing rather than "Unknown", because a log that invents facts is worth less
 * than one that admits what it doesn't know.
 */
export function DetailFromWhere({ detail }: { detail: ActivityDetail }) {
  const { t } = useTranslation()
  const { device, network, client } = detail

  const hasAnything =
    device.label || device.user_agent || network.ip_address || client.app
  if (!hasAnything) {
    return (
      <Section title={t('modules.activity.detail.fromWhere')}>
        <p className="text-[12.5px] text-muted-foreground">
          {t('modules.activity.detail.noDevice')}
        </p>
      </Section>
    )
  }

  const DeviceIcon = deviceIcon(device.type)
  const appKey = clientAppLabelKey(client.app)
  const appLabel = appKey
    ? t(appKey, { defaultValue: client.app_label ?? client.app ?? '' })
    : null

  return (
    <Section title={t('modules.activity.detail.fromWhere')}>
      <div className="flex items-center gap-3">
        <span className="icon-tile flex size-9 shrink-0 items-center justify-center rounded-lg">
          <DeviceIcon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13.5px]">
            {device.label ?? t('modules.activity.detail.unknownDevice')}
          </p>
          <p className="truncate text-[12px] text-muted-foreground">
            {joinDot([
              t(networkLabelKey(network.type), { defaultValue: network.label }),
              network.location ?? ipVersionLabel(network.ip_version),
              appLabel,
            ])}
          </p>
        </div>
        {device.is_bot && (
          <span className="ml-auto shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
            {t('device.type.bot')}
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        <Fact
          label={t('device.field.ip')}
          value={
            network.ip_address && (
              <CopyValue
                value={network.ip_address}
                className="font-mono text-[12px]"
              />
            )
          }
        />
        <Fact
          label={t('device.field.browser')}
          value={joinDot([device.browser, device.browser_version]) || null}
        />
        <Fact
          label={t('device.field.system')}
          value={joinDot([device.os, device.os_version]) || null}
        />
        <Fact label={t('device.field.engine')} value={device.engine} />
        <Fact label={t('device.field.model')} value={device.model} />
        <Fact label={t('device.field.appVersion')} value={client.version} />
      </div>
    </Section>
  )
}
