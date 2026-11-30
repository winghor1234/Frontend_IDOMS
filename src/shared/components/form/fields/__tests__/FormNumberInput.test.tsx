import { fireEvent, render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { FormNumberInput } from '../FormNumberInput'

function Harness({ qty, trimZeros }: { qty: number; trimZeros?: boolean }) {
  const form = useForm({ defaultValues: { qty } })
  return (
    <FormProvider {...form}>
      <FormNumberInput
        name="qty"
        label="Qty"
        decimals={5}
        trimZeros={trimZeros}
      />
    </FormProvider>
  )
}

/** A field bound before its real value exists — e.g. `useForm({ defaultValues })` called on a
 *  render where async data hadn't arrived yet — then corrected once a later `reset()` applies
 *  the real data. Mirrors the EquipmentRulesForm mount race: field.value starts `undefined`. */
function ResetHarness({ resetTo }: { resetTo: number }) {
  const form = useForm<{ qty: number | undefined }>({
    defaultValues: { qty: undefined },
  })
  return (
    <FormProvider {...form}>
      <FormNumberInput name="qty" label="Qty" />
      <button type="button" onClick={() => form.reset({ qty: resetTo })}>
        Load real data
      </button>
    </FormProvider>
  )
}

/**
 * `trimZeros` is a passthrough prop threaded through `ControlledNumberInput` to the
 * underlying `NumberInput` — this pins that the wiring survives react-hook-form's
 * `Controller`, not just a direct render of `NumberInput` itself.
 */
describe('FormNumberInput trimZeros', () => {
  it('forwards trimZeros to the underlying NumberInput', () => {
    render(<Harness qty={10} trimZeros />)
    expect(
      screen.getByRole<HTMLInputElement>('textbox', { name: 'Qty' }).value
    ).toBe('10')
  })

  it('still pads when trimZeros is left off', () => {
    render(<Harness qty={10} />)
    expect(
      screen.getByRole<HTMLInputElement>('textbox', { name: 'Qty' }).value
    ).toBe('10.00000')
  })
})

describe('FormNumberInput mounted before its real value arrives', () => {
  it('writes the min fallback on mount, then recovers once reset() applies real data', () => {
    render(<ResetHarness resetTo={42} />)
    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: 'Qty',
    })
    // field.value is undefined at mount (data not loaded yet) — the mount-write effect
    // coerces it to the min fallback (0) rather than leaving it blank.
    expect(input.value).toBe('0')

    fireEvent.click(screen.getByRole('button', { name: /load real data/i }))

    // reset() must win: the field settles on the real value, not the mount-time fallback.
    expect(input.value).toBe('42')
  })
})
