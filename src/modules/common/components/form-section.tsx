import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** A numbered form card with its icon tile (design form `.sec`). */
export function FormSection({
  n,
  icon: Icon,
  title,
  hint,
  children,
}: {
  n: number
  icon: LucideIcon
  title: string
  hint: string
  children: ReactNode
}) {
  return (
    <section className="rounded-lg border bg-card p-5">
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon aria-hidden className="size-5" />
        </span>
        <div>
          <h2 className="m-0 font-bold text-base">
            {n}. {title}
          </h2>
          <p className="m-0 text-muted-foreground text-sm">{hint}</p>
        </div>
      </header>
      {children}
    </section>
  )
}
