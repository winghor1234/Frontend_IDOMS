import { useTranslation } from 'react-i18next'

import {
  type ActionTone,
  actionTone,
  moduleIconFor,
  type ParsedPermission,
  type PermissionTag,
  parsePermission,
} from './permission-catalog'

/**
 * Resolves parsed permission structure into localized display strings, reading
 * the modular `roles.permissions.*` i18n bundle (registered in `../i18n`). Every
 * lookup carries a Title-Cased `defaultValue` so a missing key degrades to a
 * readable label instead of rendering a raw code or blank.
 */

export interface ResolvedPermission {
  code: string
  module: string
  resourceLabel: string
  actionLabel: string
  actionTone: ActionTone
  tags: PermissionTag[]
}

/** `users.barcode` / `permanent_delete` / `permanentDelete` → "Users barcode" … */
export function titleCase(raw: string): string {
  const spaced = raw
    .replace(/[._]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim()
  if (!spaced) return raw
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase()
}

/** i18n keys use `.` as a path separator — flatten dotted resource keys. */
function safeKey(resourceKey: string): string {
  return resourceKey.replace(/\./g, '_')
}

export function usePermissionLabels() {
  const { t } = useTranslation()

  const moduleLabel = (key: string) =>
    t(`roles.permissions.modules.${key}`, { defaultValue: titleCase(key) })

  const moduleDesc = (key: string) =>
    t(`roles.permissions.moduleDesc.${key}`, { defaultValue: '' })

  const tagLabel = (tag: PermissionTag) =>
    t(`roles.permissions.tags.${tag}`, { defaultValue: titleCase(tag) })

  const resolve = (
    code: string,
    description?: string | null
  ): ResolvedPermission => {
    const parsed: ParsedPermission = parsePermission(code, description)
    const resourceLabel = t(
      `roles.permissions.resources.${safeKey(parsed.resourceKey)}`,
      { defaultValue: titleCase(parsed.resourceKey) }
    )
    const actionLabel = t(`roles.permissions.actions.${parsed.action}`, {
      defaultValue: titleCase(parsed.action),
    })
    return {
      code,
      module: parsed.module,
      resourceLabel,
      actionLabel,
      actionTone: actionTone(parsed.action),
      tags: parsed.tags,
    }
  }

  return {
    moduleLabel,
    moduleDesc,
    moduleIcon: moduleIconFor,
    tagLabel,
    resolve,
  }
}
