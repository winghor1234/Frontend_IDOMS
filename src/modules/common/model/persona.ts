/**
 * The design's personas (dashboards and sidebar menus), picked from PERMISSIONS — not role names —
 * so custom roles work too.
 */
export type Persona =
  | 'admin'
  | 'officer'
  | 'approver'
  | 'finance'
  | 'auditor'
  | 'complaint'
  | 'exec'

/**
 * One desk (tracking / finance / complaint intake) → its dashboard; several → admin. Without a
 * desk: final approval → approver, auditing → auditor, reviewing only → approver, else executive (read-only).
 */
export function personaOf(has: (code: string) => boolean): Persona {
  const desks: Persona[] = []
  if (has('obligations.manage')) desks.push('officer')
  if (has('payments.verify')) desks.push('finance')
  if (has('complaints.manage')) desks.push('complaint')
  if (desks.length > 1) return 'admin'
  if (desks[0]) return desks[0]
  // ຫົວໜ້າ approves → approver; ຝ່າຍກວດກາ audits (it also reviews) → the design's ຜູ້ກວດສອບ.
  if (has('obligations.approve')) return 'approver'
  if (has('audits.manage')) return 'auditor'
  if (has('obligations.review')) return 'approver'
  return 'exec'
}

/**
 * Design `Sidebar`: a menu page shows only for the personas whose work it is (`undefined` = every
 * persona); administrators see every page they may open.
 */
export function hasDuty(
  personas: readonly Persona[] | undefined,
  persona: Persona
): boolean {
  return persona === 'admin' || personas == null || personas.includes(persona)
}
