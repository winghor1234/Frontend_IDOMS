import i18next from 'i18next'
import { Minus, Plus } from 'lucide-react'
import * as React from 'react'
import { cn } from '@/core/utils/cn'

const LOCALE_MAP: Record<string, string> = {
  en: 'en-US',
  lo: 'lo-LA',
}

function resolveBcp47Locale(): string {
  const lang = i18next.resolvedLanguage ?? i18next.language ?? 'en'
  return LOCALE_MAP[lang] ?? lang
}

/**
 * Format an integer amount with the active locale's grouping separators.
 * Replaces the previous Indian-lakh formatter (`1,00,000`) which was wrong for
 * every locale we ship.
 */
export function formatCurrencyDigits(n: number, locale?: string): string {
  return new Intl.NumberFormat(locale ?? resolveBcp47Locale(), {
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.floor(n)))
}

/** Parse a locale-formatted integer string back to a number. */
export function parseCurrencyDigits(s: string): number {
  const cleaned = s.replace(/[^0-9-]/g, '')
  const num = Number.parseInt(cleaned, 10)
  return Number.isNaN(num) ? 0 : num
}

export type CurrencyInputProps = {
  /**
   * `null` renders the field EMPTY, showing `placeholder`. Only reachable when `onClear` is
   * given — without it the field has no way back to empty, so passing null would strand it.
   */
  value: number | null
  onChange: (value: number) => void
  /**
   * Opt in to an empty state: called instead of `onChange(min)` when the operator clears the
   * field. Provide it when blank carries its OWN meaning distinct from zero — "inherit the
   * default price" versus "costs nothing" — and leave it off everywhere else, where clearing
   * a price field should keep meaning `min`.
   */
  onClear?: () => void
  /**
   * Fires when the field loses focus, after the display value has settled back to `value`.
   * For a caller that commits on blur rather than on every keystroke (a cell that saves to
   * the network, say) — everywhere else this is simply left off.
   */
  onBlur?: () => void
  /** Passed straight to the digits input — for a caller that wants Enter to commit/blur. */
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  /** Shown when `value` is null. The inherited value, so blank is legible rather than bare. */
  placeholder?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  className?: string
  id?: string
  'aria-invalid'?: boolean
  /**
   * Accessible name for the digits field, for the dense grids that label it with an adjacent
   * span rather than a real `<label htmlFor>`.
   *
   * It was being accepted at the call site and then silently DROPPED — the props type never
   * declared it and the input never received it — so a comment claiming the field "takes its
   * accessible name from `aria-label`" described something that did not happen, and money
   * fields in dense grids reached a screen reader unnamed.
   */
  'aria-label'?: string
  /**
   * Drop the −/+ buttons. They step by `step` (1 by default), so on a price they
   * adjust by a single kip while consuming ~74px of a field that has to fit 1,500,000.
   * Set this in dense grids where the digits matter and a one-unit nudge does not.
   * Mirrors `NumberInput.hideSteppers`.
   */
  hideSteppers?: boolean
  /**
   * Currency symbol ("₭", "$", "฿") rendered inline, immediately left of the digits.
   *
   * It is glued to the number and the pair is centred as one unit, rather than pinned to
   * the field's left edge — a symbol parked 200px away from the amount reads as a separate
   * ornament instead of part of the value. Pass `useCurrencySymbol()`; never a hardcoded
   * glyph, since the org currency is LAK here and `$` would be a lie.
   */
  symbol?: string
  /**
   * `'center'` (default) glues the symbol to the digits and centers the pair — the
   * right call in dense grids and matrix cells where the column is barely wider than
   * the value itself.
   *
   * `'left'` instead renders the symbol as a left-pinned prefix, mirroring
   * {@link NumberInput}'s `prefix` icon slot (see `sortOrderLabel`'s `ListOrdered`
   * icon) so a price field sitting next to a `FormNumberInput` in the same form
   * reads as one visual family instead of two different input styles.
   */
  align?: 'center' | 'left'
}

export const CurrencyInput = React.forwardRef<
  HTMLInputElement,
  CurrencyInputProps
