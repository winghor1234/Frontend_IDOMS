import { useTranslation } from 'react-i18next'
import { SimpleSelect } from '@/modules/common/components/field'
import { useBranchOptions } from '../api/queries'

const NONE = 'none'

/**
 * Active branches, plus an empty choice when `none` names it. A saved branch that was since
 * switched off stays visible under its name, so an old record still shows and saves it.
 */
export function BranchPicker({
  id,
  value,
  current,
  none,
  mine = false,
  onChange,
}: {
  id?: string
  /** Branch id, '' = none. */
  value: string
  /** The record's saved branch, kept even when inactive. */
  current?: { id: string; name: string } | null
  /** Label of the empty choice (e.g. "ທຸກສາຂາ"); omit when a branch must be chosen. */
  none?: string
  /** Only the branches the user may file a business under. */
  mine?: boolean
  onChange: (id: string) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches.picker',
  })
  const options = (useBranchOptions(mine).data ?? []).map((b) => ({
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
      options={none ? [{ value: NONE, label: none }, ...options] : options}
    />
  )
}
