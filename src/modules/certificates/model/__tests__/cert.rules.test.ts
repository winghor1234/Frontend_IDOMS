import { describe, expect, it } from 'vitest'
import { canRevoke, issuedOn, obligationLabel } from '../cert.rules'

const project = { id: '1', code: 'PRJ-0001', name: 'ໂຮງງານ' }

describe('cert rules', () => {
  it('prints the issue date, else the creation date', () => {
    expect(
      issuedOn({
        issued_at: '2026-12-08T03:00:00Z',
        created_at: '2026-12-01T00:00:00Z',
      })
    ).toBe('2026-12-08')
    expect(
      issuedOn({ issued_at: null, created_at: '2026-12-01T00:00:00Z' })
    ).toBe('2026-12-01')
  })

  it('revokes only a valid certificate, and only with the right', () => {
    expect(canRevoke({ status: 'ISSUED' }, true)).toBe(true)
    expect(canRevoke({ status: 'ISSUED' }, false)).toBe(false)
    expect(canRevoke({ status: 'REVOKED' }, true)).toBe(false)
  })

  it('labels the obligation, or the project when there is none', () => {
    expect(
      obligationLabel({
        obligation: { id: '9', code: 'OB-2611-014', type: 'ລາຍເດືອນ' },
        project,
      })
    ).toBe('OB-2611-014 · ລາຍເດືອນ')
    expect(obligationLabel({ obligation: null, project })).toBe(
      'PRJ-0001 ໂຮງງານ'
    )
  })
})
