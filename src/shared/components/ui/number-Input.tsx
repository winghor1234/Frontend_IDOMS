import { Minus, Plus } from 'lucide-react'
import * as React from 'react'
import { cn } from '@/core/utils/cn'

const groupedIntegerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
  useGrouping: true,
})

export function formatGroupedInteger(n: number): string {
  return groupedIntegerFormatter.format(Math.trunc(n))
}

/**
 * Grouped display carrying exactly `decimals` fraction digits.
 *
 * `decimals === 0` delegates to {@link formatGroupedInteger} — the field was
 * integer-only until money in two-fraction currencies had to be typed here, and every
 * existing caller must keep landing on that identical path.
 *
 * Money and percent fields want this padding — quantities use {@link formatGroupedTrimmed}.
 */
export function formatGrouped(
  n: number,
  decimals: number,
  padDecimals = true
): string {
  if (decimals <= 0) return formatGroupedInteger(n)
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: padDecimals ? decimals : 0,
    maximumFractionDigits: decimals,
    useGrouping: true,
  }).format(n)
}

/**
 * Grouped display carrying at most `maxDecimals` fraction digits, trailing zeros dropped:
 * `1.00000` reads as `1`, `0.10000` as `0.1`, `1.5` stays `1.5`.
 *
 * For quantities, where padding a count to "10.00000" implies a precision the
 * operator never typed. Money keeps {@link formatGrouped} — ฿425.50 must show its satang.
 * Same `maxDecimals <= 0` delegation to {@link formatGroupedInteger}, so a `trimZeros`
 * field that lands on the integer path (a whole-number quantity) produces the identical string.
 */
export function formatGroupedTrimmed(n: number, maxDecimals: number): string {
  if (maxDecimals <= 0) return formatGroupedInteger(n)
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
    useGrouping: true,
  }).format(n)
}

/**
 * Digits plus at most one decimal separator, everything else dropped.
 *
 * Returns the cleaned STRING rather than a number so a half-typed "425." survives to
 * the next keystroke — parsing mid-entry would collapse it to 425 and the user could
 * never reach the fraction.
 */
export function cleanDecimalInput(raw: string, allowNegative: boolean): string {
  const negative = allowNegative && raw.trim().startsWith('-')
  const [whole = '', ...rest] = raw.replace(/[^0-9.]/g, '').split('.')
  const body = rest.length ? `${whole}.${rest.join('')}` : whole
  return negative ? `-${body}` : body
}

export type NumberInputProps = {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** When true, shows thousands separators (e.g. 1,000). Form values stay numeric. */
  showThousandsSeparator?: boolean
  /**
   * Fraction digits this field accepts and displays. Defaults to 0 — the field was
   * integer-only, which suited a zero-fraction base currency but silently truncated
   * the cents off any price typed in USD or THB.
   *
   * Drive it from the currency's own exponent rather than hardcoding 2, so a kip
   * amount keeps its whole-number keypad and a baht one gets satang.
   */
  decimals?: number
  /**
   * Drop trailing fraction zeros from the settled display: `1` rather than `1.00000`.
   * `decimals` still caps what is shown and typed. Off by default — money and percent
   * fields rely on the padding (฿425.50, 12.50 %); set it on quantities.
   */
  trimZeros?: boolean
  disabled?: boolean
  className?: string
  id?: string
  'aria-invalid'?: boolean
  /** Names the field when no `<label>` points at it (a compact stepper in a cart row). */
  'aria-label'?: string
  prefix?: React.ReactNode
  suffix?: React.ReactNode
  /**
   * Drops the −/+ steppers, leaving a plain numeric field.
   *
   * The two steppers are `size-9` each, so they claim 72px before the input gets a
   * single pixel — in a narrow grid column that leaves nothing to type into. Set
   * this for values that are typed rather than nudged (prices, order quantities);
   * keep the steppers for small-range counts like covers or copies.
   */
  hideSteppers?: boolean
}

