import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { useIsMobile } from '@/core/hooks/use-mobile'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '@/shared/components/ui/pagination'
import { Separator } from '@/shared/components/ui/separator'
import { PAGE_SIZE_OPTIONS } from './page-size-options'
import { PageSizeSelect } from './page-size-select'
import { ELLIPSIS, getPaginationRange } from './pagination-range'

export interface PaginationBarProps {
  /** 1-indexed current page. */
  page: number
  pageCount: number
  /** Omit when the caller has no total-item count (falls back to "Page X of Y"). */
  totalCount?: number
  onPageChange: (page: number) => void
  /** Omit together with `onPageSizeChange` to hide the rows-per-page control. */
  pageSize?: number
  pageSizeOptions?: readonly number[]
  onPageSizeChange?: (size: number) => void
  className?: string
}

export function PaginationBar({
  page,
  pageCount,
  totalCount,
  onPageChange,
  pageSize,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  onPageSizeChange,
  className,
}: PaginationBarProps) {
  const { t } = useTranslation()
  const isMobile = useIsMobile()
  const hasMultiplePages = pageCount > 1
  const showSizeSelect =
    pageSize !== undefined && onPageSizeChange !== undefined

  const [jumpValue, setJumpValue] = React.useState(String(page))
  // Only re-syncs when `page` itself changes (prev/next/pill/committed jump) — never
  // clobbers what the user is mid-typing, since that doesn't touch the `page` prop.
  React.useEffect(() => {
    setJumpValue(String(page))
  }, [page])

  // Matches the pre-redesign ReportPagination behavior: a caller with neither a size
  // selector nor more than one page (e.g. a short embedded list) renders nothing.
  if (!showSizeSelect && !hasMultiplePages) return null

  const start =
    totalCount === undefined || totalCount === 0
      ? 0
      : (page - 1) * (pageSize ?? totalCount) + 1
  const end =
    totalCount === undefined
      ? 0
      : Math.min(page * (pageSize ?? totalCount), totalCount)

  const range = getPaginationRange(page, pageCount, isMobile ? 0 : 1)
  const buttonClass = isMobile
    ? 'h-10 min-w-10 p-0 touch-manipulation'
    : 'h-8 w-8 p-0'

  const commitJump = () => {
    const parsed = Number(jumpValue)
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= pageCount) {
      if (parsed !== page) onPageChange(parsed)
    } else {
      setJumpValue(String(page))
    }
  }

  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-card px-3 py-3 sm:px-4',
        className
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
          {showSizeSelect && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="pagination-page-size"
                className="text-brand-sm font-medium text-muted-foreground whitespace-nowrap"
              >
                {t(isMobile ? 'dataTable.perPage' : 'dataTable.rowsPerPage')}
              </label>
              <PageSizeSelect
                id="pagination-page-size"
                value={pageSize}
                options={pageSizeOptions}
                onChange={(next) => onPageSizeChange?.(next)}
                triggerClassName={
                  isMobile
                    ? 'h-9 min-w-[64px] touch-manipulation'
                    : 'h-8 w-[70px]'
                }
              />
            </div>
          )}

          {showSizeSelect && (
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
          )}

          <div className="text-brand-sm text-muted-foreground">
            {totalCount === undefined ? (
              <span className="font-medium text-foreground tabular-nums">
                {t('dataTable.pageXofY', { page, total: pageCount })}
              </span>
            ) : totalCount === 0 ? (
              <span>{t('dataTable.noResults')}</span>
            ) : hasMultiplePages ? (
              <span>
                {t(isMobile ? 'dataTable.showingMobile' : 'dataTable.showing', {
                  start,
                  end,
                  total: totalCount,
                })}
              </span>
            ) : (
              <span>
                {t(
                  totalCount === 1
                    ? 'dataTable.resultOne'
                    : 'dataTable.resultOther',
                  { count: totalCount }
                )}
              </span>
            )}
          </div>
        </div>

        {hasMultiplePages && (
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <Pagination className="mx-0 w-auto">
              <PaginationContent className="gap-1">
                <PaginationItem>
                  <Button
                    variant="outline"
                    size="icon"
                    className="hidden lg:flex"
                    onClick={() => onPageChange(1)}
                    disabled={page <= 1}
                  >
                    <span className="sr-only">{t('dataTable.firstPage')}</span>
                    <ChevronsLeftIcon className="size-4" />
                  </Button>
                </PaginationItem>
                <PaginationItem>
                  <Button
                    variant="outline"
                    size="icon"
                    className={buttonClass}
                    onClick={() => onPageChange(page - 1)}
                    disabled={page <= 1}
                  >
                    <span className="sr-only">
                      {t('dataTable.previousPage')}
                    </span>
                    <ChevronLeftIcon className="size-4" />
                  </Button>
                </PaginationItem>

                {range.map((item, idx) =>
                  item === ELLIPSIS ? (
                    // biome-ignore lint/suspicious/noArrayIndexKey: at most two static ellipses, never reordered
                    <PaginationItem key={`ellipsis-${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={item}>
                      <Button
                        type="button"
                        variant={item === page ? 'default' : 'ghost'}
                        size="icon"
                        className={cn(
                          buttonClass,
                          'rounded-full',
                          item === page
                            ? 'font-semibold'
                            : 'text-muted-foreground'
                        )}
                        aria-current={item === page ? 'page' : undefined}
                        aria-label={t('dataTable.pageAriaLabel', {
                          page: item,
                        })}
                        onClick={() => onPageChange(item)}
                      >
                        {item}
                      </Button>
                    </PaginationItem>
                  )
                )}

                <PaginationItem>
                  <Button
                    variant="outline"
                    size="icon"
                    className={buttonClass}
                    onClick={() => onPageChange(page + 1)}
                    disabled={page >= pageCount}
                  >
                    <span className="sr-only">{t('dataTable.nextPage')}</span>
                    <ChevronRightIcon className="size-4" />
                  </Button>
                </PaginationItem>
                <PaginationItem>
                  <Button
                    variant="outline"
                    size="icon"
                    className="hidden lg:flex"
                    onClick={() => onPageChange(pageCount)}
                    disabled={page >= pageCount}
                  >
                    <span className="sr-only">{t('dataTable.lastPage')}</span>
                    <ChevronsRightIcon className="size-4" />
                  </Button>
                </PaginationItem>
              </PaginationContent>
            </Pagination>

            <Separator orientation="vertical" className="hidden h-5 sm:block" />

            <div className="hidden items-center gap-2 sm:flex">
              <label
                htmlFor="pagination-jump"
                className="text-brand-sm font-medium text-muted-foreground whitespace-nowrap"
              >
                {t('dataTable.goToPage')}
              </label>
              <Input
                id="pagination-jump"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label={t('dataTable.goToPageAria')}
                className="h-8 w-14 px-2 text-center tabular-nums"
                value={jumpValue}
                onChange={(e) =>
                  setJumpValue(e.target.value.replace(/\D/g, ''))
                }
                onBlur={commitJump}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur()
                  }
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
