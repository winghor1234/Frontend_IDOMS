import { cn } from '@/core/utils/cn'

/**
 * ລະບົບຕິດຕາມພັນທະ — the prototype's `.logo`: a teal rounded tile with a white ₭.
 * Size it via `className` (defaults to `size-6`); the glyph scales with the tile.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={cn('size-6 shrink-0', className)}
      role="img"
      aria-label="ຕິດຕາມພັນທະ"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="28" height="28" rx="8" fill="#0B6E5F" />
      <text
        x="14"
        y="19.5"
        textAnchor="middle"
        fontFamily="'Noto Sans', 'Noto Sans Lao', sans-serif"
        fontSize="15"
        fontWeight="700"
        fill="#fff"
      >
        ₭
      </text>
    </svg>
  )
}
