import { env } from '@/app/config/env'

export function buildApiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`
  if (p.startsWith('/api/v1')) return p

  const base = env.apiBaseUrl.replace(/\/$/, '')
  if (base === '/api' || base === '') {
    const root = base === '' ? '/api' : base
    return `${root}/v1${p}`
  }
  return `${base}/api/v1${p}`
}

export function buildStaticUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`
  return `${env.apiBaseUrl.replace(/\/$/, '')}${p}`
}


export function resolveStorageUrl(url: string): string {
  if (!url || /^(https?:|data:|blob:)/i.test(url)) return url
  return buildStaticUrl(url)
}
