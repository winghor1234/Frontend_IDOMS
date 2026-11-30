import { describe, expect, it } from 'vitest'

import { en } from '../../i18n/en'
import { lo } from '../../i18n/lo'
import { ACTION_TONE } from '../presenters'
import { ACTIVITY_ACTIONS } from '../types'

const BUNDLES = { en, lo } as const

/**
 * Every key the backend can write into `audit_log.summary_key`.
 *
 * `summary_key` is persisted, so this is a wire contract with rows that already exist —
 * a key may be added here but never renamed. Keep it in step with the `summaryKey:`
 * call sites in the backend `src/**` (grep for `audit.summary.`).
 */
const BACKEND_SUMMARY_KEYS = [
  'rate_changed',
  'currency_added',
  'currency_removed',
  'updated',
  'deleted',
  'restored',
  'purged',
  'archived',
  'role_created',
  'role_deleted',
  'permission_granted',
  'permission_revoked',
] as const

describe('activity action coverage', () => {
  it('gives every action a tone', () => {
    for (const action of ACTIVITY_ACTIONS) {
      expect(ACTION_TONE[action], `tone for ${action}`).toBeDefined()
    }
    expect(Object.keys(ACTION_TONE).sort()).toEqual(
      [...ACTIVITY_ACTIONS].sort()
    )
  })

  for (const [lng, bundle] of Object.entries(BUNDLES)) {
    it(`translates every action label and sentence in ${lng}`, () => {
      for (const action of ACTIVITY_ACTIONS) {
        expect(
          bundle.modules.activity.action[action],
          `${lng} action.${action}`
        ).toBeTruthy()
        expect(
          bundle.modules.activity.sentence[action],
          `${lng} sentence.${action}`
        ).toBeTruthy()
      }
    })
  }
})

describe('backend summary keys', () => {
  /**
   * The backend asks for these by their FULL dotted path, so they have to sit at the
   * bundle root under `audit.summary`, not inside `modules.activity`. Nesting them one
   * level off is silent: `summaryText` passes `defaultValue: ''` and every row quietly
   * falls back to the generic per-action sentence.
   */
  for (const [lng, bundle] of Object.entries(BUNDLES)) {
    it(`resolves every backend summary key in ${lng}`, () => {
      const summary = bundle.audit.summary as Record<string, string>
      for (const key of BACKEND_SUMMARY_KEYS) {
        expect(summary[key], `${lng} audit.summary.${key}`).toBeTruthy()
      }
    })
  }
})
