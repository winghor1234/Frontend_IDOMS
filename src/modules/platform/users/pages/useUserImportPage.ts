import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import { usePlatformRolesQuery } from '@/modules/platform/roles/api/queries'
import {
  type ImportResult,
  resolveThrown,
  useChunkedCommit,
} from '@/shared/import'

import {
  type UserImportPreviewRow,
  useInvalidateUsersAfterImport,
  useUserImportCommitChunk,
  useUserImportPreview,
} from '../api/use-import-users'
import { downloadFailedUserRows, selectFailedRows } from '../import/failed-rows'
import { parseUsersWorkbook } from '../import/parseWorkbook'
import {
  type ImportRowValues,
  type ImportUserPayloadRow,
  toPayloadRow,
} from '../import/rows'
import { downloadUserTemplate } from '../import/template'

export type UserImportStep =
  | 'upload'
  | 'summary'
  | 'review'
  | 'committing'
  | 'result'

/**
 * State machine for the user import page.
 *
 * ```
 * upload    --file-->   (parse in browser) + (POST /import/preview) --> summary
 * summary   --confirm-> review
 * summary   --back-->   upload
 * review    --import--> committing --> result
 * result    --again-->  upload   |   --fix--> review, seeded with only the failed rows
 * ```
 *
 * Three choices carried over from the categories importer:
 *
 * **A failed preview never blocks the import.** The preview is an accuracy aid, not a gate — if it
 * errors we go to review anyway with a banner saying the labels may be incomplete. An operator who
 * has already filled in a 300-row spreadsheet must not be stopped by a read-only call.
 *
 * **The edited rows live here, not just in the form.** The review grid holds them in React Hook
 * Form while editing and hands them back on submit, so the result step can map failures back to the
 * rows the operator actually edited — which is what makes "download the failed rows" honest.
 *
 * **Invalidation runs once, after the last chunk**, not per chunk.
 */
