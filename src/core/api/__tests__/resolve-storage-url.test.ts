import { describe, expect, it } from 'vitest'
import { env } from '@/app/config/env'
import { resolveStorageUrl } from '../build-api-url'

/**
 * The backend hands back two structurally different image URLs depending on `STORAGE_DRIVER`:
 * s3 (dev, Cloudflare R2) presigns an absolute URL, local (production today) returns a bare
 * `/uploads/<key>` meant for the API host. Left as-is, the browser asks the SPA's own origin for
 * that path and nginx's `try_files … /index.html` answers 200 with the index page — a broken
 * `<img>` and no network error to notice. Hence: re-base relative paths, never touch the rest.
 */
describe('resolveStorageUrl', () => {
  const origin = env.apiBaseUrl.replace(/\/$/, '')

  it('re-bases a local-driver path onto the API origin', () => {
    expect(resolveStorageUrl('/uploads/org/1/payment-methods/a.webp')).toBe(
      `${origin}/uploads/org/1/payment-methods/a.webp`
    )
  })

  it('leaves an absolute presigned URL alone', () => {
    // Rewriting these would corrupt the signature and 403 every image in dev.
    const presigned =
      'https://acct.r2.cloudflarestorage.com/bucket/org/1/a.webp?X-Amz-Signature=abc'
    expect(resolveStorageUrl(presigned)).toBe(presigned)
    expect(resolveStorageUrl('http://localhost:8080/uploads/a.webp')).toBe(
      'http://localhost:8080/uploads/a.webp'
    )
  })

  it('leaves staged-file URLs alone', () => {
    // `ImageInput` hands object URLs down the same prop as stored images.
    expect(resolveStorageUrl('blob:http://localhost:3100/abc-123')).toBe(
      'blob:http://localhost:3100/abc-123'
    )
    expect(resolveStorageUrl('data:image/webp;base64,AAAA')).toBe(
      'data:image/webp;base64,AAAA'
    )
  })

  it('passes an empty string through rather than returning the bare origin', () => {
    // Callers use `url` as the "has an image" flag; `''` → `origin` would render a broken img.
    expect(resolveStorageUrl('')).toBe('')
  })
})
