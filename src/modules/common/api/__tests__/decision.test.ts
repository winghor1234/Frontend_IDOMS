import { describe, expect, it, vi } from 'vitest'
import { sendDecision } from '../decision'

const api = () => ({
  approve: vi.fn(async () => 'a'),
  return: vi.fn(async () => 'r'),
  reject: vi.fn(async () => 'x'),
})

describe('sendDecision', () => {
  it('calls the route of the decision with its comment', async () => {
    const a = api()
    await sendDecision(a, { id: '7', decision: 'approve' })
    expect(a.approve).toHaveBeenCalledWith('7', undefined)
    await sendDecision(a, { id: '7', decision: 'return', comment: 'why' })
    expect(a.return).toHaveBeenCalledWith('7', 'why')
    await sendDecision(a, { id: '7', decision: 'reject' })
    expect(a.reject).toHaveBeenCalledWith('7', '')
  })
})
