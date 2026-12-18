import { describe, expect, it } from 'vitest'

import {
  actionsFor,
  addDays,
  barPct,
  type ComplaintFormValues,
  dueNote,
  formProblems,
  initialOf,
  stepIndex,
} from '../complaint.rules'

const none = { manage: false, assign: false, work: false }
const desk = { ...none, manage: true }
const head = { ...none, assign: true }
const officer = { ...none, assign: true, work: true }

const filled: ComplaintFormValues = {
  is_anonymous: false,
  complainant_name: 'ທ້າວ ສົມ',
  complainant_phone: '02055555555',
  complainant_email: '',
  title: 'ນ້ຳເສຍ',
  category: 'WATER',
  priority: 'HIGH',
  incident_date: '2026-12-01',
  description: 'ນ້ຳເສຍໄຫຼລົງນ້ຳຫ້ວຍ',
  project_id: '1',
  unknown_business: false,
}

describe('complaint rules', () => {
  it('adds calendar days to an ISO date', () => {
    expect(addDays('2026-12-25', 10)).toBe('2027-01-04')
  })

  it('places each status on the 7-step bar', () => {
    expect(stepIndex('NEW')).toBe(0)
    expect(stepIndex('INVESTIGATING')).toBe(4)
    expect(stepIndex('REJECTED')).toBe(2)
    expect(stepIndex('CLOSED')).toBe(7)
  })

  it('offers each step only to the role that owns it', () => {
    expect(actionsFor('NEW', desk).receive).toBe(true)
    expect(actionsFor('NEW', head).receive).toBe(false)
    expect(actionsFor('REVIEWING', head).assign).toBe(true)
    expect(actionsFor('ASSIGNED', head).start).toBe(false)
    expect(actionsFor('ASSIGNED', officer).start).toBe(true)
    expect(actionsFor('INVESTIGATING', officer).reject).toBe(false)
    expect(actionsFor('RESOLVED', desk).close).toBe(true)
    expect(actionsFor('CLOSED', desk).edit).toBe(false)
  })

  it('describes the time left', () => {
    expect(dueNote({ open: true, late: false, days_left: 4 })).toEqual({
      key: 'left',
      n: 4,
      tone: 'warn',
    })
    expect(dueNote({ open: true, late: true, days_left: -3 })).toEqual({
      key: 'late',
      n: 3,
      tone: 'bad',
    })
    expect(dueNote({ open: false, late: false, days_left: null }).key).toBe(
      'ended'
    )
  })

  it('lists what the form still lacks', () => {
    expect(formProblems(filled, '2026-12-18')).toEqual([])
    expect(
      formProblems(
        {
          ...filled,
          complainant_phone: '',
          project_id: '',
          incident_date: '2026-12-20',
        },
        '2026-12-18'
      )
    ).toEqual(['contact', 'business', 'incident'])
  })

  it('needs no name or contact from an anonymous complainant', () => {
    const anon = {
      ...filled,
      is_anonymous: true,
      complainant_name: '',
      complainant_phone: '',
    }
    expect(formProblems(anon, '2026-12-18')).toEqual([])
  })

  it('accepts an unknown business', () => {
    expect(
      formProblems(
        { ...filled, project_id: '', unknown_business: true },
        '2026-12-18'
      )
    ).toEqual([])
  })

  it('takes the avatar letter after a Lao title', () => {
    expect(initialOf('ນາງ ແສງ')).toBe('ແ')
    expect(initialOf(null)).toBe('?')
  })

  it('scales bars to the largest value', () => {
    expect(barPct(5, 10)).toBe(50)
    expect(barPct(3, 0)).toBe(0)
  })
})
