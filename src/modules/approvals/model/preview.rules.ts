/** "ຜູ້ອະນຸມັດ" in a send dialog: the first names, then "+N" for the rest. */
export function approverText(names: readonly string[], max = 2): string {
  if (!names.length) return '—'
  const shown = names.slice(0, max).join(', ')
  return names.length > max ? `${shown} +${names.length - max}` : shown
}
