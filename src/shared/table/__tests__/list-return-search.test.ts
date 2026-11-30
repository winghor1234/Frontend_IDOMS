import { describe, expect, it } from 'vitest'

import {
  buildListReturn,
  carryListSearch,
  LIST_RETURN_KEY,
  parseListReturn,
  restoreListSearch,
  type SearchRecord,
  trimTrailingSlash,
} from '../list-return-search'

const LIST = '/modules/currencies' as const
const TOKEN = '/modules/currencies?page=3&status=ACTIVE'

/** Runs a middleware the way the router does: `next` yields what the link itself built. */
function run(
  middleware: ReturnType<typeof carryListSearch<SearchRecord>>,
  current: SearchRecord,
  linkSearch: SearchRecord = {}
) {
  return middleware({ search: current, next: () => linkSearch })
}

describe('trimTrailingSlash', () => {
  it('drops trailing slashes but keeps the root', () => {
    expect(trimTrailingSlash('/modules/currencies/')).toBe(
      '/modules/currencies'
    )
    expect(trimTrailingSlash('/modules/currencies')).toBe('/modules/currencies')
    expect(trimTrailingSlash('/')).toBe('/')
  })
})

describe('buildListReturn / parseListReturn', () => {
  it('captures the list search without lang or a nested back', () => {
    expect(
      buildListReturn(LIST, {
        page: 3,
        status: 'ACTIVE',
        lang: 'lo',
        [LIST_RETURN_KEY]: '/modules/branches?page=9',
      })
    ).toBe(TOKEN)
  })

  it('emits nothing when the list is at its defaults', () => {
    expect(buildListReturn(LIST, {})).toBeUndefined()
    expect(
      buildListReturn(LIST, { page: undefined, lang: 'lo' })
    ).toBeUndefined()
  })

  it('round-trips values exactly like a page reload', () => {
    const search: SearchRecord = {
      page: 3,
      search: 'a?b&c+d e',
      barcode: '123', // numeric-looking string must stay a string
      sort: '-name',
      status: ['OPEN', 'CLOSED'],
      lowStock: true,
    }
    const token = buildListReturn(LIST, search)
    expect(token).toBeDefined()
    expect(parseListReturn(token, LIST)).toEqual(search)
  })

  it('only parses a token whose path is exactly the list', () => {
    expect(parseListReturn(TOKEN, LIST)).toEqual({ page: 3, status: 'ACTIVE' })
    expect(parseListReturn('/modules/currencies/?page=3', LIST)).toEqual({
      page: 3,
    })
    expect(parseListReturn('/modules/currencies', LIST)).toEqual({})
    expect(parseListReturn('/modules/branches?page=2', LIST)).toBeUndefined()
    expect(
      parseListReturn(
        '/modules/currencies/history?page=2',
        '/modules/currencies'
      )
    ).toBeUndefined()
    expect(
      parseListReturn(
        '/modules/currencies?page=2',
        '/modules/currencies/history'
      )
    ).toBeUndefined()
    expect(parseListReturn(3, LIST)).toBeUndefined()
    expect(parseListReturn('', LIST)).toBeUndefined()
    expect(parseListReturn(undefined, LIST)).toBeUndefined()
  })
})

