import { SimpleSelect } from '@/modules/common/components/field'

const ALL = '_all'

/** A list filter with an "all" choice first (undefined = no filter). */
export function FilterSelect<T extends string>({
  value,
  allLabel,
  options,
  label,
  onChange,
}: {
  value: T | undefined
  allLabel: string
  options: readonly T[]
  label: (v: T) => string
  onChange: (v: T | undefined) => void
}) {
  return (
    <div className="w-44">
      <SimpleSelect
        value={value ?? ALL}
        onChange={(v) => onChange(v === ALL ? undefined : (v as T))}
        options={[
          { value: ALL, label: allLabel },
          ...options.map((o) => ({ value: o, label: label(o) })),
        ]}
      />
    </div>
  )
}
