/**
 * Turn a *share page* link into a URL that actually serves image bytes.
 *
 * People paste what the "Share" button gives them — a Google Drive viewer page, a Dropbox preview
 * page — into an `image_url` cell. Those URLs return an HTML page, so `<img src>` renders a broken
 * image and the server-side import rejects them as "Unsupported image type text/html". Rewriting the
 * few well-known share forms to their direct-bytes equivalent makes both work.
 *
 * Mirrored server-side in `nafri-backend/src/infra/storage/remote-image.ts` (`toDirectImageUrl`)
 * so an unedited spreadsheet imports the same way it previews here. Anything unrecognised is
 * returned untouched.
 */

/** File-id bearing Google Drive/Docs forms: `/file/d/<id>/…`, `?id=<id>`, `/d/<id>`. */
const DRIVE_ID_PATTERNS = [
  /\/file\/d\/([\w-]{10,})/,
  /[?&]id=([\w-]{10,})/,
  /\/d\/([\w-]{10,})/,
]

/** Width of the Drive thumbnail we request — large enough to be the cover photo, not a 220px chip. */
const DRIVE_THUMB_WIDTH = 1600

function driveFileId(url: URL): string | null {
  const target = `${url.pathname}${url.search}`
  for (const pattern of DRIVE_ID_PATTERNS) {
    const match = target.match(pattern)
    if (match) return match[1] as string
  }
  return null
}

export function toDirectImageUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return trimmed

  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return trimmed
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return trimmed

  const host = url.hostname.toLowerCase().replace(/^www\./, '')

  // Google Drive / Docs share + viewer links. `drive.google.com/thumbnail` is the one endpoint that
  // reliably answers with image bytes for both public files and the `uc?export=view` interstitial.
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    if (url.pathname === '/thumbnail') return trimmed
    const id = driveFileId(url)
    if (id)
      return `https://drive.google.com/thumbnail?id=${id}&sz=w${DRIVE_THUMB_WIDTH}`
    return trimmed
  }

  // Dropbox share pages serve HTML unless asked for the raw file.
  if (host === 'dropbox.com') {
    url.searchParams.delete('dl')
    url.searchParams.set('raw', '1')
    return url.toString()
  }

  // GitHub blob pages are HTML; the raw host serves the file.
  if (host === 'github.com' && url.pathname.includes('/blob/')) {
    return `https://raw.githubusercontent.com${url.pathname.replace('/blob/', '/')}`
  }

  return trimmed
}

/** True when the link looks fetchable at all (the preview only renders http(s)). */
export function isHttpUrl(raw: string): boolean {
  return /^https?:\/\//i.test(raw.trim())
}
