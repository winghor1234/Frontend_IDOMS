import { useTranslation } from 'react-i18next'

import {
  ListToolbar,
  SearchInput,
  SortSelect,
} from '@/modules/common/components/list-toolbar'
import type { useListControls } from '@/modules/common/hooks/use-list-controls'
import { PAYMENT_SORT_FIELDS, type PaymentSortField } from '../model/types'

/** Search + sort for the payments and receipts lists. */
export function PaymentToolbar({
  list,
}: {
  list: ReturnType<typeof useListControls<PaymentSortField>>
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  return (
    <ListToolbar>
      <SearchInput
        value={list.search}
        onChange={list.setSearch}
        placeholder={k('search')}
      />
      <SortSelect
        sort={list.sort}
        order={list.order}
        options={PAYMENT_SORT_FIELDS.map((f) => ({
          value: f,
          label: k(`sort.${f}`),
        }))}
        onSort={list.setSort}
        onOrder={list.setOrder}
      />
    </ListToolbar>
  )
}
