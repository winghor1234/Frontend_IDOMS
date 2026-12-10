import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'

/** "ສະແດງ 1–20 ຈາກ 57" and previous / next (1-based pages). */
export function ListPager({
  page,
  pageSize,
  shown,
  total,
  onPage,
}: {
  page: number
  pageSize: number
  /** Rows on this page. */
  shown: number
  total: number
  onPage: (page: number) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.common.list',
  })
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const from = (page - 1) * pageSize + 1
  return (
    <div className="flex items-center justify-between gap-2 border-t px-4 py-2.5 text-muted-foreground text-sm">
      <span>{k('shown', { from, to: from + shown - 1, total })}</span>
      {pages > 1 && (
        <span className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            {k('prev')}
          </Button>
          <span className="tabular-nums">
            {page} / {pages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
          >
            {k('next')}
          </Button>
        </span>
      )}
    </div>
  )
}
