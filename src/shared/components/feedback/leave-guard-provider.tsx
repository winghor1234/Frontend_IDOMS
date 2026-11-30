import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'

import { LeaveGuardDialog, type LeaveGuardTone } from './leave-guard-dialog'

export type { LeaveGuardTone } from './leave-guard-dialog'

export type LeaveGuardCopy = {
  tone: LeaveGuardTone
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
}

export type LeaveGuardHandle = {
  /** Resolves `true` if the visitor chose to leave, `false` if they chose to stay. */
  promise: Promise<boolean>
  /** Settle as "stay" without the visitor answering — for a guard that unmounts mid-prompt. */
  dismiss: () => void
}

type LeaveGuardPrompt = (copy: LeaveGuardCopy) => LeaveGuardHandle

let warnedNoProvider = false

/**
 * No `<LeaveGuardProvider>` above the caller (a stray mount, or a unit test that renders a
 * guarded component on its own). A guard must never hang or silently allow navigation just
 * because nobody wired the dialog up, so this falls back to the one thing that always works.
 */
const fallbackPrompt: LeaveGuardPrompt = (copy) => {
  if (import.meta.env.DEV && !warnedNoProvider) {
    warnedNoProvider = true
    console.warn(
      'useLeaveGuardPrompt() called with no LeaveGuardProvider mounted — falling back to window.confirm.'
    )
  }
  const left = window.confirm(`${copy.title}\n\n${copy.description}`)
  return { promise: Promise.resolve(left), dismiss: () => {} }
}

const LeaveGuardContext = createContext<LeaveGuardPrompt>(fallbackPrompt)

export function useLeaveGuardPrompt(): LeaveGuardPrompt {
  return useContext(LeaveGuardContext)
}

type PendingRequest = {
  settled: boolean
  resolve: (value: boolean) => void
}

/**
 * Mounts the single `LeaveGuardDialog` instance every `useLeaveGuard` call in the app shares.
 *
 * One instance rather than one per guard: it lives above `RouterProvider` (see
 * `modal-provider.tsx`), so it survives the route unmount when "leave" is chosen and can animate
 * out on its own schedule instead of disappearing mid-click with the page underneath it.
 */
export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  const pendingRef = useRef<PendingRequest | null>(null)
  const [open, setOpen] = useState(false)
  // Kept after close so the exit animation shows real copy rather than blanking mid-fade.
  const [copy, setCopy] = useState<LeaveGuardCopy | null>(null)

  const settle = useCallback((value: boolean) => {
    const request = pendingRef.current
    if (!request || request.settled) return
    request.settled = true
    pendingRef.current = null
    setOpen(false)
    request.resolve(value)
  }, [])

  const prompt = useCallback<LeaveGuardPrompt>(
    (requestCopy) => {
      if (pendingRef.current) {
        // Something is already on screen — e.g. an editor form and its translations panel are
        // both dirty and both armed a guard on the same navigation. A second, invisible request
        // must not silently wave itself through; "stay" is the only safe default for an answer
        // nobody actually gave. The first dialog is untouched.
        return { promise: Promise.resolve(false), dismiss: () => {} }
      }
      const promise = new Promise<boolean>((resolve) => {
        pendingRef.current = { settled: false, resolve }
      })
      setCopy(requestCopy)
      setOpen(true)
      return { promise, dismiss: () => settle(false) }
    },
    [settle]
  )

  // Guards against the provider itself going away with a prompt still unanswered (fast refresh,
  // a test unmounting the tree) — otherwise that promise, and whatever awaits it, hangs forever.
  useEffect(() => () => settle(false), [settle])

  return (
    <LeaveGuardContext.Provider value={prompt}>
      {children}
      {copy ? (
        <LeaveGuardDialog
          open={open}
          tone={copy.tone}
          title={copy.title}
          description={copy.description}
          confirmLabel={copy.confirmLabel}
          cancelLabel={copy.cancelLabel}
          onConfirm={() => settle(true)}
          onCancel={() => settle(false)}
        />
      ) : null}
    </LeaveGuardContext.Provider>
  )
}
