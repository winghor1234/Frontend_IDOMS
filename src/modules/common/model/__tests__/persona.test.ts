import { describe, expect, it } from 'vitest'

import { personaOf } from '../persona'

const can =
  (...codes: string[]) =>
  (code: string) =>
    codes.includes(code)

describe('persona', () => {
  it('picks the persona from permissions', () => {
    expect(personaOf(can('obligations.manage', 'payments.record'))).toBe(
      'officer'
    )
    expect(personaOf(can('payments.verify'))).toBe('finance')
    expect(personaOf(can('complaints.manage', 'complaints.work'))).toBe(
      'complaint'
    )
    expect(personaOf(can('obligations.approve', 'audits.manage'))).toBe(
      'approver'
    )
    expect(personaOf(can('obligations.review', 'audits.manage'))).toBe(
      'auditor'
    )
    expect(personaOf(can('obligations.review'))).toBe('approver')
    expect(personaOf(can('audits.manage'))).toBe('auditor')
    expect(personaOf(can('obligations.read'))).toBe('exec')
    expect(
      personaOf(
        can('obligations.manage', 'payments.verify', 'complaints.manage')
      )
    ).toBe('admin')
  })
})
