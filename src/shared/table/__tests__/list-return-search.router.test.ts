import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  defaultParseSearch,
  retainSearchParams,
} from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'

import { carryListSearch, restoreListSearch } from '../list-return-search'

/**
 * Drives the real router (`buildLocation` is what every `<Link>` href and `navigate()` go
 * through) over a memory history, with a route tree shaped like the app's: a root that
 * retains `lang`, a pathed segment per module, an index route holding the list's
 * `validateSearch`, and child routes with no validator of their own.
 */
function makeRouter(href: string) {
  const history = createMemoryHistory({ initialEntries: [href] })
  const getPathname = () => history.location.pathname

  const rootRoute = createRootRoute({
    validateSearch: (raw: Record<string, unknown>): { lang?: string } =>
      raw.lang === 'lo' || raw.lang === 'en' ? { lang: raw.lang } : {},
    search: { middlewares: [retainSearchParams(['lang'])] },
  })

  const categories = createRoute({
    getParentRoute: () => rootRoute,
    path: '/modules/categories',
  })
  const categoriesIndex = createRoute({
    getParentRoute: () => categories,
    path: '/',
    validateSearch: (raw: Record<string, unknown>) => {
      const result: { page?: number; status?: string; search?: string } = {}
      const page = Number(raw.page)
      if (Number.isFinite(page) && page >= 1) result.page = Math.floor(page)
      if (raw.status === 'ACTIVE' || raw.status === 'INACTIVE')
        result.status = raw.status
      if (typeof raw.search === 'string' && raw.search.trim())
        result.search = raw.search.trim()
      return result
    },
    search: {
      middlewares: [restoreListSearch('/modules/categories')],
    },
  })
  const categoryDetail = createRoute({
    getParentRoute: () => categories,
    path: '/$categoryId',
    search: {
      middlewares: [carryListSearch('/modules/categories', { getPathname })],
    },
  })
  const categoryEdit = createRoute({
    getParentRoute: () => categories,
    path: '/$categoryId/edit',
    search: {
      middlewares: [carryListSearch('/modules/categories', { getPathname })],
    },
  })

  const products = createRoute({
    getParentRoute: () => rootRoute,
    path: '/modules/products',
  })
  const productsIndex = createRoute({
    getParentRoute: () => products,
    path: '/',
    validateSearch: (raw: Record<string, unknown>) => {
      const page = Number(raw.page)
      return Number.isFinite(page) && page >= 1 ? { page } : {}
    },
    search: { middlewares: [restoreListSearch('/modules/products')] },
  })
  const productEdit = createRoute({
    getParentRoute: () => products,
    path: '/$productId/edit',
    search: {
      middlewares: [carryListSearch('/modules/products', { getPathname })],
    },
  })

  const customers = createRoute({
    getParentRoute: () => rootRoute,
    path: '/modules/customers',
  })
  const customersIndex = createRoute({
    getParentRoute: () => customers,
    path: '/',
    validateSearch: (raw: Record<string, unknown>) => {
      const result: { page?: number; editor?: string } = {}
      const page = Number(raw.page)
      if (Number.isFinite(page) && page >= 1) result.page = page
      if (typeof raw.editor === 'string') result.editor = raw.editor
      return result
    },
    search: { middlewares: [restoreListSearch('/modules/customers')] },
  })
  const customerDetail = createRoute({
    getParentRoute: () => customers,
    path: '/$customerId',
    search: {
      middlewares: [carryListSearch('/modules/customers', { getPathname })],
    },
  })

  // reservations-style validator: emits every key, `undefined` when absent
  const reservations = createRoute({
    getParentRoute: () => rootRoute,
    path: '/modules/reservations',
  })
  const reservationsIndex = createRoute({
    getParentRoute: () => reservations,
    path: '/',
    validateSearch: (raw: Record<string, unknown>) => ({
      page: typeof raw.page === 'number' ? raw.page : undefined,
      status: typeof raw.status === 'string' ? raw.status : undefined,
      branch_id: typeof raw.branch_id === 'string' ? raw.branch_id : undefined,
    }),
    search: { middlewares: [restoreListSearch('/modules/reservations')] },
  })
  const reservationCreate = createRoute({
    getParentRoute: () => reservations,
    path: '/create',
    search: {
      middlewares: [carryListSearch('/modules/reservations', { getPathname })],
    },
  })

  const routeTree = rootRoute.addChildren([
    categories.addChildren([categoriesIndex, categoryDetail, categoryEdit]),
    products.addChildren([productsIndex, productEdit]),
    customers.addChildren([customersIndex, customerDetail]),
    reservations.addChildren([reservationsIndex, reservationCreate]),
  ])

  const router = createRouter({ routeTree, history })
  // `buildLocation` is typed against the app's registered router; this tree only needs to
  // share its path shapes.
  const build = router.buildLocation as unknown as (opts: {
    to: string
    params?: Record<string, string>
    search?: Record<string, unknown> | true
    _includeValidateSearch?: boolean
  }) => { href: string; pathname: string; searchStr: string }

  return {
    build: (opts: Parameters<typeof build>[0]) => {
      const loc = build(opts)
      return {
        pathname: loc.pathname,
        search: defaultParseSearch(loc.searchStr) as Record<string, unknown>,
      }
    },
  }
}

