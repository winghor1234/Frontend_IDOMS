import { describe, expect, it } from 'vitest'
import { canSaveDraft, formProblems, type OblFormValues } from '../form.rules'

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
