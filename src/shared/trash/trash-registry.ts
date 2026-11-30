import type { LucideIcon } from 'lucide-react'
import type { TrashResource } from './types'

/**
 * What the shared Trash surfaces need to know about a module, registered BY that module.
 *
 * The one thing this must never do is guess a query key. The `all` shapes genuinely differ
 * across modules — `['roles']`, `['branches', orgId]`, `['currencies', 'modules']` — and
 * TanStack reports no error when an invalidation matches zero queries, so a guessed key fails
 * silently and leaves a restored row invisible until the next hard reload. Each module hands in
 * its own factory's `all` instead.
 */
export interface TrashResourceConfig {
  resource: TrashResource
  /**
   * The module's own `<x>Keys.all`. Invalidated after a restore or purge. Pass the factory's
   * value — never a hand-written literal.
   */
  queryKey: readonly unknown[]
  /** Route back to the live list, e.g. `/currencies`. */
  backHref: string
  icon?: LucideIcon
}

const REGISTRY = new Map<TrashResource, TrashResourceConfig>()

/**
 * Called once per module at import time (from the module's route export, so it runs before the
 * page renders). Re-registering the same resource overwrites — hot reload replays module bodies,
 * and throwing there would break the dev server for no benefit.
 */
export function registerTrashResource(config: TrashResourceConfig): void {
  REGISTRY.set(config.resource, config)
}

export function getTrashResource(
  resource: TrashResource
): TrashResourceConfig | undefined {
  return REGISTRY.get(resource)
}

/**
 * Every registered config. Used by the Trash Center to label its rail — a resource the backend
 * reports a count for but that no module has registered still renders, with its raw key as the
 * label, rather than vanishing from a summary that says it exists.
 */
export function listTrashResources(): TrashResourceConfig[] {
  return [...REGISTRY.values()]
}
