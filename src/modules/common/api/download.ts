import { buildApiUrl } from '@/core/api/build-api-url'
import { tokenStorage } from '@/core/auth/token'

/**
 * Fetch a file export (needs the bearer token, so not a plain link) and save it under the name
 * the server sends in `Content-Disposition`.
 */
export async function downloadFile(
  path: string,
  fallbackName: string
): Promise<void> {
  const token = tokenStorage.getAccessToken()
  const r = await fetch(buildApiUrl(path), {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!r.ok) throw new Error(String(r.status))
  const name =
    /filename="([^"]+)"/.exec(
      r.headers.get('Content-Disposition') ?? ''
    )?.[1] ?? fallbackName
  const url = URL.createObjectURL(await r.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
