import type { ReactNode } from 'react'

/**
 * The two shapes every block in the detail pane is built from.
 *
 * Kept deliberately dumb — a titled band and a label/value line. The pane's job is to
 * read like a paragraph someone wrote, not like a form, so the primitives carry the
 * spacing and nothing else.
 */

export function Section({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="border-border/60 border-b px-5 py-4">
      <h4 className="mb-3 font-medium text-[11px] text-muted-foreground uppercase tracking-wider">
        {title}
      </h4>
      {children}
    </div>
  )
}

export function Row({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="grid grid-cols-[92px_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  )
}

/**
 * A fact in the two-column grid. Renders NOTHING when the value is missing — an
 * "Unknown" row is a fact the log does not have, and a pane full of them reads as
 * broken rather than as honest.
 */
export function Fact({
  label,
  value,
}: {
  label: string
  value: ReactNode | null | undefined
}) {
  if (value === null || value === undefined || value === '') return null
  return (
    <div className="min-w-0 space-y-0.5">
      <p className="text-[11px] text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      <div className="break-words text-[12.5px]">{value}</div>
    </div>
  )
}
