import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface BranchState {
  branchId: string | null
  setBranchId: (id: string | null) => void
}

export const branchStore = create<BranchState>()(
  persist(
    (set) => ({
      branchId: null,
      setBranchId: (branchId) => set({ branchId }),
    }),
    {
      // `branchId` is a server id and is sent as `branch_id` on nearly every scoped list
      // query, so a value persisted before the id migration resolves to nothing: lists come
      // back empty (or 403) until the user happens to re-pick a branch, with no error to
      // explain it. Reset to null and let the branch picker re-select.
      name: 'bs-branch',
      version: 1,
      migrate: () => ({ branchId: null }),
    }
  )
)
