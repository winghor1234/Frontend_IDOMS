import { useState } from 'react'

/** Ticked rows of a list (by id): tick one, tick / untick every row shown, clear. */
export function useRowSelection() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const toggle = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const toggleAll = (ids: readonly string[], on: boolean) =>
    setSelected((cur) => {
      const next = new Set(cur)
      for (const id of ids) on ? next.add(id) : next.delete(id)
      return next
    })
  const clear = () => setSelected(new Set())
  return { selected, toggle, toggleAll, clear }
}
