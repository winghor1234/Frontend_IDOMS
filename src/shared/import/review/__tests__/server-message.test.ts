import i18next from 'i18next'
import { beforeAll, describe, expect, it } from 'vitest'

import { resolveServerMessage } from '../server-message'

/**
 * The three-tier fallback, exercised against a REAL i18next instance rather than a stub.
 *
 * The whole shared-serverErrors tier rests on i18next resolving a key array to the first key that
 * exists, so a fake `t` would only assert that this file passes the keys in the order it intends —
 * not that the order does anything. Booting a tiny instance costs nothing and pins the behaviour we
 * are actually relying on.
 */

let t: typeof i18next.t

beforeAll(async () => {
  const instance = i18next.createInstance()
  await instance.init({
    lng: 'en',
    resources: {
      en: {
        translation: {
          import: {
            serverErrors: {
              branchNotFound:
                'No branch named “{{value}}” in this organisation',
              duplicateInFile: 'An earlier row already uses this key.',
            },
          },
          modules: {
            units: {
              import: {
                serverErrors: {
                  familyFixed:
                    '“{{value}}” is a {{current}} unit and cannot become {{requested}}',
                  branchNotFound: 'A unit-specific override',
                },
              },
            },
          },
        },
      },
    },
  })
  t = instance.t
})

const PREFIX = 'modules.units.import'

const rejection = (
  serverCode: string | null,
  serverParams: Record<string, string | null> | null = null,
  serverMessage: string | null = 'the backend’s English sentence'
) => ({ serverMessage, serverCode, serverParams })

describe('resolveServerMessage', () => {
  it('renders the backend’s English when the rejection carried no code', () => {
    expect(resolveServerMessage(t, PREFIX, rejection(null))).toBe(
      'the backend’s English sentence'
    )
  })

  it('falls back to the backend’s English for a code nobody has translated yet', () => {
    expect(
      resolveServerMessage(t, PREFIX, rejection('somethingBrandNew'))
    ).toBe('the backend’s English sentence')
  })

  it('uses the module’s own copy, interpolating the whole detail bag', () => {
    const message = resolveServerMessage(
      t,
      PREFIX,
      rejection('familyFixed', {
        value: 'kg',
        current: 'mass',
        requested: 'count',
      })
    )

    expect(message).toBe('“kg” is a mass unit and cannot become count')
  })

  it('falls through to the SHARED tier for a code the module does not define', () => {
    const message = resolveServerMessage(
      t,
      'modules.categories.import',
      rejection('branchNotFound', { value: 'Nowhere' })
    )

    expect(message).toBe('No branch named “Nowhere” in this organisation')
  })

  it('lets a module OVERRIDE a shared code', () => {
    const message = resolveServerMessage(
      t,
      PREFIX,
      rejection('branchNotFound', { value: 'Nowhere' })
    )

    expect(message).toBe('A unit-specific override')
  })

  it('resolves the runner’s duplicateInFile, which belongs to no module', () => {
    expect(resolveServerMessage(t, PREFIX, rejection('duplicateInFile'))).toBe(
      'An earlier row already uses this key.'
    )
  })

  // Empty string, not the literal "undefined" — this renders straight into the banner.
  it('renders nothing rather than “undefined” when there is no message at all', () => {
    expect(resolveServerMessage(t, PREFIX, rejection(null, null, null))).toBe(
      ''
    )
  })
})
