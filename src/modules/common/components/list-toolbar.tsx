import { ArrowDownWideNarrow, ArrowUpNarrowWide, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import type { SortOrder } from '../hooks/use-list-controls'
import { SimpleSelect } from './field'

/** Search box with an icon and a clear button. */
export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.common' })
  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? k('search')}
        aria-label={placeholder ?? k('search')}
        className="pr-9 pl-9"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={k('clearSearch')}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

/** Field picker + an asc/desc toggle. */
export function SortSelect<F extends string>({
  sort,
  order,
  options,
  onSort,
  onOrder,
}: {
  sort: F
  order: SortOrder
  options: ReadonlyArray<{ value: F; label: string }>
  onSort: (v: F) => void
  onOrder: (v: SortOrder) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.common' })
  const label = order === 'asc' ? k('sortAsc') : k('sortDesc')
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <span className="hidden text-muted-foreground text-sm sm:inline">
        {k('sortBy')}
      </span>
      <div className="w-44">
        <SimpleSelect value={sort} onChange={onSort} options={options} />
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        title={label}
        aria-label={label}
        onClick={() => onOrder(order === 'asc' ? 'desc' : 'asc')}
      >
        {order === 'asc' ? (
          <ArrowUpNarrowWide className="h-4 w-4" />
        ) : (
          <ArrowDownWideNarrow className="h-4 w-4" />
        )}
      </Button>
    </div>
  )
}

/** One row: search on the left, sort on the right; stacks on a phone. */
export function ListToolbar({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      {children}
    </div>
  )
}