describe('carryListSearch', () => {
  const at = (pathname: string) =>
    carryListSearch<SearchRecord>(LIST, { getPathname: () => pathname })

  it('captures the list search when leaving the list', () => {
    expect(run(at(LIST), { page: 3, status: 'ACTIVE', lang: 'lo' })).toEqual({
      [LIST_RETURN_KEY]: TOKEN,
    })
  })

  it('captures from a trailing-slash pathname and keeps the link’s own keys', () => {
    expect(run(at(`${LIST}/`), { page: 3 }, { sort: '9' })).toEqual({
      sort: '9',
      [LIST_RETURN_KEY]: '/modules/currencies?page=3',
    })
  })

  it('emits no token when the list is at its defaults', () => {
    expect(run(at(LIST), { lang: 'lo' })).toEqual({})
  })

  it('carries an own token between child routes', () => {
    expect(
      run(
        at(`${LIST}/5/edit`),
        { [LIST_RETURN_KEY]: TOKEN },
        { tab: 'security' }
      )
    ).toEqual({ tab: 'security', [LIST_RETURN_KEY]: TOKEN })
  })

  it('leaves an explicit back alone, set or unset', () => {
    expect(
      run(at(LIST), { page: 3 }, { [LIST_RETURN_KEY]: undefined })
    ).toEqual({ [LIST_RETURN_KEY]: undefined })
    expect(
      run(
        at(`${LIST}/5`),
        { [LIST_RETURN_KEY]: TOKEN },
        { [LIST_RETURN_KEY]: 'x' }
      )
    ).toEqual({ [LIST_RETURN_KEY]: 'x' })
  })

  it('ignores another list’s token and does not capture from another page', () => {
    expect(
      run(at(`${LIST}/5`), { [LIST_RETURN_KEY]: '/modules/branches?page=2' })
    ).toEqual({})
    expect(run(at('/modules/branches'), { page: 2, status: 'ACTIVE' })).toEqual(
      {}
    )
    expect(run(at('/dashboard'), { page: 2 })).toEqual({})
  })

  it('reads window.location by default', () => {
    window.history.pushState({}, '', '/modules/currencies?page=3')
    expect(run(carryListSearch<SearchRecord>(LIST), { page: 3 })).toEqual({
      [LIST_RETURN_KEY]: '/modules/currencies?page=3',
    })
    window.history.pushState({}, '', '/')
  })
})

describe('restoreListSearch', () => {
  const restore = restoreListSearch<SearchRecord>(LIST)

  it('puts the whole saved search back for a bare link', () => {
    expect(run(restore, { [LIST_RETURN_KEY]: TOKEN, lang: 'lo' })).toEqual({
      page: 3,
      status: 'ACTIVE',
    })
  })

  it('lets the link’s own keys win on top of the saved search', () => {
    expect(
      run(restore, { [LIST_RETURN_KEY]: TOKEN }, { editor: '12' })
    ).toEqual({
      page: 3,
      status: 'ACTIVE',
      editor: '12',
    })
    expect(
      run(restore, { [LIST_RETURN_KEY]: TOKEN }, { status: 'INACTIVE' })
    ).toEqual({ page: 3, status: 'INACTIVE' })
  })

  it('does not let undefined keys from a validator erase saved values', () => {
    // reservations-style validateSearch output for a bare navigation
    expect(
      run(
        restore,
        { [LIST_RETURN_KEY]: TOKEN },
        { page: undefined, status: undefined, branch_id: undefined }
      )
    ).toEqual({ page: 3, status: 'ACTIVE', branch_id: undefined })
  })

  it('returns the link’s search untouched without a matching token', () => {
    expect(run(restore, {}, { page: undefined, status: 'ACTIVE' })).toEqual({
      page: undefined,
      status: 'ACTIVE',
    })
    expect(
      run(restore, { [LIST_RETURN_KEY]: '/modules/branches?page=2' }, {})
    ).toEqual({})
  })

  it('never returns back itself', () => {
    expect(
      run(restore, { [LIST_RETURN_KEY]: TOKEN }, { [LIST_RETURN_KEY]: TOKEN })
    ).toEqual({ page: 3, status: 'ACTIVE' })
    expect(
      run(
        restore,
        {},
        { [LIST_RETURN_KEY]: '/modules/branches?page=2', q: 'x' }
      )
    ).toEqual({ q: 'x' })
    expect(
      run(
        restore,
        { [LIST_RETURN_KEY]: TOKEN },
        { [LIST_RETURN_KEY]: undefined }
      )
    ).toEqual({})
  })
})
