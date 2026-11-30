// Best-effort stringify for a value that isn't already a string — `String({...})` /
// `String([...])` prints the literal text "[object Object]", which is worse than no
// message at all, so try JSON first and only fall back to `String` if it isn't
// serializable (e.g. contains a circular reference).
function stringifyUnknown(value: unknown): string {
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export function toErrorMessage(err: unknown) {
  if (!err) return ''
  if (typeof err === 'string') return err
  if (typeof err === 'object' && err && 'message' in (err as any)) {
    const message = (err as any).message
    if (typeof message === 'string') return message
    // `message` is itself a nested object/array (e.g. a raw validation payload
    // shaped like `{ message: { field: ['...'] } }`) — stringify it instead of
    // trusting `String(message)` to produce something readable.
    return stringifyUnknown(message)
  }
  return stringifyUnknown(err)
}
