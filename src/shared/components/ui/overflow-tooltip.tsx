'use client'

import * as React from 'react'

import { cn } from '@/core/utils/cn'

import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'

type OverflowTooltipProps = {
  /** Text rendered (truncated) in the box. */
  children: React.ReactNode
  /**
   * Tooltip content shown when the text is clipped. Defaults to `children`,
   * which is correct whenever `children` is plain text.
   */
  label?: React.ReactNode
  /** Classes for the truncating element. */
  className?: string
  /** Which side the tooltip pops to. */
  side?: React.ComponentProps<typeof TooltipContent>['side']
  /** Tag of the truncating element. Defaults to `span`. */
  as?: 'span' | 'p' | 'div'
  /**
   * Clamp to this many lines instead of a single-line ellipsis. Overflow is
   * then measured by height (`-webkit-line-clamp`) rather than width.
   */
  clamp?: number
  /**
   * Whether the trigger may take keyboard focus once it's actually clipped
   * (so Radix's focus-triggered open has something to attach to). Defaults to
   * `true`. Pass `false` when the trigger already wraps a focusable
   * descendant (a `<Link>`) — a double tab-stop — or sits inside another
   * interactive element such as a `<button>`, where an extra focusable
   * descendant is invalid.
   */
  focusable?: boolean
}

// Tailwind's scanner only picks up class names that appear as literal text in
// source, so the clamp count must be looked up rather than interpolated.
const LINE_CLAMP_CLASS: Record<number, string> = {
  1: 'line-clamp-1',
  2: 'line-clamp-2',
  3: 'line-clamp-3',
  4: 'line-clamp-4',
}

/**
 * Renders truncated (or line-clamped) text and, only when it actually
 * overflows its box, reveals a tooltip with the full content on hover/focus.
 * Measures with a ResizeObserver so it re-checks on layout changes (container
 * resize, i18n, in-place edits).
 */
export function OverflowTooltip({
  children,
  label,
  className,
  side = 'top',
  as: Tag = 'span',
  clamp,
  focusable = true,
}: OverflowTooltipProps) {
  const ref = React.useRef<HTMLElement>(null)
  const [overflowing, setOverflowing] = React.useState(false)

  const measure = React.useCallback(() => {
    const el = ref.current
    if (!el) return
    setOverflowing(
      clamp
        ? el.scrollHeight > el.clientHeight + 1
        : el.scrollWidth > el.clientWidth
    )
  }, [clamp])

  // biome-ignore lint/correctness/useExhaustiveDependencies: unread in the body, but a content change (an in-place edit while the row stays mounted) must retrigger measurement rather than wait for an unrelated resize
  React.useLayoutEffect(() => {
    measure()
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [measure, children])

  const content = (
    <Tag
      ref={ref as React.Ref<never>}
      className={cn(
        'block',
        clamp ? (LINE_CLAMP_CLASS[clamp] ?? 'line-clamp-2') : 'truncate',
        className
      )}
      tabIndex={overflowing && focusable ? 0 : undefined}
    >
      {children}
    </Tag>
  )

  if (!overflowing) return content

  return (
    <Tooltip>
      <TooltipTrigger asChild>{content}</TooltipTrigger>
      <TooltipContent side={side}>{label ?? children}</TooltipContent>
    </Tooltip>
  )
}
