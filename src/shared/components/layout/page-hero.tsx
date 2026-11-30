import { CameraIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/core/utils/cn'

interface PageHeroProps {
  /** The headline — the business name. Rendered as the biggest thing on the page. */
  title: ReactNode
  /** Small line ABOVE the title (greeting, section name). Never uppercased:
   *  Lao script has no case and letter-spacing hurts its stacked vowels. */
  subtitle?: ReactNode
  description?: ReactNode
  brandColor?: string | null
  logoUrl?: string | null
  fallbackInitial?: string
  actions?: ReactNode
  badges?: ReactNode
  className?: string
  /**
   * When set, the logo tile becomes a button that runs this — the caller owns the
   * actual change-image flow (and its permission gate); the hero only offers the
   * affordance. Leave undefined and the tile stays a plain, non-interactive image.
   */
  onEditLogo?: () => void
  /** Accessible name for the edit affordance. Required reading for screen readers,
   *  since the overlay itself is icon-only. */
  editLogoLabel?: string
}

function isHex(value: string | null | undefined): value is string {
  return !!value && /^#[0-9a-fA-F]{6}$/.test(value)
}

export function PageHero({
  title,
  subtitle,
  description,
  brandColor,
  logoUrl,
  fallbackInitial,
  actions,
  badges,
  className,
  onEditLogo,
  editLogoLabel,
}: PageHeroProps) {
  const tint = isHex(brandColor) ? brandColor : '#0b6e5f'
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[var(--e2)]',
        className
      )}
    >
      {/* Brand band. Three layers: the org's tint, a soft top-left highlight so
          it reads as light falling on a surface, and a fade into the card so the
          band has no hard edge to collide with the name below it. */}
      <div className="absolute inset-x-0 top-0 h-28 sm:h-32" aria-hidden>
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(115deg, ${tint} 0%, ${tint}d9 45%, ${tint}4d 100%)`,
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(130%_120%_at_12%_-25%,rgba(255,255,255,0.32),transparent_60%)]" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-card" />
      </div>

      <div className="relative px-5 pt-16 pb-6 sm:px-7 sm:pt-20">
        {/* Tile and actions share the top row so the NAME below them gets the
            full width of the card — Lao business names need every pixel. */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          {/* The tile straddles the band; `ring-card` cuts it out of the colour. */}
          <div
            className="group relative flex size-20 shrink-0 items-center justify-center rounded-2xl border border-border/70 bg-background shadow-[var(--e2)] ring-4 ring-card sm:size-24"
            style={
              isHex(brandColor) ? { borderColor: `${brandColor}33` } : undefined
            }
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt=""
                className="size-full rounded-[calc(1rem-2px)] object-cover p-1.5"
              />
            ) : (
              <span
                className="font-semibold text-3xl uppercase sm:text-4xl"
                style={{ color: tint }}
              >
                {(fallbackInitial ?? '?').slice(0, 1)}
              </span>
            )}
            {onEditLogo && (
              // Revealed on hover, but kept reachable by keyboard: focus-visible
              // shows it too, so this is not a mouse-only control.
              <button
                type="button"
                onClick={onEditLogo}
                aria-label={editLogoLabel}
                title={editLogoLabel}
                className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/55 text-white opacity-0 outline-none transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CameraIcon className="size-5" />
              </button>
            )}
          </div>

          {actions && (
            <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
          )}
        </div>

        <div className="mt-4 min-w-0">
          {subtitle && (
            <p className="font-medium text-muted-foreground text-sm">
              {subtitle}
            </p>
          )}
          {/* Wraps to at most two lines rather than truncating: Lao business
                names are long and a name cut mid-word is worse than a second
                line. `leading-snug` keeps room for stacked Lao vowels. */}
          <h1
            className="mt-0.5 text-balance break-words font-semibold text-2xl leading-snug tracking-tight sm:text-3xl lg:text-4xl"
            title={typeof title === 'string' ? title : undefined}
          >
            {/* Three lines on phones, two once there is room — a bilingual Lao
                name needs the extra line before an ellipsis is honest. */}
            <span className="line-clamp-3 sm:line-clamp-2">{title}</span>
          </h1>
          {description && (
            <p className="mt-2 text-muted-foreground text-sm">{description}</p>
          )}
          {badges && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {badges}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
