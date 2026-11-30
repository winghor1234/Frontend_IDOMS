/**
 * Regenerate `src/routeTree.gen.ts` from the `__virtual.ts` configs, then make it read-only.
 *
 * The lock is not paranoia: a Vite dev server running in this folder — including one owned by
 * a different editor session — re-writes this file from its own in-memory virtual config the
 * moment it sees the change, silently reverting a fresh generate before `tsc` can read it.
 * Marking the file read-only immediately after writing closes that window; the dev server logs
 * a write failure instead of corrupting the tree.
 *
 * Usage:
 *   node scripts/regen-routes.mjs && bun run typecheck && node scripts/regen-routes.mjs --unlock
 *
 * Always unlock when you are done, or the next `vite dev` cannot regenerate at all.
 */
import { chmodSync } from 'node:fs'
import { Generator, getConfig } from '@tanstack/router-generator'

const TREE = 'src/routeTree.gen.ts'

if (process.argv.includes('--unlock')) {
  chmodSync(TREE, 0o644)
  console.log('✓ routeTree.gen.ts unlocked')
} else {
  chmodSync(TREE, 0o644)
  const config = await getConfig({ autoCodeSplitting: true }, process.cwd())
  await new Generator({ config, root: process.cwd() }).run()
  chmodSync(TREE, 0o444)
  console.log('✓ routeTree.gen.ts regenerated and locked')
}
