import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initApp } from '@/app/boot/init-app'
import { env } from '@/app/config/env'
import { AppProvider } from '@/app/providers/app-provider'
import { initServiceWorker } from '@/workers/register-sw'
import '@/styles/globals.css'

initApp()

async function bootstrap() {
  if (env.isDev && 'serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations()
    if (registrations.length > 0) {
      await Promise.all(
        registrations.map((registration) => registration.unregister())
      )
      // The now-dead SW just served THIS document (and its JS) from a stale
      // precache, so the running code is old. Drop the caches and reload once
      // into fresh code. A sessionStorage flag prevents any reload loop.
      if ('caches' in window) {
        const keys = await caches.keys()
        await Promise.all(keys.map((key) => caches.delete(key)))
      }
      if (!sessionStorage.getItem('sw-busted')) {
        sessionStorage.setItem('sw-busted', '1')
        window.location.reload()
        return
      }
    }
  }

  // Built apps only: in dev the block above deliberately unregisters instead.
  if (!env.isDev) initServiceWorker()

  let rootElement = document.getElementById('root')
  if (!rootElement) {
    rootElement = document.createElement('div')
    rootElement.id = 'root'
    document.body.appendChild(rootElement)
  }

  createRoot(rootElement).render(
    <StrictMode>
      <AppProvider />
    </StrictMode>
  )
}

// A failure here leaves an empty #root and nothing in the console. Missing chunks
// are handled by the inline recovery script in index.html, so anything that reaches
// this handler is a genuine bootstrap bug and should be visible.
void bootstrap().catch((error: unknown) => {
  console.error('[boot] bootstrap failed', error)
})