export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      value,
      onChange,
      min = 0,
      max = 100000000000,
      step = 1,
      showThousandsSeparator = true,
      decimals = 0,
      trimZeros = false,
      disabled = false,
      className,
      id,
      'aria-invalid': ariaInvalid,
      'aria-label': ariaLabel,
      prefix,
      suffix,
      hideSteppers = false,
    },
    ref
  ) => {
    const format = React.useCallback(
      (n: number) => {
        if (!showThousandsSeparator) return String(n)
        return trimZeros
          ? formatGroupedTrimmed(n, decimals)
          : formatGrouped(n, decimals)
      },
      [showThousandsSeparator, decimals, trimZeros]
    )

    const [displayValue, setDisplayValue] = React.useState(() => format(value))
    const isFocusedRef = React.useRef(false)

    React.useEffect(() => {
      if (!isFocusedRef.current) {
        setDisplayValue(format(value))
      }
    }, [value, format])

    const handleDecrement = () => {
      const next = Math.max(min, value - step)
      if (next !== value) {
        onChange(next)
        if (showThousandsSeparator) setDisplayValue(format(next))
      }
    }

    const handleIncrement = () => {
      const next = Math.min(max, value + step)
      if (next !== value) {
        onChange(next)
        if (showThousandsSeparator) setDisplayValue(format(next))
      }
    }

    const emptyValue = Math.min(max, Math.max(min, 0))

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value
      const isNegative = min < 0 && raw.trim().startsWith('-')
      if (decimals > 0) {
        // Fractional entry keeps the user's own string on screen until blur. Grouping
        // it per keystroke would re-insert separators around a caret the user is still
        // typing through, and formatting a trailing "." away would make the fraction
        // unreachable.
        const cleaned = cleanDecimalInput(raw, isNegative)
        setDisplayValue(cleaned)
        if (cleaned === '' || cleaned === '-' || cleaned.endsWith('.')) return
        const parsed = Number.parseFloat(cleaned)
        if (Number.isNaN(parsed) || parsed > max || parsed < min) return
        onChange(parsed)
        return
      }
      if (showThousandsSeparator) {
        const digits = raw.replace(/\D/g, '')
        if (digits === '') {
          // Allow a lone "-" while the user is still typing a negative value.
          if (isNegative) {
            setDisplayValue('-')
            return
          }
          onChange(emptyValue)
          setDisplayValue('')
          return
        }
        const magnitude = Number.parseInt(digits, 10)
        if (!Number.isNaN(magnitude)) {
          const parsed = isNegative ? -magnitude : magnitude
          if (parsed > max || parsed < min) return
          onChange(parsed)
          setDisplayValue(formatGroupedInteger(parsed))
        }
        return
      }
      if (raw === '' || raw === '-') {
        if (isNegative) return
        onChange(emptyValue)
        return
      }
      const parsed = Number.parseInt(raw, 10)
      if (!Number.isNaN(parsed)) {
        if (parsed > max || parsed < min) return
        onChange(parsed)
      }
    }

    const handleFocus = () => {
      if (showThousandsSeparator || decimals > 0) isFocusedRef.current = true
    }

    const handleBlur = () => {
      if (showThousandsSeparator || decimals > 0) {
        isFocusedRef.current = false
        // Settle to the canonical form so the field shows the value the form holds: a
        // money field pads "425.5" to "425.50"; a `trimZeros` quantity collapses a typed
        // "1.50000" to "1.5" and a dangling "1." to "1".
        setDisplayValue(format(value))
      }
    }

    const handleKeyDown = (
      e: React.KeyboardEvent,
      action: 'decrement' | 'increment'
    ) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        action === 'decrement' ? handleDecrement() : handleIncrement()
      }
    }

    const stepperProps = (action: 'decrement' | 'increment') => ({
      role: 'button' as const,
      tabIndex: -1,
      'aria-label': action === 'decrement' ? 'Decrease' : 'Increase',
      onClick: action === 'decrement' ? handleDecrement : handleIncrement,
      onKeyDown: (e: React.KeyboardEvent) => handleKeyDown(e, action),
    })

    return (
      <div
        role="group"
        aria-invalid={ariaInvalid}
        className={cn(
          'flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow]',
          'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
          'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
          disabled && 'pointer-events-none opacity-50',
          className
        )}
      >
        {hideSteppers ? null : (
          <span
            {...stepperProps('decrement')}
            aria-disabled={disabled || value <= min}
            className={cn(
              'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-l-md border-r border-input bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50',
              (disabled || value <= min) && 'pointer-events-none opacity-50'
            )}
          >
            <Minus className="size-4" />
          </span>
        )}
        <div className="flex min-w-0 flex-1 items-center">
          {prefix && (
            <span className="flex shrink-0 items-center pl-3 text-muted-foreground [&_svg]:size-4">
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            id={id}
            aria-label={ariaLabel}
            type="text"
            // `decimal` rather than `numeric` for fractional fields: on iOS the numeric
            // keypad has no decimal separator at all, so cents would be untypeable on
            // the device most of this app's users are holding.
            inputMode={decimals > 0 ? 'decimal' : 'numeric'}
            value={
              showThousandsSeparator || decimals > 0 ? displayValue : value
            }
            onChange={handleInputChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            disabled={disabled}
            min={min}
            max={max}
            step={step}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            className={cn(
              'w-full min-w-0 border-0 bg-transparent py-1 text-base outline-none selection:bg-primary selection:text-primary-foreground disabled:cursor-not-allowed md:text-sm [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
              prefix ? 'pl-2' : 'pl-3',
              suffix ? 'pr-2' : 'pr-3',
              prefix || suffix || hideSteppers ? 'text-left' : 'text-center'
            )}
          />
          {suffix && (
            <span className="flex shrink-0 items-center pr-3 text-muted-foreground [&_svg]:size-4">
              {suffix}
            </span>
          )}
        </div>
        {hideSteppers ? null : (
          <span
            {...stepperProps('increment')}
            aria-disabled={disabled || value >= max}
            className={cn(
              'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-r-md border-l border-input bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50',
              (disabled || value >= max) && 'pointer-events-none opacity-50'
            )}
          >
            <Plus className="size-4" />
          </span>
        )}
      </div>
    )
  }
)

NumberInput.displayName = 'NumberInput'
