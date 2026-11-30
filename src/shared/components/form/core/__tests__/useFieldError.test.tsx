import { render, screen } from '@testing-library/react'
import * as React from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { Field } from '../../fields/Field'
import {
  type ExternalFieldErrorLookup,
  ExternalFieldErrorProvider,
} from '../useFieldError'

/**
 * `useFieldError` backs every `Form*` control in the app, so the contract that matters most here is
 * the negative one: with no provider mounted, nothing about it may have changed.
 */

type HarnessProps = {
  lookup?: ExternalFieldErrorLookup
  /** Set a real RHF error on `branch`, to check which of the two wins. */
  rhfMessage?: string
}

function Harness({ lookup, rhfMessage }: HarnessProps) {
  const form = useForm({ defaultValues: { branch: '' } })

  React.useEffect(() => {
    if (rhfMessage) form.setError('branch', { message: rhfMessage })
  }, [form, rhfMessage])

  const body = (
    <Field name="branch" label="Branch" hint="Pick a branch">
      <input {...form.register('branch')} />
    </Field>
  )

  return (
    <FormProvider {...form}>
      {lookup ? (
        <ExternalFieldErrorProvider value={lookup}>
          {body}
        </ExternalFieldErrorProvider>
      ) : (
        body
      )}
    </FormProvider>
  )
}

const lookupFor = (
  entries: Record<string, string>
): ExternalFieldErrorLookup => {
  return (name) =>
    entries[name] ? { message: entries[name] as string } : undefined
}

describe('useFieldError', () => {
  it('renders no error and keeps the hint when no provider is mounted', () => {
    render(<Harness />)

    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('Pick a branch')).toBeTruthy()
  })

  it('renders an external message under the field', () => {
    render(<Harness lookup={lookupFor({ branch: 'Main Branch not found' })} />)

    expect(screen.getByRole('alert').textContent).toBe('Main Branch not found')
  })

  it('suppresses the hint once an external message is showing', () => {
    render(<Harness lookup={lookupFor({ branch: 'Main Branch not found' })} />)

    expect(screen.queryByText('Pick a branch')).toBeNull()
  })

  it('ignores a lookup that has nothing to say about this field', () => {
    render(<Harness lookup={lookupFor({ category: 'Unknown category' })} />)

    expect(screen.queryByRole('alert')).toBeNull()
  })

  // Should a resolver ever be added to one of the import grids, a real validation failure must not
  // end up competing with a published message for the same input.
  it('lets a real RHF error win over the external one', () => {
    render(
      <Harness
        lookup={lookupFor({ branch: 'external' })}
        rhfMessage="from the resolver"
      />
    )

    expect(screen.getByRole('alert').textContent).toBe('from the resolver')
  })
})
