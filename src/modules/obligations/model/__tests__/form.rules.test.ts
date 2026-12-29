import { describe, expect, it } from 'vitest'
import {
  canSaveDraft,
  cycleStartOk,
  formProblems,
  type OblFormValues,
} from '../form.rules'

describe('formProblems', () => {
  const ok: OblFormValues = {
    project_id: '1',
    obligation_type_id: '2',
    amount: '5000',
    due_date: '2026-12-20',
    note: '',
  }
  it('nothing missing', () => {
    expect(formProblems(ok, 1, '2026-12-10')).toEqual([])
  })
  it('lists every gap in form order', () => {
    expect(
      formProblems(
        { ...ok, project_id: '', amount: '0', due_date: '2026-12-10' },
        0,
        '2026-12-10'
      )
    ).toEqual(['project', 'amount', 'due', 'evidence'])
  })
  it('a draft needs only its business', () => {
    expect(canSaveDraft({ ...ok, amount: '' })).toBe(true)
    expect(canSaveDraft({ ...ok, project_id: '' })).toBe(false)
  })
})

describe('cycleStartOk (ວັນເລີ່ມນັບງວດ)', () => {
  const offered = { min_date: '2026-12-01' }

  it('accepts the approval day and anything when nothing is offered', () => {
    expect(cycleStartOk(offered, { mode: 'APPROVAL' })).toBe(true)
    expect(cycleStartOk(null, { mode: 'CUSTOM' })).toBe(true)
  })

  it('needs a chosen day not before the licence start', () => {
    expect(cycleStartOk(offered, { mode: 'CUSTOM' })).toBe(false)
    expect(cycleStartOk(offered, { mode: 'CUSTOM', date: '2026-11-30' })).toBe(
      false
    )
    expect(cycleStartOk(offered, { mode: 'CUSTOM', date: '2026-12-01' })).toBe(
      true
    )
  })

  it('blocks sending with a bad choice', () => {
    const v: OblFormValues = {
      project_id: '1',
      obligation_type_id: '2',
      amount: '5',
      due_date: '2099-01-01',
      note: '',
    }
    expect(formProblems(v, 1, '2026-12-28', false)).toEqual(['cycle'])
  })
})
