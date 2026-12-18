import type { SegmentTone } from '../model/report.rules'

/** Bar segment colours (the design's c-brand / c-violet / c-amber / c-red / c-grey). */
export const SEGMENT_BG: Record<SegmentTone, string> = {
  brand: 'bg-primary',
  violet: 'bg-(--tone-violet)',
  amber: 'bg-(--tone-warn)',
  red: 'bg-(--tone-bad)',
  grey: 'bg-muted-foreground/40',
}
