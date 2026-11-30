import { ChevronsDownUpIcon, ChevronsUpDownIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'

import type { ExpandAllApi } from './use-expand-all'

/**
 * The bulk expand/collapse toggle for a grouped `DataTable`.
 *
 * Owns its own copy, unlike `ViewModeToggle`: "Expand all" is table chrome of the same class
 * as "Rows per page", not module copy, so it reads from the shared `dataTable.*` namespace
 * that `pagination-bar` and `table-filter-chips` already use.
 */
export function ExpandAllButton({ api }: { api: ExpandAllApi }) {
  const { t } = useTranslation()

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={api.toggleExpandAll}
      leadingIcon={
        api.isAllExpanded ? <ChevronsDownUpIcon /> : <ChevronsUpDownIcon />
      }
    >
      {t(api.isAllExpanded ? 'dataTable.collapseAll' : 'dataTable.expandAll')}
    </Button>
  )
}
