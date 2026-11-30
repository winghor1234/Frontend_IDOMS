import { listTimeZones } from '@/shared/lib/timezones'

/**
 * Every IANA zone, adapted for `staticComboboxSource`. Underscores are an encoding
 * artefact of the tz database, not something to read — "Asia/Ho Chi Minh" scans.
 */
export function timezoneOptions(): { value: string; label: string }[] {
  return listTimeZones().map((zone) => ({
    value: zone,
    label: zone.replace(/_/g, ' '),
  }))
}

/**
 * Local by design, NOT shared with branches.
 *
 * The ORG locale is the workspace-wide formatting default, so it offers the five regional
 * formats the product supports — independent of which interface languages the portal ships
 * (English and Lao). A branch's locale is a per-site override and its own
 * three-item list is a separate product decision — today it omits Vietnamese and
 * Chinese, which would leave a Vietnamese org unable to set its own locale. Repeating
 * five lines beats coupling the two modules together.
 */
export const ORGANIZATION_LOCALE_OPTIONS = [
  { value: 'lo-LA', label: 'ລາວ · Lao (lo-LA)' },
  { value: 'en-US', label: 'English (en-US)' },
  { value: 'th-TH', label: 'ไทย · Thai (th-TH)' },
  { value: 'vi-VN', label: 'Tiếng Việt (vi-VN)' },
  { value: 'zh-CN', label: '中文 · Chinese (zh-CN)' },
]
