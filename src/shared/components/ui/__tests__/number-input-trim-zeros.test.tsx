import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { NumberInput } from '../number-Input'

/**
 * `trimZeros` end to end through the real component, not just the pure formatter.
 *
 * `formatGroupedTrimmed` is covered in isolation by `number-input-decimals.test.ts`; this
 * file exists because the display path also runs through `React.useState`'s lazy
 * initializer, a value-change effect, and `handleBlur` — any of which could silently keep
 * calling the old `formatGrouped` if the `format` closure were wired up wrong.
 */
function Harness({
  initial,
  decimals = 5,
  step = 1,
}: {
  initial: number
  decimals?: number
  step?: number
}) {
  const [value, setValue] = React.useState(initial)
  return (
    <NumberInput
      value={value}
      onChange={setValue}
      decimals={decimals}
      step={step}
      trimZeros
    />
  )
}

describe('NumberInput trimZeros', () => {
  it('renders without padding, unlike the untrimmed default', () => {
    render(<NumberInput value={1} onChange={vi.fn()} decimals={5} trimZeros />)
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('1')
  })

  it('pads by default — trimZeros must be opted into', () => {
    render(<NumberInput value={1} onChange={vi.fn()} decimals={5} />)
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('1.00000')
  })

  it('collapses a typed "1.50000" to "1.5" on blur, committing the parsed value', () => {
    render(<Harness initial={1} />)
    const input = screen.getByRole<HTMLInputElement>('textbox')
    fireEvent.change(input, { target: { value: '1.50000' } })
    fireEvent.blur(input)
    expect(input.value).toBe('1.5')
  })

  /*
   * The load-bearing case: a dangling "7." never parses (see `cleanDecimalInput`), so
   * `onChange` is never called. Blur must therefore settle back to the value the field
   * still holds ("1", the original prop) — not "7", and not "7.00000".
   */
  it('discards a dangling decimal point on blur instead of committing it', () => {
    render(<Harness initial={1} />)
    const input = screen.getByRole<HTMLInputElement>('textbox')
    fireEvent.change(input, { target: { value: '7.' } })
    expect(input.value).toBe('7.')
    fireEvent.blur(input)
    expect(input.value).toBe('1')
  })

  it('shows a stepped value trimmed, float noise rounded away at the decimals cap', async () => {
    const user = userEvent.setup()
    render(<Harness initial={0.1} step={0.00001} />)
    const increase = screen.getByRole('button', { name: 'Increase' })
    await user.click(increase)
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('0.10001')
  })
})
