import { describe, expect, it } from 'vitest'
import { parseComposeSearch } from '../types'

describe('parseComposeSearch', () => {
  it('keeps a comma list of ids and drops anything else', () => {
    expect(parseComposeSearch({ companies: '1,22' }).companies).toBe('1,22')
    expect(parseComposeSearch({ companies: 7 }).companies).toBe('7')
    expect(parseComposeSearch({ companies: '1,,2' }).companies).toBeUndefined()
    expect(parseComposeSearch({ companies: 'x' }).companies).toBeUndefined()
    expect(parseComposeSearch({}).companies).toBeUndefined()
  })
})
