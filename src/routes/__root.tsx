import {
  createRootRoute,
  Outlet,
  redirect,
  retainSearchParams,
} from '@tanstack/react-router'
import i18next from 'i18next'
import { useEffect } from 'react'
import { RouteNotFound } from '@/app/router/route-not-found'

// `_app` / `_guest` are pathless layout routes: the leading `_` keeps them out
// of the URL, so they live in route *ids* only. Pasting a route id from the
// route-export files or the router devtools (e.g. `/_app/modules/
// branches`) would otherwise dead-end on a 404 — strip the prefix here, before
// anything renders, and forward to the real path.
const PATHLESS_LAYOUT_PREFIX = /^\/_(app|guest)(?=\/|$)/

/** The languages this app ships interface strings for: an `en.ts` and a `lo.ts` per i18n folder. */
export const SUPPORTED_LANGS = ['en', 'lo'] as const
export type SupportedLang = (typeof SUPPORTED_LANGS)[number]

type RootSearch = {
  lang?: SupportedLang
}

export function isSupportedLang(value: unknown): value is SupportedLang {
  return (
    typeof value === 'string' &&
    (SUPPORTED_LANGS as readonly string[]).includes(value)
  )
}

function RootComponent() {
  const { lang } = Route.useSearch()
  useEffect(() => {
    if (!lang) return
    if (i18next.language !== lang) void i18next.changeLanguage(lang)
  }, [lang])
  return <Outlet />
}

export const Route = createRootRoute({
  beforeLoad: ({ location }) => {
    const stripped = location.pathname.replace(PATHLESS_LAYOUT_PREFIX, '')
    if (stripped !== location.pathname) {
      throw redirect({
        to: (stripped || '/') as '/',
        search: location.search,
        hash: location.hash,
        replace: true,
      })
    }
  },
  validateSearch: (raw: Record<string, unknown>): RootSearch => {
    if (isSupportedLang(raw.lang)) return { lang: raw.lang }
    return {}
  },
  search: {
    middlewares: [retainSearchParams(['lang'])],
  },
  component: RootComponent,
  notFoundComponent: RouteNotFound,
})
