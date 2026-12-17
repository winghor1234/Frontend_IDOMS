import { describe, expect, it } from 'vitest'

import {
  addressFits,
  appendVariable,
  type ComposeState,
  composeProblems,
  errorKey,
  laoDate,
  laoTime,
  needsNewAddress,
  sendAtOf,
  smsParts,
  sortedOffsets,
  tabOf,
  toggleChannel,
} from '../messaging.rules'

const base: ComposeState = {
  category: 'OBLIGATION',
  audience: 'DUE_SOON',
  companyIds: [],
  channels: ['SMS'],
  templateId: '',
  subject: '',
  body: 'ສະບາຍດີ',
  when: 'now',
  date: '',
  time: '',
}

describe('messaging rules', () => {
  it('counts Lao SMS parts (70 in one, then 67 each)', () => {
    expect(smsParts('')).toBe(0)
    expect(smsParts('ກ'.repeat(70))).toBe(1)
    expect(smsParts('ກ'.repeat(71))).toBe(2)
    expect(smsParts('ກ'.repeat(135))).toBe(3)
  })

  it('appends a variable with one space', () => {
    expect(appendVariable('', '{ຊື່}')).toBe('{ຊື່}')
    expect(appendVariable('ເຖິງ', '{ຊື່}')).toBe('ເຖິງ {ຊື່}')
    expect(appendVariable('ເຖິງ ', '{ຊື່}')).toBe('ເຖິງ {ຊື່}')
  })

  it('maps statuses to tabs', () => {
    expect(tabOf('QUEUED')).toBe('pending')
    expect(tabOf('SENDING')).toBe('pending')
    expect(tabOf('FAILED')).toBe('failed')
  })

  it('explains known errors and asks for a new address only when it helps', () => {
    expect(errorKey('NO_PROVIDER')).toBe('NO_PROVIDER')
    expect(errorKey('SMTP 550')).toBe('SEND_ERROR')
    expect(errorKey(null)).toBe('SEND_ERROR')
    expect(needsNewAddress('BAD_ADDRESS')).toBe(true)
    expect(needsNewAddress('NO_PROVIDER')).toBe(false)
  })

  it('checks a new address against the channel', () => {
    expect(addressFits('SMS', '020 5555 1234')).toBe(true)
    expect(addressFits('SMS', 'a@b.la')).toBe(false)
    expect(addressFits('EMAIL', 'a@b.la')).toBe(true)
    expect(addressFits('EMAIL', 'nope')).toBe(false)
  })

  it('shows instants in Lao time', () => {
    expect(laoDate('2026-12-16T18:30:00Z')).toBe('17/12/2026')
    expect(laoTime('2026-12-16T18:30:00Z')).toBe('01:30')
  })

  it('orders the timeline from earliest before to latest after', () => {
    expect(sortedOffsets([-3, 7, 30, -14, 1])).toEqual([30, 7, 1, -3, -14])
  })

  it('lists what blocks sending', () => {
    expect(composeProblems(base, 3, '2026-12-17')).toEqual([])
    expect(
      composeProblems(
        { ...base, channels: ['EMAIL'], body: ' ' },
        0,
        '2026-12-17'
      )
    ).toEqual(['recipients', 'subject', 'body'])
    expect(composeProblems({ ...base, channels: [] }, 1, '2026-12-17')).toEqual(
      ['channels']
    )
    expect(
      composeProblems(
        { ...base, when: 'later', date: '2026-12-16' },
        1,
        '2026-12-17'
      )
    ).toEqual(['date'])
  })

  it('builds send_at and keeps SMS before Email', () => {
    expect(sendAtOf(base)).toBeNull()
    expect(sendAtOf({ when: 'later', date: '2026-12-20', time: '' })).toEqual({
      date: '2026-12-20',
      time: '08:00',
    })
    expect(toggleChannel(['EMAIL'], 'SMS')).toEqual(['SMS', 'EMAIL'])
    expect(toggleChannel(['SMS', 'EMAIL'], 'SMS')).toEqual(['EMAIL'])
  })
})
