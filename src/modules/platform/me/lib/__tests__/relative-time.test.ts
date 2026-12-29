import { describe, expect, it } from 'vitest'

import { relativeParts } from '../relative-time'

const now = new Date('2026-12-29T12:00:00Z')
const at = (seconds: number) => new Date(now.getTime() + seconds * 1000)

describe('relativeParts', () => {
  it('says "just now" inside a minute either way', () => {
    expect(relativeParts(at(-30), now)).toEqual({ key: 'justNow', n: 0 })
    expect(relativeParts(at(45), now)).toEqual({ key: 'justNow', n: 0 })
  })

  it('picks the largest whole unit for the past', () => {
    expect(relativeParts(at(-5 * 60), now)).toEqual({ key: 'minAgo', n: 5 })
    expect(relativeParts(at(-3 * 3600), now)).toEqual({ key: 'hourAgo', n: 3 })
    expect(relativeParts(at(-2 * 86_400), now)).toEqual({ key: 'dayAgo', n: 2 })
    expect(relativeParts(at(-400 * 86_400), now)).toEqual({
      key: 'yearAgo',
      n: 1,
    })
  })

  it('uses the "in …" keys for the future', () => {
    expect(relativeParts(at(29 * 86_400), now)).toEqual({ key: 'inDay', n: 29 })
    expect(relativeParts(at(60 * 86_400), now)).toEqual({
      key: 'inMonth',
      n: 2,
    })
  })
})
