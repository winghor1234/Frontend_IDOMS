import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'

import { cn } from '@/core/utils/cn'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'

import { Field } from './Field'

/**
 * A yes / no / don't-care control, stored as `true | false | undefined`.
 *
 * A `Switch` cannot express this. With two states, "off" has to serve as both "filter for false"
 * and "don't filter", and the two are different questions — a switch labelled "Active" can never
 * ask to see the INACTIVE rows. Three visible choices also make the neutral state something you
 * can see rather than infer, which matters when a panel has a dozen of these and you are trying to
 * work out why the result count is what it is.
 *
 * `anyLabel` / `trueLabel` / `falseLabel` take display text: for most fields Yes/No is right, but
 * the domain pair usually reads better (`System` / `Custom`, `Tracked` / `Untracked`).
 */

type Props = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  anyLabel: string
  trueLabel: string
  falseLabel: string
  disabled?: boolean
  className?: string
}

const ANY = 'any'
const YES = 'yes'
const NO = 'no'

function toToken(value: unknown): string {
  if (value === true) return YES
  if (value === false) return NO
  return ANY
}

export function FormTriState({
  name,
  label,
  hint,
  anyLabel,
  trueLabel,
  falseLabel,
  disabled,
  className,
}: Props) {
  const { control } = useFormContext()

  return (
    <Field name={name} label={label} hint={hint}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            disabled={disabled}
            value={toToken(field.value)}
            // Radix emits '' when the active item is pressed again. That would leave the group
            // with nothing selected, so it is folded back to the neutral state instead.
            onValueChange={(next) => {
              if (next === YES) field.onChange(true)
              else if (next === NO) field.onChange(false)
              else field.onChange(undefined)
            }}
            className={cn('justify-start', className)}
          >
            <ToggleGroupItem value={ANY} className="px-3">
              {anyLabel}
            </ToggleGroupItem>
            <ToggleGroupItem value={YES} className="px-3">
              {trueLabel}
            </ToggleGroupItem>
            <ToggleGroupItem value={NO} className="px-3">
              {falseLabel}
            </ToggleGroupItem>
          </ToggleGroup>
        )}
      />
    </Field>
  )
}
