import {
  Bot,
  Globe,
  HelpCircle,
  Laptop,
  type LucideIcon,
  Monitor,
  Network,
  Smartphone,
  Tablet,
  Tv,
  Wifi,
} from 'lucide-react'

/**
 * Icons and i18n KEYS for device / network / client-app facts.
 *
 * Keys, not strings: the backend also computes English labels for these (see
 * `common/utils/device-view.ts`), which is right for `/platform/me` — an English-only
 * internal surface — and wrong for Activity, which is translated. Surfaces that
 * translate resolve the key from the raw enum and ignore the server's label; the enum
 * is the contract, the wording is ours.
 */

const DEVICE_ICONS: Record<string, LucideIcon> = {
  desktop: Monitor,
  mobile: Smartphone,
  tablet: Tablet,
  tv: Tv,
  bot: Bot,
  unknown: HelpCircle,
}

export function deviceIcon(type: string | null | undefined): LucideIcon {
  return DEVICE_ICONS[type ?? 'unknown'] ?? Laptop
}

const NETWORK_ICONS: Record<string, LucideIcon> = {
  LOOPBACK: Laptop,
  PRIVATE: Wifi,
  PUBLIC: Globe,
}

export function networkIcon(type: string | null | undefined): LucideIcon {
  return NETWORK_ICONS[type ?? ''] ?? Network
}

/**
 * `IPV4` → "IPv4". The backend stores the enum spelling; nobody writes it that way,
 * and it is the same word in every language, so it is cased here rather than
 * translated.
 */
export function ipVersionLabel(
  version: string | null | undefined
): string | null {
  if (!version) return null
  const upper = version.toUpperCase()
  if (upper === 'IPV4') return 'IPv4'
  if (upper === 'IPV6') return 'IPv6'
  return version
}

/** `device.type.*` — falls back to the `unknown` bucket, never to a raw enum. */
export function deviceTypeKey(type: string | null | undefined): string {
  return `device.type.${type && DEVICE_ICONS[type] ? type : 'unknown'}`
}

/** `device.network.*` — LOOPBACK | PRIVATE | PUBLIC, else `unknown`. */
export function networkLabelKey(type: string | null | undefined): string {
  return `device.network.${type && NETWORK_ICONS[type] ? type : 'unknown'}`
}

/**
 * `device.loginMethod.*` / `device.clientApp.*`.
 *
 * Both return null for a missing value, and both are looked up with the raw value as
 * `defaultValue` at the call site — a new sign-in method or a sixth app should show its
 * own name until this file learns about it, never a blank.
 */
export function loginMethodLabelKey(
  method: string | null | undefined
): string | null {
  return method ? `device.loginMethod.${method}` : null
}

export function clientAppLabelKey(
  app: string | null | undefined
): string | null {
  return app ? `device.clientApp.${app}` : null
}
