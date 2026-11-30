import { render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { FormSwitch } from '../FormSwitch'

function Harness({ checked }: { checked: boolean }) {
  const form = useForm({ defaultValues: { on_sale: checked } })
  return (
    <FormProvider {...form}>
      <FormSwitch name="on_sale" label="On sale" />
    </FormProvider>
  )
}

/**
 * The checked track must be unmistakable. `FormSwitch` once overrode the base `Switch`'s
 * `bg-primary` with `bg-accent` — the 8 % brand hover tint — so "On sale" read as off
 * while it was on. The base component owns the track colour; the wrapper never restyles it.
 */
describe('FormSwitch', () => {
  it('paints a checked switch with the primary track, never the accent tint', () => {
    render(<Harness checked />)
    const control = screen.getByRole('switch', { name: 'On sale' })
    expect(control.getAttribute('data-state')).toBe('checked')
    expect(control.className).toContain('data-[state=checked]:bg-primary')
    expect(control.className).not.toContain('bg-accent')
  })

  it('leaves the unchecked track alone', () => {
    render(<Harness checked={false} />)
    const control = screen.getByRole('switch', { name: 'On sale' })
    expect(control.getAttribute('data-state')).toBe('unchecked')
    expect(control.className).not.toContain('bg-accent')
  })
})
