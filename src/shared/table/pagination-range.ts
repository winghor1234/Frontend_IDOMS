export const ELLIPSIS = 'ellipsis' as const

/**
 * Numbered page buttons for a pager: always pins page 1 and `pageCount`, keeps
 * `siblingCount` pages either side of `currentPage`, and collapses any gap wider
 * than one page into a single ellipsis marker (never two adjacent ellipses).
 */
export function getPaginationRange(
  currentPage: number,
  pageCount: number,
  siblingCount = 1
): (number | typeof ELLIPSIS)[] {
  if (pageCount <= 1) return pageCount === 1 ? [1] : []

  const totalSlots = siblingCount * 2 + 5 // first + last + current + 2 ellipses + siblings
  if (pageCount <= totalSlots) {
    return Array.from({ length: pageCount }, (_, i) => i + 1)
  }

  const leftSibling = Math.max(currentPage - siblingCount, 1)
  const rightSibling = Math.min(currentPage + siblingCount, pageCount)

  const showLeftEllipsis = leftSibling > 2
  const showRightEllipsis = rightSibling < pageCount - 1

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftCount = siblingCount * 2 + 3
    const leftRange = Array.from({ length: leftCount }, (_, i) => i + 1)
    return [...leftRange, ELLIPSIS, pageCount]
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightCount = siblingCount * 2 + 3
    const rightRange = Array.from(
      { length: rightCount },
      (_, i) => pageCount - rightCount + 1 + i
    )
    return [1, ELLIPSIS, ...rightRange]
  }

  const middleRange = Array.from(
    { length: rightSibling - leftSibling + 1 },
    (_, i) => leftSibling + i
  )
  return [1, ELLIPSIS, ...middleRange, ELLIPSIS, pageCount]
}
