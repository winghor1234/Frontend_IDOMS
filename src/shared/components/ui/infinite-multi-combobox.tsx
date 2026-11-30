import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Check, ChevronsUpDown, Loader2, Search, X } from 'lucide-react'
import * as React from 'react'
import { useDebouncedCallback } from '@/core/hooks/use-debounce'
import { cn } from '@/core/utils/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shared/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover'

export interface InfiniteMultiComboboxProps<T> {
  queryKey: Array<string>
  queryFn: (params: {
    search: string
    pageParam: number
  }) => Promise<{ items: Array<T>; nextPage: number | null }>
  /**
   * Resolves values this control has not seen an item for — a seeded edit form, a restored
   * draft. Called once per set of unknown ids, never again on a toggle: every item that
   * arrives, through a page or through this, is remembered for as long as the control lives.
   */
  preloadQueryFn: (ids: string[]) => Promise<Array<T>>
  getLabel: (item: T) => string
  getValue: (item: T) => string
  getDisabled?: (item: T) => boolean
  /**
   * Muted secondary text after the label, on list rows AND chips — for what tells two
   * same-labelled items apart (a branch, a code). Chips would otherwise read identically.
   */
  getDetail?: (item: T) => string | null | undefined
  values: string[]
  onValuesChange: (values: string[]) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  loadingMessage?: string
  /** Trigger text once something is chosen, e.g. "3 selected". */
  summary?: (count: number) => string
  /** Accessible name of a chip's remove button, e.g. "Remove {name}". */
  removeLabel?: (item: T) => string
  disabled?: boolean
  className?: string
  /** Target of the field label's `htmlFor` — without it the label is decorative. */
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

/**
 * A server-searched multi-select: the single `InfiniteCombobox`'s popover, list and paging,
 * with a set of values instead of one and the chosen items rendered as chips beneath the
 * trigger. Items are cached by value so a chip keeps its label after its row has scrolled
 * out of the fetched pages — and so the preload for seeded values runs once, not per toggle.
 */
export function InfiniteMultiCombobox<T>({
  queryKey,
  queryFn,
  preloadQueryFn,
  getLabel,
  getValue,
  getDisabled,
  getDetail,
  values,
  onValuesChange,
  placeholder = 'Select...',
  searchPlaceholder = 'Type to search...',
  emptyMessage = 'No results found',
  loadingMessage = 'Loading...',
  summary,
  removeLabel,
  disabled,
  className,
  id,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
}: InfiniteMultiComboboxProps<T>) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')
  const [known, setKnown] = React.useState<Map<string, T>>(() => new Map())
  const parentRef = React.useRef<HTMLDivElement>(null)

  const debounced = useDebouncedCallback(
    (...args: Array<unknown>) => setSearch(args[0] as string),
    500
  )

  const remember = React.useCallback(
    (items: T[]) => {
      setKnown((prev) => {
        const fresh = items.filter((item) => !prev.has(getValue(item)))
        if (fresh.length === 0) return prev
        const next = new Map(prev)
        for (const item of fresh) next.set(getValue(item), item)
        return next
      })
    },
    [getValue]
  )

