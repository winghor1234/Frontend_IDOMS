import { useState } from 'react'
import { useDebounce } from '@/core/hooks/use-debounce'

export type SortOrder = 'asc' | 'desc'

/** What a list endpoint receives: `?q=…&sort=…&order=…` (backend `sortQuery`). */
export interface ListQuery<F extends string> {
  q?: string
  sort: F
  order: SortOrder
}


export function filterAndSort<T, F extends string>(
  items: readonly T[],
  query: ListQuery<F>,
  text: (item: T) => string,
  value: Record<F, (item: T) => string | number>
): T[] {
  const needle = query.q?.toLocaleLowerCase()
  const kept = needle
    ? items.filter((i) => text(i).toLocaleLowerCase().includes(needle))
    : [...items]
  const key = value[query.sort]
  const dir = query.order === 'asc' ? 1 : -1
  return kept.sort((a, b) => {
    const x = key(a)
    const y = key(b)
    return (
      (typeof x === 'number' && typeof y === 'number'
        ? x - y
        : String(x).localeCompare(String(y))) * dir
    )
  })
}

/**
 * Search + sort state for any list page. `search` is what the box shows; `query` carries the
 * debounced text, so typing does not fire a request per key.
 */
export function useListControls<F extends string>(
  defaultSort: F,
  defaultOrder: SortOrder = 'desc'
) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<F>(defaultSort)
  const [order, setOrder] = useState<SortOrder>(defaultOrder)
  const q = useDebounce(search.trim(), 300)

  const query: ListQuery<F> = { q: q || undefined, sort, order }

  return {
    search,
    setSearch,
    sort,
    order,
    setSort,
    setOrder,
    /** True while a search narrows the list (to tell "no results" from "no data yet"). */
    isFiltered: q !== '',
    query,
  }
}
