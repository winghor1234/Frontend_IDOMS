export type DecisionKind = 'approve' | 'return' | 'reject'

export interface DecisionInput {
  id: string
  decision: DecisionKind
  /** Optional on approve; the reason on return / reject. */
  comment?: string
}

/** A record's approval routes (`POST /<records>/:id/approve|return|reject`). */
export interface DecisionApi<T> {
  approve: (id: string, comment?: string) => Promise<T>
  return: (id: string, comment: string) => Promise<T>
  reject: (id: string, comment: string) => Promise<T>
}

/** Sends one decision to the record that owns the request. */
export function sendDecision<T>(api: DecisionApi<T>, v: DecisionInput) {
  return v.decision === 'approve'
    ? api.approve(v.id, v.comment)
    : api[v.decision](v.id, v.comment ?? '')
}
