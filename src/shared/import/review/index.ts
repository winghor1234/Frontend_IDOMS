/**
 * The review-grid kernel: the pieces every "upload → check → review & fix → result" importer needs,
 * factored out of the menus and products grids before a third, fourth and fifth copy existed.
 *
 * Deliberately NOT re-exported from `@/shared/import`. That barrel is imported by menus and
 * products, and widening it would pull this code into their type resolution and their chunks for no
 * benefit — they each still use their own copies. Import from `@/shared/import/review` instead.
 *
 * What is here is what was genuinely identical. What is not here — the allow-list of a module's
 * inline fields, its `snapshotOf`, its `buildVerdicts`, its row card — is per-module by definition:
 * the allow-list in particular is a CONTRACT with the row card's JSX, and sharing it would let
 * placement drift from what is on screen.
 */

export {
  ImportResultStep,
  type ImportResultStepProps,
} from './ImportResultStep'
export {
  ImportReviewFooter,
  type ImportReviewFooterProps,
} from './ImportReviewFooter'
export {
  ImportReviewToolbar,
  type ImportReviewToolbarProps,
  type ReviewCounts,
  type ReviewFilter,
} from './ImportReviewToolbar'
export { ImportRowIssues, type ImportRowIssuesProps } from './ImportRowIssues'
export {
  ImportRowSummary,
  type ImportRowSummaryProps,
  type RowBadge,
  type RowBadgeKind,
} from './ImportRowSummary'
export {
  ImportUploadStep,
  type ImportUploadStepProps,
} from './ImportUploadStep'
export {
  moduleIssue,
  type ReviewIssue,
  resolveFieldIssues,
  resolveReviewIssue,
  sharedIssue,
} from './issues'
export {
  type KnownOption,
  type LabelledOption,
  labelledUnion,
  unionNames,
} from './lookup-options'
export {
  type InlineFieldSet,
  inlineFields,
  partitionRowIssues,
  patternOf,
  type RowIssuePartition,
  type RowVisibility,
} from './partition'
export {
  SkippedRowsAlert,
  type SkippedRowsAlertProps,
} from './SkippedRowsAlert'
export {
  resolveServerMessage,
  type ServerRejection,
} from './server-message'
export {
  CLIENT_OWNED_SERVER_CODES,
  cell,
  type GradableServerRow,
  gradeServer,
  isClientOwnedRejection,
  type RowSnapshot,
  type ServerGrade,
  snapshot,
} from './staleness'
export { useImportLeaveGuard } from './useImportLeaveGuard'
export { type RowIssuePlacement, useIssueLookup } from './useIssueLookup'
export { useNextIssue } from './useNextIssue'
export {
  type RelationListPair,
  useRelationListPair,
} from './useRelationListPair'
export { type RelationPair, useRelationPair } from './useRelationPair'
export { type RowExpansion, useRowExpansion } from './useRowExpansion'
export {
  type FilterableVerdict,
  type RowFilterState,
  useRowFilter,
} from './useRowFilter'
export { type RowMeta, type RowMetaState, useRowMeta } from './useRowMeta'