  const missing = values.filter((v) => !known.has(v))
  const { data: preloaded } = useQuery({
    queryKey: [...queryKey, 'preload', [...missing].sort()],
    queryFn: () => preloadQueryFn(missing),
    enabled: missing.length > 0,
    staleTime: Number.POSITIVE_INFINITY,
  })
  React.useEffect(() => {
    if (preloaded) remember(preloaded)
  }, [preloaded, remember])

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetching } =
    useInfiniteQuery({
      queryKey: [...queryKey, search],
      queryFn: ({ pageParam = 1 }) => queryFn({ search, pageParam }),
      getNextPageParam: (lastPage) => lastPage.nextPage,
      initialPageParam: 1,
      enabled: open,
      refetchOnWindowFocus: false,
    })
  const items = React.useMemo(
    () => (data ? data.pages.flatMap((page) => page.items) : []),
    [data]
  )
  React.useEffect(() => {
    if (items.length) remember(items)
  }, [items, remember])

  const rowVirtualizer = useVirtualizer({
    count: hasNextPage ? items.length + 1 : items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 42,
    overscan: 5,
  })
  // Memoised by the virtualizer — a stable reference until the visible window moves.
  const virtualItems = rowVirtualizer.getVirtualItems()
  React.useEffect(() => {
    const lastItem = virtualItems[virtualItems.length - 1]
    if (!lastItem) return
    if (
      lastItem.index >= items.length - 1 &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage()
    }
  }, [
    hasNextPage,
    fetchNextPage,
    items.length,
    isFetchingNextPage,
    virtualItems,
  ])

  const toggle = (value: string) =>
    onValuesChange(
      values.includes(value)
        ? values.filter((v) => v !== value)
        : [...values, value]
    )

  const handleOpenChange = (isOpen: boolean) => {
    if (disabled && isOpen) return
    setOpen(isOpen)
    if (!isOpen) setSearch('')
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            id={id}
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-describedby={ariaDescribedBy}
            aria-invalid={ariaInvalid}
            disabled={disabled}
            className={cn(
              'h-10 w-full justify-between rounded-lg px-3 font-normal text-sm',
              values.length === 0 && 'text-muted-foreground',
              className
            )}
          >
            <span className="min-w-0 flex-1 truncate text-left">
              {values.length > 0 && summary
                ? summary(values.length)
                : placeholder}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-xl border bg-popover p-0 shadow-lg"
          align="start"
          sideOffset={6}
        >
          <Command
            shouldFilter={false}
            className="rounded-xl border-0 bg-transparent"
          >
            <CommandInput
              placeholder={searchPlaceholder}
              className="h-11"
              onValueChange={(v: string) => debounced(v)}
            />
            <CommandList
              ref={parentRef}
              className="max-h-[min(320px,70vh)] overflow-auto overflow-x-hidden py-1.5"
              role="listbox"
            >
              {isFetching && items.length === 0 ? (
                <CommandEmpty className="flex items-center justify-center gap-2 py-8 text-muted-foreground text-sm">
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  {loadingMessage}
                </CommandEmpty>
              ) : null}
              {!isFetching && items.length === 0 ? (
                <CommandEmpty className="flex items-center justify-center gap-2 py-8 text-muted-foreground text-sm">
                  <Search className="size-4" aria-hidden />
                  {emptyMessage}
                </CommandEmpty>
              ) : null}
              <CommandGroup>
                <div
                  style={{
                    height: rowVirtualizer.getTotalSize(),
                    width: '100%',
                    position: 'relative',
                  }}
                >
                  {virtualItems.map((virtualRow) => {
                    const item = items[virtualRow.index]
                    const rowStyle: React.CSSProperties = {
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                    }
                    if (item === undefined) {
                      return (
                        <div
                          key={virtualRow.index}
                          data-index={virtualRow.index}
                          ref={rowVirtualizer.measureElement}
                          style={rowStyle}
                          className="flex items-center justify-center gap-2 px-3 py-3 text-muted-foreground text-xs"
                        >
                          {hasNextPage ? (
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden
                            />
                          ) : null}
                        </div>
                      )
                    }
                    const value = getValue(item)
                    const selected = values.includes(value)
                    return (
                      <div
                        key={virtualRow.index}
                        data-index={virtualRow.index}
                        ref={rowVirtualizer.measureElement}
                        style={rowStyle}
                      >
                        <CommandItem
                          value={value}
                          onSelect={() => toggle(value)}
                          disabled={getDisabled ? getDisabled(item) : false}
                          role="option"
                          aria-selected={selected}
                          className={cn(
                            'mx-1.5 flex min-h-[42px] cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5',
                            'data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60',
                            selected && 'bg-primary/10 font-medium'
                          )}
                        >
                          <span className="flex min-w-0 flex-1 items-baseline gap-2">
                            <span className="min-w-0 truncate">
                              {getLabel(item)}
                            </span>
                            {getDetail?.(item) ? (
                              <span className="truncate text-muted-foreground text-xs">
                                {getDetail(item)}
                              </span>
                            ) : null}
                          </span>
                          <Check
                            className={cn(
                              'ml-auto size-4 shrink-0 text-primary',
                              selected ? 'opacity-100' : 'opacity-0'
                            )}
                            aria-hidden
                          />
                        </CommandItem>
                      </div>
                    )
                  })}
                </div>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {values.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {values.map((value) => {
            const item = known.get(value)
            return (
              <li key={value}>
                <Badge
                  variant="secondary"
                  className="gap-1 py-0.5 pr-1 pl-2.5 font-medium text-xs"
                >
                  <span className="max-w-[16rem] truncate">
                    {item ? getLabel(item) : loadingMessage}
                  </span>
                  {item && getDetail?.(item) ? (
                    <span className="max-w-[12rem] truncate font-normal text-muted-foreground">
                      {getDetail(item)}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={
                      item && removeLabel
                        ? removeLabel(item)
                        : `Remove ${item ? getLabel(item) : value}`
                    }
                    onClick={() => toggle(value)}
                    className="ml-0.5 rounded-full p-0.5 transition-colors hover:bg-muted-foreground/20 disabled:pointer-events-none"
                  >
                    <X className="size-3" aria-hidden />
                  </button>
                </Badge>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
