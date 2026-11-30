/** No 0/O, 1/l/I: an admin reads this aloud or copies it onto a note for someone in person. */
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const DIGITS = '23456789'
const ALL = UPPER + LOWER + DIGITS

function randomIndex(size: number): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] % size
}

const pick = (set: string) => set[randomIndex(set.length)]

/**
 * A readable password for "Set a password now" / "Set password": 12 characters with at least
 * one upper-case letter, one lower-case letter and one digit, shuffled. That satisfies the
 * tenant policy (8–128, a letter and a digit) and reads as "Strong" on `PasswordStrengthMeter`
 * (12+ characters, mixed case) — a generated password the meter calls "Fair" would undercut
 * the button that made it. The person is asked to replace it at first sign-in by default.
 */
export function generatePassword(length = 12): string {
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS)]
  while (chars.length < length) chars.push(pick(ALL))
  // Fisher–Yates, so the guaranteed three are not always the first three.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}