const CATEGORIES_TOKEN = '/modules/categories?page=3&status=ACTIVE'

describe('list-return middlewares on a real router', () => {
  it('captures the list search on the way to a child route', () => {
    const { build } = makeRouter('/modules/categories?page=3&status=ACTIVE')
    expect(
      build({
        to: '/modules/categories/$categoryId/edit',
        params: { categoryId: '12' },
      })
    ).toEqual({
      pathname: '/modules/categories/12/edit',
      search: { back: CATEGORIES_TOKEN },
    })
  })

  it('keeps lang outside the token and still retains it', () => {
    const { build } = makeRouter('/modules/categories?page=3&lang=lo')
    expect(
      build({
        to: '/modules/categories/$categoryId',
        params: { categoryId: '12' },
      }).search
    ).toEqual({ back: '/modules/categories?page=3', lang: 'lo' })
  })

  it('emits no token when the list is at its defaults', () => {
    const { build } = makeRouter('/modules/categories')
    expect(
      build({
        to: '/modules/categories/$categoryId/edit',
        params: { categoryId: '12' },
      }).search
    ).toEqual({})
  })

  it('carries the token from edit to detail (post-save navigation)', () => {
    const { build } = makeRouter(
      `/modules/categories/12/edit?back=${encodeURIComponent(CATEGORIES_TOKEN)}`
    )
    expect(
      build({
        to: '/modules/categories/$categoryId',
        params: { categoryId: '12' },
        _includeValidateSearch: true,
      }).search
    ).toEqual({ back: CATEGORIES_TOKEN })
  })

  it('restores the list search from a bare "back to list" link', () => {
    const { build } = makeRouter(
      `/modules/categories/12?back=${encodeURIComponent(CATEGORIES_TOKEN)}&lang=lo`
    )
    // <Link> href (no validate) and navigate() (validate inside next()) both restore
    expect(build({ to: '/modules/categories' })).toEqual({
      pathname: '/modules/categories',
      search: { page: 3, status: 'ACTIVE', lang: 'lo' },
    })
    expect(
      build({ to: '/modules/categories', _includeValidateSearch: true }).search
    ).toEqual({ page: 3, status: 'ACTIVE', lang: 'lo' })
  })

  it('survives a validator that emits undefined keys on navigate()', () => {
    const { build } = makeRouter(
      `/modules/reservations/create?back=${encodeURIComponent(
        '/modules/reservations?page=2&status=CONFIRMED'
      )}`
    )
    expect(
      build({ to: '/modules/reservations', _includeValidateSearch: true })
        .search
    ).toEqual({ page: 2, status: 'CONFIRMED' })
  })

  it('lets a link with its own search keep those keys on top (customers editor)', () => {
    const { build } = makeRouter(
      `/modules/customers/12?back=${encodeURIComponent('/modules/customers?page=2')}`
    )
    expect(
      build({
        to: '/modules/customers',
        search: { editor: '12' },
        _includeValidateSearch: true,
      }).search
    ).toEqual({ page: 2, editor: '12' })
  })

  it('never applies one list’s token to another list', () => {
    const { build } = makeRouter(
      `/modules/products/7/edit?back=${encodeURIComponent('/modules/products?page=2')}`
    )
    expect(build({ to: '/modules/categories' }).search).toEqual({})
    expect(build({ to: '/modules/products' }).search).toEqual({ page: 2 })
    // and a categories child reached from a products child gets no token at all
    expect(
      build({
        to: '/modules/categories/$categoryId',
        params: { categoryId: '1' },
      }).search
    ).toEqual({})
  })

  it('does not capture from another module’s list', () => {
    const { build } = makeRouter('/modules/products?page=2')
    expect(
      build({
        to: '/modules/categories/$categoryId/edit',
        params: { categoryId: '12' },
      }).search
    ).toEqual({})
  })

  it('leaves the list’s own navigations alone', () => {
    const { build } = makeRouter('/modules/categories?page=3&status=ACTIVE')
    // sort/filter change resets the page — `buildSearch` sets it to undefined
    expect(
      build({
        to: '/modules/categories',
        search: { page: undefined, status: 'ACTIVE', search: 'tea' },
      }).search
    ).toEqual({ status: 'ACTIVE', search: 'tea' })
    // clear filters
    expect(build({ to: '/modules/categories', search: {} }).search).toEqual({})
    // a bare link from the list itself (sidebar) still resets, as before
    expect(build({ to: '/modules/categories' }).search).toEqual({})
  })
})
