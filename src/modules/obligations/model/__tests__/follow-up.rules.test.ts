import { describe, expect, it } from 'vitest'
import { canEscalate, canFollowUp, followUpProblem } from '../follow-up.rules'

describe('canFollowUp', () => {
  it('is open while the obligation is chased', () => {
    expect(canFollowUp('NOTIFIED')).toBe(true)
    expect(canFollowUp('COLLECTING')).toBe(true)
    expect(canFollowUp('ESCALATED')).toBe(true)
  })
  it('is closed before the notice and after payment', () => {
    expect(canFollowUp('DRAFT')).toBe(false)
    expect(canFollowUp('VERIFYING')).toBe(false)
    expect(canFollowUp('CLOSED')).toBe(false)
  })
})

describe('canEscalate', () => {
  it('needs COLLECTING and no open request', () => {
    expect(canEscalate('COLLECTING', false)).toBe(true)
    expect(canEscalate('COLLECTING', true)).toBe(false)
    expect(canEscalate('NOTIFIED', false)).toBe(false)
  })
})

describe('followUpProblem', () => {
  const today = '2026-12-14'
  it('needs a result', () => {
    expect(followUpProblem({ result: '  ', next: '' }, today)).toBe(
      'resultRequired'
    )
  })
  it('refuses a next date in the past', () => {
    expect(followUpProblem({ result: 'ok', next: '2026-12-13' }, today)).toBe(
      'pastDate'
    )
  })
  it('accepts today or no date', () => {
    expect(followUpProblem({ result: 'ok', next: today }, today)).toBeNull()
    expect(followUpProblem({ result: 'ok', next: '' }, today)).toBeNull()
  })
})
