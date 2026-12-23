import { cn } from '@/core/utils/cn'

/** The sticky bottom bar of a form: a status line on the left, the actions on the right. */
export function SaveBar({
  status,
  ready,
  children,
}: {
  status: React.ReactNode
  /** Green when ready, amber while something is missing. */
  ready: boolean
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-3 py-3 backdrop-blur md:px-6 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
        <span
          className={cn(
            'mr-auto w-full text-sm sm:w-auto',
            ready ? 'text-(--tone-ok)' : 'text-(--tone-warn)'
          )}
        >
          {status}
        </span>
        {children}
      </div>
    </div>
  )
}
