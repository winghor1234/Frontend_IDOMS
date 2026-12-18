import { cn } from '@/core/utils/cn'

/** A titled card: header (title + optional side text) over a padded body. */
export function Card({
  title,
  side,
  children,
}: {
  title: string
  side?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="rounded-lg border bg-card">
      <header className="flex items-center gap-2 border-b px-4 py-3">
        <h2 className="m-0 font-semibold text-base">{title}</h2>
        {side && (
          <div className="ml-auto text-muted-foreground text-sm">{side}</div>
        )}
      </header>
      <div className="p-4">{children}</div>
    </section>
  )
}

/** A thin horizontal bar filled to `pct` %. */
export function Meter({ pct, className }: { pct: number; className: string }) {
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
      <div
        className={cn('h-full rounded-full', className)}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
