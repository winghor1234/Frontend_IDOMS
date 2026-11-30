import type { TranslatableEntity } from './types'

/**
 * Derived from a factory, never hand-written literals — the house rule. Cross-module
 * invalidation imports THIS factory rather than retyping the array, because TanStack
 * reports no error when a key matches zero queries and a drifted literal silently
 * refetches nothing.
 */
export const translationsKeys = {
  all: ['translations', 'modules'] as const,
  detail: (entityType: TranslatableEntity, id: string) =>
    [...translationsKeys.all, entityType, id] as const,
}