>(
  (
    {
      value,
      onChange,
      onClear,
      onBlur,
      onKeyDown,
      placeholder,
      min = 0,
      max = Number.MAX_SAFE_INTEGER,
      step = 1,
      disabled = false,
      className,
      id,
      'aria-invalid': ariaInvalid,
      'aria-label': ariaLabel,
      hideSteppers = false,
      symbol,
      align = 'center',
    },
    ref
  ) => {
    /**
     * An empty field is only meaningful when the caller can represent it.
     *
     * Module-scope-stable via `useCallback` so the sync effect below can depend on it honestly
     * rather than omitting it — a plain closure would be a new function every render and the
     * lint rule would be suppressed rather than satisfied.
     */
    const format = React.useCallback(
      (v: number | null) => (v == null ? '' : formatCurrencyDigits(v)),
      []
    )
    /** What the steppers and the disabled checks treat a blank field as standing at. */
    const current = value ?? min

    const [displayValue, setDisplayValue] = React.useState(() => format(value))
    const isFocusedRef = React.useRef(false)

    React.useEffect(() => {
      if (!isFocusedRef.current) {
        setDisplayValue(format(value))
      }
    }, [value, format])

    const handleDecrement = () => {
      const next = Math.max(min, current - step)
      if (next !== current) {
        onChange(next)
        setDisplayValue(formatCurrencyDigits(next))
      }
    }

    const handleIncrement = () => {
      const next = Math.min(max, current + step)
      if (next !== current) {
        onChange(next)
        setDisplayValue(formatCurrencyDigits(next))
      }
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/[^0-9]/g, '')
      if (raw === '') {
        // With `onClear`, an emptied field MEANS empty. Without it, keep the long-standing
        // behaviour of settling on `min`.
        if (onClear) onClear()
        else onChange(min)
        setDisplayValue('')
        return
      }
      const parsed = Number.parseInt(raw, 10)
      if (!Number.isNaN(parsed)) {
        const clamped = Math.min(max, Math.max(min, parsed))
        onChange(clamped)
        setDisplayValue(formatCurrencyDigits(clamped))
      }
    }

    const handleFocus = () => {
      isFocusedRef.current = true
    }

    const handleBlur = () => {
      isFocusedRef.current = false
      setDisplayValue(format(value))
      onBlur?.()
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

    const withSymbol = Boolean(symbol)
    const centered = withSymbol && align === 'center'

    const inputEl = (
      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleInputChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={onKeyDown}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value ?? undefined}
        placeholder={placeholder}
        // With a centred symbol the digits box is sized to its own content, so the
        // "₭ 25,000" pair centres as one unit. A full-width input would instead centre
        // the number in the space left over, pushing the pair off-centre by half the
        // symbol. The left-aligned variant fills the row instead, matching a plain
        // NumberInput's prefix layout.
        style={
          centered
            ? {
                // Sized to whichever text is actually on screen. Without the placeholder in
                // this max, an empty field collapses to 2ch and clips the hint it exists to
                // show.
                width: `${Math.max((displayValue || placeholder || '').length + 0.5, 2)}ch`,
              }
            : undefined
        }
        className={cn(
          'min-w-0 border-0 bg-transparent py-1 text-base outline-none',
          centered && 'max-w-full text-center tabular-nums',
          withSymbol && !centered && 'w-full pl-2 text-left tabular-nums',
          !withSymbol && 'w-full px-3',
          !withSymbol &&
            (hideSteppers ? 'text-right tabular-nums' : 'text-center'),
          'selection:bg-primary selection:text-primary-foreground disabled:cursor-not-allowed md:text-sm [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
        )}
      />
    )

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
            aria-disabled={disabled || current <= min}
            className={cn(
              'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-l-md border-r border-input bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50',
              (disabled || current <= min) && 'pointer-events-none opacity-50'
            )}
          >
            <Minus className="size-4" />
          </span>
        )}
        {withSymbol ? (
          // A label, not a div, so the slack around the digits focuses the field the way
          // the old full-width input did — without hanging a click handler off a static
          // element. The symbol is aria-hidden: the field's own label names the control.
          <label
            htmlFor={id}
            className={cn(
              'flex min-w-0 flex-1 cursor-text items-center gap-1',
              centered ? 'justify-center px-3' : 'justify-start pl-3 pr-2'
            )}
          >
            <span
              aria-hidden
              className="shrink-0 select-none text-sm text-muted-foreground"
            >
              {symbol}
            </span>
            {inputEl}
          </label>
        ) : (
          inputEl
        )}
        {hideSteppers ? null : (
          <span
            {...stepperProps('increment')}
            aria-disabled={disabled || current >= max}
            className={cn(
              'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-r-md border-l border-input bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50',
              (disabled || current >= max) && 'pointer-events-none opacity-50'
            )}
          >
            <Plus className="size-4" />
          </span>
        )}
      </div>
    )
  }
)

CurrencyInput.displayName = 'CurrencyInput'