export function useUserImportPage() {
  const { t } = useTranslation()
  const org = authStore((s) => s.organization)
  const [step, setStep] = React.useState<UserImportStep>('upload')
  const [file, setFile] = React.useState<File | null>(null)
  const [rows, setRows] = React.useState<ImportRowValues[]>([])
  const [preview, setPreview] = React.useState<
    Map<number, UserImportPreviewRow>
  >(new Map())
  const [previewFailed, setPreviewFailed] = React.useState(false)
  const [isParsing, setIsParsing] = React.useState(false)
  const [isDownloading, setIsDownloading] = React.useState(false)
  const [result, setResult] = React.useState<ImportResult | null>(null)
  const [reviewDirty, setReviewDirty] = React.useState(false)
  /**
   * Bumped whenever a genuinely new set of rows is loaded, and used as the grid's `key`.
   *
   * The grid seeds its per-row server metadata once, from props. Remounting is how a new file (or
   * "fix the failed rows") replaces that cleanly — re-seeding through an effect instead would also
   * fire on incidental re-renders and wipe the operator's edits.
   */
  const [gridGeneration, setGridGeneration] = React.useState(0)
  /** The rows as they were at submit time — what the failed-rows export re-emits. */
  const submittedValid = React.useRef<ImportRowValues[]>([])
  /** Chosen in the review footer, read by every chunk of the commit that follows. */
  const sendInvitesRef = React.useRef(false)

  const previewMutation = useUserImportPreview()
  const commitChunk = useUserImportCommitChunk()
  const invalidate = useInvalidateUsersAfterImport(org?.id)

  // Swallows its own errors into `[]`, so the grid still works when the lookup fails — the
  // operator just sees a list holding only their own sheet's names, marked "from file".
  const { data: roles = [] } = usePlatformRolesQuery()
  const roleNames = React.useMemo(() => roles.map((role) => role.name), [roles])

  const {
    state: commitState,
    start,
    cancel,
    reset: resetCommit,
  } = useChunkedCommit<ImportUserPayloadRow>({
    commit: (chunk, rowOffset) =>
      commitChunk.mutateAsync({
        rows: chunk,
        rowOffset,
        sendInvites: sendInvitesRef.current,
      }),
  })

  const downloadTemplate = React.useCallback(async () => {
    setIsDownloading(true)
    try {
      await downloadUserTemplate()
    } catch {
      toast.error(t('import.toast.templateFailed'))
    } finally {
      setIsDownloading(false)
    }
  }, [t])

  /** Re-key the server's verdicts by ROW POSITION, which is how the grid seeds them. */
  const indexPreview = React.useCallback(
    (
      response: { rows: UserImportPreviewRow[] },
      forRows: ImportRowValues[]
    ) => {
      const byRowNumber = new Map<number, UserImportPreviewRow>()
      for (const row of response.rows) byRowNumber.set(row.row_number, row)
      // The server numbers rows by their POSITION in the payload (index + 2) — deliberately not the
      // operator's sheet line, which can have gaps.
      const byIndex = new Map<number, UserImportPreviewRow>()
      forRows.forEach((_row, index) => {
        const found = byRowNumber.get(index + 2)
        if (found) byIndex.set(index, found)
      })
      return byIndex
    },
    []
  )

  /**
   * Parse the file, then immediately ask the server what it WOULD do — before showing the summary.
   *
   * The preview runs here rather than on "Continue" so the summary's counts are true the first time
   * the operator reads them, and so a role that does not resolve — or a file that needs more
   * seats than the org has left — is caught before anything is written rather than after.
   */
  const selectFile = React.useCallback(
    async (picked: File) => {
      setIsParsing(true)
      try {
        const parsed = await parseUsersWorkbook(picked)
        if (parsed.length === 0) {
          toast.error(t('users.import.noRows'))
          return
        }
        setFile(picked)
        setRows(parsed)
        setResult(null)
        try {
          const response = await previewMutation.mutateAsync(
            parsed.map(toPayloadRow)
          )
          setPreview(indexPreview(response, parsed))
          setPreviewFailed(false)
        } catch {
          setPreview(new Map())
          setPreviewFailed(true)
        }
        setGridGeneration((n) => n + 1)
        setStep('summary')
      } catch (err) {
        // Translated — the operators who most need bulk import read the least English.
        toast.error(resolveThrown(t, err))
      } finally {
        setIsParsing(false)
      }
    },
    [t, previewMutation, indexPreview]
  )

  const confirmSummary = React.useCallback(() => setStep('review'), [])

  const submit = React.useCallback(
    async (
      edited: ImportRowValues[],
      valid: ImportRowValues[],
      sendInvites: boolean
    ) => {
      submittedValid.current = valid
      sendInvitesRef.current = sendInvites
      setRows(edited)
      setReviewDirty(false)
      setStep('committing')
      const finalResult = await start(valid.map(toPayloadRow))
      setResult(finalResult)
      // ONCE, after the last chunk — invalidating per chunk would refetch the users list sitting
      // behind this page a dozen times. Entitlements go with it: every created member spent a seat.
      invalidate()
      setStep('result')
    },
    [start, invalidate]
  )

  const reset = React.useCallback(() => {
    setFile(null)
    setRows([])
    setPreview(new Map())
    setPreviewFailed(false)
    setResult(null)
    setReviewDirty(false)
    submittedValid.current = []
    sendInvitesRef.current = false
    resetCommit()
    setStep('upload')
  }, [resetCommit])

  const failedRows = React.useMemo(
    () =>
      result ? selectFailedRows(submittedValid.current, result.items) : [],
    [result]
  )

  /** Re-enter review seeded with ONLY the failures — the fix-and-retry loop, without a re-upload. */
  const fixRemaining = React.useCallback(() => {
    if (failedRows.length === 0) return
    setRows(failedRows)
    setPreview(new Map())
    setPreviewFailed(true)
    setResult(null)
    resetCommit()
    setGridGeneration((n) => n + 1)
    setStep('review')
  }, [failedRows, resetCommit])

  const downloadFailed = React.useCallback(async () => {
    try {
      await downloadFailedUserRows(failedRows)
    } catch {
      toast.error(t('import.toast.templateFailed'))
    }
  }, [failedRows, t])

  return {
    step,
    file,
    rows,
    preview,
    previewFailed,
    roleNames,
    isParsing,
    isDownloading,
    isPreviewing: previewMutation.isPending,
    commitState,
    result,
    failedRows,
    reviewDirty,
    gridGeneration,
    sentInvites: sendInvitesRef.current,
    setReviewDirty,
    downloadTemplate,
    selectFile,
    confirmSummary,
    submit,
    cancel,
    reset,
    fixRemaining,
    downloadFailed,
  }
}
