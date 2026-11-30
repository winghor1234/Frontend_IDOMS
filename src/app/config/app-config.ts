import { env } from './env'

export const appConfig = {
  name: env.appName,
  version: '0.1.0',
  api: { baseUrl: env.apiBaseUrl, timeout: 15_000 },
  auth: { accessTokenTtl: 15 * 60, refreshTokenTtl: 7 * 24 * 60 * 60 },
  pagination: { defaultLimit: 20 },
  upload: { maxSizeMb: 10 },
}
