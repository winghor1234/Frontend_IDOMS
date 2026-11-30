import * as React from 'react'
import type {
  TranslatableEntity,
  TranslationsPayload,
} from '@/shared/translations'

export interface EntityTranslationsDraft {
  entityType: TranslatableEntity
  payload: TranslationsPayload
  setPayload: (next: TranslationsPayload) => void
  /** Set once the record exists — the retry anchor for the POST-then-PUT modules. */
  savedEntityId: string | null
  markSaved: (id: string) => void
  /** Clears the payload, `dirtyRef`, AND `savedEntityId`, synchronously — the draft returns to
   *  its pristine, no-record-yet state. */
  reset: () => void
  /** Mirrors "is there anything unsaved", readable synchronously by a leave-guard at
   *  navigation time — a `useState` read there could still see the pre-clear value in the
   *  same tick a successful save resets it. */
  dirtyRef: React.RefObject<boolean>
}

const TranslationsDraftContext =
  React.createContext<EntityTranslationsDraft | null>(null)

/**
 * Page-side: owns the translations typed in while a record does not exist yet.
 *
 * A create page mounts this ABOVE its form/editor/wizard so the draft survives whatever that
 * shell does internally — e.g. the categories wizard unmounts the identity step (and with it
 * anything living in the card's own state) when the operator moves to step 2 and back.
 */
export function useEntityTranslationsDraft(
  entityType: TranslatableEntity
): EntityTranslationsDraft {
  const [payload, setPayload] = React.useState<TranslationsPayload>({})
  const [savedEntityId, setSavedEntityId] = React.useState<string | null>(null)
  const dirtyRef = React.useRef(false)

  return React.useMemo<EntityTranslationsDraft>(
    () => ({
      entityType,
      payload,
      setPayload: (next) => {
        dirtyRef.current = Object.keys(next).length > 0
        setPayload(next)
      },
      savedEntityId,
      markSaved: setSavedEntityId,
      reset: () => {
        dirtyRef.current = false
        setPayload({})
        // Every existing caller invokes this right before navigating away from the page that
        // owns this draft, so the component unmounts immediately after — `savedEntityId`
        // staying set never mattered. "Save & add another" is the first flow that stays
        // mounted past a successful create, and without this, its second submit would hit the
        // "already exists" guard below and silently no-op instead of creating anything.
        setSavedEntityId(null)
      },
      dirtyRef,
    }),
    [entityType, payload, savedEntityId]
  )
}

export function EntityTranslationsDraftProvider({
  draft,
  children,
}: {
  draft: EntityTranslationsDraft
  children: React.ReactNode
}) {
  return (
    <TranslationsDraftContext.Provider value={draft}>
      {children}
    </TranslationsDraftContext.Provider>
  )
}

/**
 * Card-side read. Matches on `entityType` and returns `null` on a mismatch (or when there is no
 * provider at all) rather than handing back a differently-typed draft.
 *
 * The match matters because nested editors are a live pattern here (`MenuEditor` renders
 * `MenuPortionsStep`) — without it, a future translations card for a nested entity dropped
 * inside a parent's tree would silently feed its text into the PARENT's create payload. A
 * mismatch instead falls through to the card's ordinary "save this record first" message.
 */
export function useEntityTranslationsDraftContext(
  entityType: TranslatableEntity
): EntityTranslationsDraft | null {
  const ctx = React.useContext(TranslationsDraftContext)
  return ctx && ctx.entityType === entityType ? ctx : null
}
