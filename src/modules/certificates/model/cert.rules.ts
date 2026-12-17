import type { Certificate } from './types'

/** The date printed on the certificate. */
export const issuedOn = (c: Pick<Certificate, 'issued_at' | 'created_at'>) =>
  (c.issued_at ?? c.created_at).slice(0, 10)

export const isRevoked = (c: Pick<Certificate, 'status'>) =>
  c.status === 'REVOKED'

/** Only a valid certificate can be revoked — and printed. */
export const canRevoke = (c: Pick<Certificate, 'status'>, canIssue: boolean) =>
  canIssue && !isRevoked(c)

/** "OB-2611-014 · ພັນທະປະຈຳເດືອນ", or the project when the obligation is gone. */
export const obligationLabel = (
  c: Pick<Certificate, 'obligation' | 'project'>
) =>
  c.obligation
    ? `${c.obligation.code} · ${c.obligation.type}`
    : `${c.project.code} ${c.project.name}`
