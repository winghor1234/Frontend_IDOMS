/** A titled white card of this module, with an optional note or action on the right. */
export function Panel({
  title,
  aside,
  children,
}: {
  title: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="rounded-lg border bg-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="m-0 font-semibold text-base">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
