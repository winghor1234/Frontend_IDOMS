/** One pill of the prototype's `.tabs` row; the pressed one is filled dark. */
export function PillButton({
  pressed,
  onClick,
  disabled,
  children,
}: {
  pressed: boolean
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      disabled={disabled}
      className="rounded-full border bg-background px-3.5 py-1.5 text-muted-foreground text-sm disabled:cursor-not-allowed disabled:opacity-60 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
    >
      {children}
    </button>
  )
}

/**
 * The prototype's `.tabs` toggle row: pill buttons, the pressed one filled dark. Single choice
 * by default; `multi` toggles each value in and out of the selection.
 */
export function Pills<T extends string | number>({
  options,
  value,
  onChange,
  label,
  disabled,
  hint,
}: {
  options: ReadonlyArray<{ value: T; label: string }>
  value: T | null | readonly T[]
  onChange: (v: T) => void
  label: string
  disabled?: boolean
  /** Shown under the row, e.g. why it is locked. */
  hint?: string
}) {
  const pressed = (v: T) =>
    Array.isArray(value) ? value.includes(v) : value === v
  return (
    <fieldset className="m-0 space-y-2 border-0 p-0 sm:col-span-2">
      <legend className="mb-2 p-0 font-bold text-sm">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <PillButton
            key={String(o.value)}
            pressed={pressed(o.value)}
            onClick={() => onChange(o.value)}
            disabled={disabled}
          >
            {o.label}
          </PillButton>
        ))}
      </div>
      {hint && <p className="m-0 text-muted-foreground text-xs">{hint}</p>}
    </fieldset>
  )
}
