import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MeRole, Organization, User } from '@/core/types/auth'
import { clearRecents } from '@/shared/search/recents-store'
import { tokenStorage } from './token'

/**
 * Mirrors what `GET /me` actually sends today (`MeResponse['entitlements']` in
 * core/types/auth.ts) — `modules`/`limits`/`usage`, nothing else. `features` is
 * optional because no current call path populates it (the richer
 * `GET /entitlements/me` payload, which does include it, is defined on the
 * backend but nothing on the frontend fetches it yet); `useCan` already treats
 * a missing list as "nothing unlocked" rather than crashing.
 */
export interface Entitlements {
  modules: string[]
  limits: Record<string, number>
  usage: Record<string, number>
  features?: string[]
}

interface AuthState {
  user: User | null
  organization: Organization | null
  /** The role name shown in app chrome. Null until `/me` lands, or when no org is selected. */
  role: MeRole | null
  permissions: string[]
  entitlements: Entitlements
  isAuthenticated: boolean
  isLoading: boolean
  setAuth: (
    user: User,
    org: Organization,
    role: MeRole | null,
    permissions: string[],
    entitlements: AuthState['entitlements']
  ) => void
  setLoading: (loading: boolean) => void
  logout: () => void
}

export const authStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      organization: null,
      role: null,
      permissions: [],
      entitlements: { modules: [], limits: {}, usage: {} },
      isAuthenticated: false,
      isLoading: true,
      setAuth: (user, organization, role, permissions, entitlements) =>
        set({
          user,
          organization,
          role,
          permissions,
          entitlements,
          isAuthenticated: true,
          isLoading: false,
        }),
      setLoading: (isLoading) => set({ isLoading }),
      logout: () => {
        tokenStorage.clear()
        // Recents are per-device, but a shared workstation has many USERS on one device — the
        // next person signing in here must not see the last one's recent records.
        clearRecents()
        set({
          user: null,
          organization: null,
          role: null,
          permissions: [],
          entitlements: { modules: [], limits: {}, usage: {} },
          isAuthenticated: false,
          isLoading: false,
        })
      },
    }),
    {
      name: 'bs-auth',
      /**
       * Audit deliverable (A07): never persist server-issued data into
       * localStorage. The user / organization snapshot used to live in
       * the partialize block and went stale on every permission change
       * (and survived removal from the org). Now the store is purely a
       * mirror of the TanStack Query cache; nothing is written to disk.
       *
       * If we ever want to restore a "guess" state before the first
       * /me roundtrip, restore ``isAuthenticated`` only.
       */
      partialize: () => ({}) as Partial<AuthState>,
    }
  )
)
