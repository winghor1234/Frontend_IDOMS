export { trashApi } from './client'
export { TrashLinkButton } from './TrashLinkButton'
export { TrashPage } from './TrashPage'
export { TrashPurgeDialog } from './TrashPurgeDialog'
export { TrashResourceTable } from './TrashResourceTable'
export { daysUntilPurge, trashColumns } from './trash-columns'
export {
  getTrashResource,
  listTrashResources,
  registerTrashResource,
  type TrashResourceConfig,
} from './trash-registry'
export {
  TRASH_RESOURCES,
  type TrashConflict,
  type TrashListParams,
  type TrashPurgeResult,
  type TrashResource,
  type TrashRestoreResult,
  type TrashRow,
  type TrashSummary,
  type TrashSummaryItem,
} from './types'
export { useResourceName } from './use-resource-name'
export {
  useBulkSoftDelete,
  useSoftDeleteWithUndo,
} from './use-soft-delete-with-undo'
export {
  trashKeys,
  useTrashCount,
  useTrashListQuery,
  useTrashPurge,
  useTrashRestore,
  useTrashSummaryQuery,
} from './use-trash-queries'
