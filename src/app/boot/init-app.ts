import { initSession } from './init-session'
import { initTheme } from './init-theme'

export function initApp() {
  initTheme()
  initSession()
}
