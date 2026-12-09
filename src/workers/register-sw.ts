import { registerSW } from 'virtual:pwa-register'

/** How often an open tab asks the server whether a newer build exists. */
const SW_UPDATE_INTERVAL_MS = 15 * 60 * 1000


const AUTO_UPDATE_FLAG = 'nafri:sw:auto-updated'

function autoUpdateAlreadyUsed(): boolean {
  try {
    return sessionStorage.getItem(AUTO_UPDATE_FLAG) === '1'
  } catch {
    // Storage disabled — refuse the automatic path rather than risk the loop.
    return true
  }
}

function markAutoUpdateUsed(): void {
  try {
    sessionStorage.setItem(AUTO_UPDATE_FLAG, '1')
  } catch {
    // ignore
  }
}

/** Remove all Workbox / Cache API entries for this origin. */
async function clearAppCaches(): Promise<void> {
  if (!('caches' in window)) return
  const keys = await caches.keys()
  await Promise.all(keys.map((key) => caches.delete(key)))
}

/**
 * Call once before mounting React, and only in a built app — in dev these apps deliberately
 * unregister any service worker instead (see `main.tsx`).
 */
export function initServiceWorker(): void {
  let autoUpdating = false

  const updateSW = registerSW({
    onNeedRefresh() {
      if (autoUpdating) return
      if (autoUpdateAlreadyUsed()) {
        console.warn(
          '[PWA] Update already auto-applied this session — leaving the new worker waiting'
        )
        return
      }
      autoUpdating = true
      markAutoUpdateUsed()

      void clearAppCaches()
        .then(() => updateSW(true))
        .catch((err: unknown) => {
          autoUpdating = false
          console.error('[PWA] Auto-update failed:', err)
        })
    },

    onRegistered(reg) {
      if (!reg) return
      console.info('[PWA] Service worker registered', reg.scope)

      // The admin portal stays open for hours at a time, so poll for a new build rather than
      // relying on a page load to discover one.
      setInterval(() => {
        void reg.update()
      }, SW_UPDATE_INTERVAL_MS)

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void reg.update()
      })
    },

    onRegisterError(err) {
      console.error('[PWA] Service worker registration failed:', err)
    },
  })
}
