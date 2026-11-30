/**
 * What this app can tell the API about the device it is running on, sent as
 * `X-Client-App` + `X-Client-Info` so a session in "Active sessions" can say
 * "Admin portal · 1920×1080 · Asia/Vientiane" instead of just a User-Agent string.
 *
 * Two reasons this exists rather than leaving it all to the server:
 *  - Chromium FREEZES the User-Agent (every Mac claims macOS 10.15.7, every Windows
 *    claims 10.0), and the unfrozen `Sec-CH-UA-*` high-entropy hints need an
 *    `Accept-CH` handshake that our split-origin setup (SPA :3100 → API :8080) does
 *    not reliably get. `navigator.userAgentData.getHighEntropyValues()` returns the
 *    same data directly.
 *  - Screen size, time zone and PWA display mode simply are not in any header.
 *
 * The server treats every field as UNTRUSTED (see request-meta.ts) — this is for
 * recognition, never for authorization.
 */

const APP_NAME = 'nafri-portal'

interface ClientInfo {
  version?: string
  locale?: string
  languages?: string[]
  timezone?: string
  timezone_offset?: number
  screen?: string
  viewport?: string
  platform?: string
  platform_version?: string
  model?: string
  arch?: string
  browser_version?: string
  cores?: number
  memory_gb?: number
  touch?: boolean
  display_mode?: string
  color_scheme?: string
  network?: string
}

/**
 * Chromium-only APIs, typed narrowly rather than widening `navigator` to `any`.
 * The names deliberately avoid the DOM lib's own `NavigatorUAData` / `UADataValues`:
 * re-declaring those MERGES with the built-in versions in apps whose TS dom lib
 * already ships them, and the built-in shape (which omits `platform`/`model`) wins.
 */
interface HighEntropyValues {
  platform?: string
  platformVersion?: string
  model?: string
  architecture?: string
  uaFullVersion?: string
}
interface UADataProvider {
  getHighEntropyValues(hints: string[]): Promise<HighEntropyValues>
}
type ExtendedNavigator = Navigator & {
  deviceMemory?: number
  connection?: { effectiveType?: string }
}

/**
 * Read `navigator.userAgentData` WITHOUT intersecting with the DOM lib's own
 * `Navigator`: where the lib already declares this property, an intersection keeps the
 * built-in signature and our call would not type-check. Going through `unknown` asks
 * the question we actually mean — "is this API here, in the shape we use?".
 */
function uaDataProvider(): UADataProvider | undefined {
  const ua = (navigator as unknown as { userAgentData?: UADataProvider })
    .userAgentData
  return typeof ua?.getHighEntropyValues === 'function' ? ua : undefined
}

const DISPLAY_MODES = [
  'standalone',
  'minimal-ui',
  'fullscreen',
  'window-controls-overlay',
] as const

function displayMode(): string {
  const installed = DISPLAY_MODES.find(
    (mode) => window.matchMedia?.(`(display-mode: ${mode})`).matches
  )
  return installed ?? 'browser'
}

function screenSize(): string | undefined {
  if (!window.screen?.width) return undefined
  const dpr = window.devicePixelRatio
  const base = `${window.screen.width}x${window.screen.height}`
  return dpr && dpr !== 1 ? `${base}@${Math.round(dpr * 10) / 10}x` : base
}

/** Everything readable synchronously — available from the very first request. */
function collectSync(): ClientInfo {
  const nav = navigator as ExtendedNavigator
  return {
    version: import.meta.env.VITE_APP_VERSION || undefined,
    locale: navigator.language || undefined,
    languages: navigator.languages?.slice(0, 4),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || undefined,
    timezone_offset: new Date().getTimezoneOffset(),
    screen: screenSize(),
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    cores: navigator.hardwareConcurrency || undefined,
    memory_gb: nav.deviceMemory,
    touch: navigator.maxTouchPoints > 0,
    display_mode: displayMode(),
    color_scheme: window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light',
    network: nav.connection?.effectiveType,
  }
}

/**
 * The high-entropy UA data, resolved once. Only THIS is cached: it needs an await and
 * never changes for the life of the tab. The sync fields are re-read per request
 * instead, because at module-evaluation time the document has not been laid out yet
 * and `innerWidth`/`innerHeight` are still 0 — a cached snapshot would have reported
 * a 0x0 window forever.
 */
let highEntropy: ClientInfo = {}

void (async () => {
  const uaData = uaDataProvider()
  if (!uaData) return
  try {
    const v = await uaData.getHighEntropyValues([
      'platform',
      'platformVersion',
      'model',
      'architecture',
      'uaFullVersion',
    ])
    highEntropy = {
      platform: v.platform || undefined,
      platform_version: v.platformVersion || undefined,
      model: v.model || undefined,
      arch: v.architecture || undefined,
      browser_version: v.uaFullVersion || undefined,
    }
  } catch {
    // Permissions-Policy can block this; the sync snapshot stands on its own.
  }
})()

/** base64url so the value is header-safe regardless of locale/timezone characters. */
function encode(info: ClientInfo): string {
  const json = JSON.stringify(info)
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Headers to attach to a request. `X-Client-App` is tiny and goes on everything (it
 * is what labels a session "Admin portal"); the fuller `X-Client-Info` is only worth
 * its ~300 bytes on the calls that CREATE or refresh a session, which is where the
 * server reads it.
 */
export function clientHeaders(url: string): Record<string, string> {
  const headers: Record<string, string> = { 'X-Client-App': APP_NAME }
  if (url.includes('/auth/')) {
    try {
      headers['X-Client-Info'] = encode({ ...collectSync(), ...highEntropy })
    } catch {
      // Encoding must never block a sign-in.
    }
  }
  return headers
}
