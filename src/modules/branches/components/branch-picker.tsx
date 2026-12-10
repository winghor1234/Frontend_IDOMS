import { useTranslation } from 'react-i18next'
import { SimpleSelect } from '@/modules/common/components/field'
import { useBranchOptions } from '../api/queries'

const NONE = 'none'

/**
 * Active branches, plus "no branch". A saved branch that was since switched off stays
 * visible under its name, so an old record still shows and saves it.
 */
export function BranchPicker({
  id,
  value,
  current,
  onChange,
}: {
  id?: string
  /** Branch id, '' = none. */
  value: string
  /** The record's saved branch, kept even when inactive. */
  current?: { id: string; name: string } | null
  onChange: (id: string) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches.picker',
  })
  const options = (useBranchOptions().data ?? []).map((b) => ({
    value: b.id,
    label: b.name,
  }))
  if (current && !options.some((o) => o.value === current.id))
    options.unshift({
      value: current.id,
      label: `${current.name} ${k('inactive')}`,
    })
  return (
    <SimpleSelect
      id={id}
      value={value || NONE}
      onChange={(v) => onChange(v === NONE ? '' : v)}
      options={[{ value: NONE, label: k('none') }, ...options]}
    />
  )
}
