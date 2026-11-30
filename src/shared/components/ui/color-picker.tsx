import * as SliderPrimitive from '@radix-ui/react-slider'
import { CheckIcon, PipetteIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import {
  DEFAULT_HSV,
  type Hsv,
  hexToHsv,
  hsvToHex,
  normalizeHex,
  parseHexStrict,
  positionToSv,
  prefersDarkForeground,
  svToPosition,
} from '@/shared/components/ui/color-picker-utils'
import { Input } from '@/shared/components/ui/input'

/**
 * Preset swatches, ordered light → dark so the tint-friendly fills come first: the Light row is
 * what a category background should normally use, since those stay readable behind
 * `text-foreground`, while the Strong and Dark rows are for borders and chips that carry their
 * own light text. The Neutral row closes it out for "no hue, just a shade".
 *
 * Deduplicated at the point of use — see the `presets` render below — because a colour that
 * reads as both "strong" and "dark" is easy to list twice by hand, and a repeat is a React key
 * collision, not just a cosmetic double swatch.
 */
const COLOR_PICKER_PRESETS = [
  // Light
  '#fee2e2',
  '#fecaca',
  '#fed7aa',
  '#fef3c7',
  '#fef08a',
  '#ecfccb',
  '#d9f99d',
  '#dcfce7',
  '#bbf7d0',
  '#ccfbf1',
  '#99f6e4',
  '#cffafe',
  '#bae6fd',
  '#dbeafe',
  '#c7d2fe',
  '#e0e7ff',
  '#e9d5ff',
  '#f3e8ff',
  '#fbcfe8',
  '#fce7f3',
  '#f3e0c2',

  // Medium
  '#f87171',
  '#fb923c',
  '#facc15',
  '#a3e635',
  '#4ade80',
  '#2dd4bf',
  '#22d3ee',
  '#38bdf8',
  '#60a5fa',
  '#818cf8',
  '#a78bfa',
  '#c084fc',
  '#f472b6',
  '#fb7185',
  '#d6a77a',

  // Strong
  '#ef4444',
  '#f97316',
  '#eab308',
  '#84cc16',
  '#22c55e',
  '#14b8a6',
  '#06b6d4',
  '#0ea5e9',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#a855f7',
  '#ec4899',
  '#e11d48',

  // Dark
  '#b91c1c',
  '#c2410c',
  '#a16207',
  '#4d7c0f',
  '#15803d',
  '#0f766e',
  '#0e7490',
  '#0369a1',
  '#1d4ed8',
  '#4338ca',
  '#6d28d9',
  '#7e22ce',
  '#be185d',
  '#be123c',
  '#78350f',

  // Neutral
  '#000000',
  '#1f2937',
  '#374151',
  '#4b5563',
  '#6b7280',
  '#9ca3af',
  '#d1d5db',
  '#e5e7eb',
  '#f3f4f6',
  '#ffffff',
] as const
type ColorPickerProps = {
  /** `#rrggbb`, or `''` when unset. */
  value?: string
  /** Emits `#rrggbb`, or `''` when cleared. */
  onChange?: (value: string) => void
  presets?: readonly string[]
  allowClear?: boolean
  disabled?: boolean
  className?: string
  /** Wired to the trigger by `FormColorPicker` so `<Label htmlFor>` reaches this control. */
  id?: string
}

function ColorPicker({
  value,
  onChange,
  presets = COLOR_PICKER_PRESETS,
  allowClear = true,
  disabled,
  className,
}: ColorPickerProps) {
  const { t } = useTranslation()
  const squareRef = React.useRef<HTMLDivElement>(null)

  /**
   * The working colour. Always concrete — "no colour" lives in `value`, never here, so the
   * square and rail stay operable after a clear and remember the hue they were last on.
   */
  const [hsv, setHsv] = React.useState<Hsv>(
    () => hexToHsv(value) ?? DEFAULT_HSV
  )

  /** Free text while the user is mid-type; `null` means "show the committed colour". */
  const [draftHex, setDraftHex] = React.useState<string | null>(null)

  /**
   * Inbound sync, at render time rather than in an effect.
   *
   * The comparison is in hex space — "does my richer HSV still represent what the parent
   * holds?" — which is self-sufficient for all three hazards: a value we just emitted compares
   * equal, so it cannot clobber an in-flight drag; there is no dependency array and no
   * `onChange` reference, so an inline arrow from the parent cannot loop; and because
   * `hsvToHex(hexToHsv(x)) === x` for every 6-digit hex, this converges in exactly one extra
   * pass. The `!== null` guard is load-bearing: `value === ''` normalizes to null, and without
   * it the condition would be true on every render.
   *
   * Only this component's own state is set here, never the parent's — calling `onChange` during
   * render would update a different component mid-render.
   */
  const target = normalizeHex(value)
  if (target !== null && target !== hsvToHex(hsv)) {
    const parsed = hexToHsv(target) as Hsv
    // Hue is a free variable when saturation or value is zero: every hue produces the same
    // bytes there, so carrying the old one forward cannot change the emitted hex. Snapping to
    // the computed 0 instead is the classic bug — drag to black, drag back, your blue is red.
    setHsv((prev) =>
      parsed.s === 0 || parsed.v === 0 ? { ...parsed, h: prev.h } : parsed
    )
  }

  const commit = React.useCallback(
    (next: Hsv) => {
      setHsv(next)
      setDraftHex(null)
      onChange?.(hsvToHex(next))
    },
    [onChange]
  )

  const commitHex = React.useCallback(
    (hex: string) => {
      const parsed = hexToHsv(hex)
      if (!parsed) return
      commit({
        ...parsed,
        h: parsed.s === 0 || parsed.v === 0 ? hsv.h : parsed.h,
      })
    },
    [commit, hsv.h]
  )

  const pointToColor = React.useCallback(
    (clientX: number, clientY: number) => {
      const el = squareRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const sv = positionToSv(
        (clientX - rect.left) / rect.width,
        (clientY - rect.top) / rect.height
      )
      commit({ h: hsv.h, ...sv })
    },
    [commit, hsv.h]
  )

  const handleSquareKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.1 : 0.01
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
      PageUp: [0, 0.1],
      PageDown: [0, -0.1],
    }
    const move = delta[e.key]
    if (move) {
      // Without preventDefault the arrows scroll the popover and PageUp/Down jump the page.
      e.preventDefault()
      commit({ h: hsv.h, s: hsv.s + move[0], v: hsv.v + move[1] })
      return
    }
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      commit({ h: hsv.h, s: e.key === 'Home' ? 0 : 1, v: hsv.v })
    }
  }

  const hex = hsvToHex(hsv)
  const committed = normalizeHex(value)
  /**
   * Canonicalised and deduplicated: the swatch `key` is the colour itself, so a palette that
   * lists one twice — easy to do by hand across the light/strong/dark rows, and possible for
   * any caller passing `presets` — is a React key collision rather than a harmless repeat.
   * Normalising first means `#ABC` and `#aabbcc` also collapse to one swatch.
   */
  const uniquePresets = React.useMemo(
    () => [...new Set(presets.map((p) => normalizeHex(p) ?? p))],
    [presets]
  )
  const position = svToPosition(hsv)
  // The eyedropper is Chromium-only. Resolved once on mount so the button is simply absent
  // elsewhere rather than rendering and failing on click.
  const [hasEyeDropper] = React.useState(
    () => typeof window !== 'undefined' && 'EyeDropper' in window
  )

  const pickWithEyeDropper = async () => {
    try {
      const EyeDropperCtor = (
        window as unknown as {
          EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> }
        }
      ).EyeDropper
      const { sRGBHex } = await new EyeDropperCtor().open()
      commitHex(sRGBHex)
    } catch {
      // The user dismissed the picker with Escape. Nothing to report.
    }
  }

  return (
    <div
      data-slot="color-picker"
      className={cn(
        'flex w-full flex-col gap-3',
        disabled && 'pointer-events-none opacity-50',
        className
      )}
    >
      {/* A 2-D control has no native element and no ARIA APG pattern. `role="slider"` with a
          composite `aria-valuetext` is what production pickers converge on; the hex input below
          is a fully labelled alternative path so nobody depends on this square. */}
      <div
        data-slot="color-picker-area"
        ref={squareRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={t('colorPicker.area')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={t('colorPicker.areaValue', {
          saturation: Math.round(hsv.s * 100),
          brightness: Math.round(hsv.v * 100),
        })}
        aria-disabled={disabled}
        className="relative h-36 w-full touch-none select-none cursor-crosshair rounded-md border border-border outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${hsv.h} 100% 50%)`,
        }}
        onKeyDown={handleSquareKeyDown}
        onPointerDown={(e) => {
          if (disabled || e.button !== 0) return
          e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId)
          pointToColor(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          // `hasPointerCapture` is what distinguishes a drag from a plain hover, without
          // needing an isDragging flag or window-level listeners.
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          pointToColor(e.clientX, e.clientY)
        }}
        onPointerUp={(e) => e.currentTarget.releasePointerCapture(e.pointerId)}
      >
        <div
          data-slot="color-picker-thumb"
          aria-hidden
          className="-translate-x-1/2 -translate-y-1/2 pointer-events-none absolute size-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
          style={{
            left: `${position.x * 100}%`,
            top: `${position.y * 100}%`,
            background: hex,
          }}
        />
      </div>

      <div className="flex items-center gap-2">
        <SliderPrimitive.Root
          data-slot="color-picker-hue"
          className="relative flex h-4 flex-1 touch-none select-none items-center"
          min={0}
          max={360}
          step={1}
          value={[hsv.h]}
          disabled={disabled}
          onValueChange={([h]) => commit({ ...hsv, h })}
        >
          <SliderPrimitive.Track className="relative h-3 w-full grow rounded-full bg-[linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]">
            <SliderPrimitive.Range className="absolute h-full" />
          </SliderPrimitive.Track>
          {/* Radix puts `role="slider"` on the Thumb, not the Root, so the label belongs here —
              on the Root it never reaches the focusable element and the rail is announced
              as an unnamed slider. */}
          <SliderPrimitive.Thumb
            aria-label={t('colorPicker.hue')}
            className="block size-4 rounded-full border border-primary bg-background shadow-sm ring-ring/50 focus-visible:outline-hidden focus-visible:ring-4"
          />
        </SliderPrimitive.Root>

        {hasEyeDropper ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8 shrink-0 text-muted-foreground"
            disabled={disabled}
            aria-label={t('colorPicker.eyeDropper')}
            onClick={pickWithEyeDropper}
          >
            <PipetteIcon className="size-4" aria-hidden />
          </Button>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <span
          data-slot="color-picker-preview"
          aria-hidden
          className="size-8 shrink-0 rounded-md border border-border"
          style={{ background: hex }}
        />
        <Input
          value={draftHex ?? committed ?? hex}
          disabled={disabled}
          spellCheck={false}
          aria-label={t('colorPicker.hex')}
          className="h-8 font-mono text-xs uppercase"
          onChange={(e) => {
            const raw = e.target.value
            setDraftHex(raw)
            if (raw.trim() === '') {
              onChange?.('')
              return
            }
            // STRICT while typing: `normalizeHex` would accept the `ffa` in a half-typed
            // `ffa500` as shorthand and jump the crosshair to #ffaaaa mid-word.
            const strict = parseHexStrict(raw)
            if (strict) commitHex(strict)
          }}
          onBlur={() => {
            // Lenient on the way out, so `fff` and a pasted `#ABC` still resolve. Anything
            // still unparseable simply snaps back to the committed colour.
            const lenient = normalizeHex(draftHex)
            if (lenient) commitHex(lenient)
            setDraftHex(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
        {allowClear ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-muted-foreground"
            disabled={disabled || !committed}
            aria-label={t('colorPicker.clear')}
            onClick={() => {
              setDraftHex(null)
              onChange?.('')
            }}
          >
            <XIcon className="size-4" aria-hidden />
          </Button>
        ) : null}
      </div>

      {uniquePresets.length > 0 ? (
        <div
          data-slot="color-picker-presets"
          className="flex flex-wrap gap-1.5"
        >
          {uniquePresets.map((preset) => {
            const isSelected = committed === normalizeHex(preset)
            return (
              <button
                key={preset}
                type="button"
                title={preset}
                aria-label={preset}
                aria-pressed={isSelected}
                disabled={disabled}
                className="flex size-6 items-center justify-center rounded-full border border-border/60 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                style={{ background: preset }}
                onClick={() => commitHex(preset)}
              >
                {isSelected ? (
                  <CheckIcon
                    className={cn(
                      'size-3.5',
                      prefersDarkForeground(preset)
                        ? 'text-black/70'
                        : 'text-white'
                    )}
                    aria-hidden
                  />
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

export { COLOR_PICKER_PRESETS, ColorPicker, type ColorPickerProps }
