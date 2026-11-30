import { useTranslation } from 'react-i18next'

import type { TrashResource } from './types'

/**
 * Singular and plural display names for a resource, from the shared `trash.resources.*` map.
 *
 * Lives here rather than in each module's bundle so the Trash copy reads the same however the
 * user arrived at it, and so adding a resource is one line in five files instead of a new key
 * in fourteen module bundles. The key is quoted because `sales-channels` has a hyphen.
 */
export function useResourceName(resource: TrashResource) {
  const { t } = useTranslation()
  return {
    one: t(`trash.resources.${resource}.one`),
    other: t(`trash.resources.${resource}.other`),
  }
}
