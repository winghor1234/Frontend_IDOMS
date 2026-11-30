import { validateBarcode } from '@/shared/components/form/fields/FormBarcodeInput'
import { resolveFilenamePattern, uniqueFilename } from '../label-filename'
import { prepareLabelFonts } from '../label-fonts'
import { renderBarcodeLabelBlob } from '../render-label'
import {
  type BarcodeLabelConfig,
  type BarcodeLabelData,
  type BarcodeLabelSkip,
  BarcodeTooSmallError,
  type RenderedBarcodeLabel,
} from '../types'

export interface BuildLabelsResult {
  ready: RenderedBarcodeLabel[]
  skipped: BarcodeLabelSkip[]
}

export interface BuildLabelsOptions {
  /**
   * Already adapted by the caller's own module adapter. Every currency decision has happened
   * before this point — `price` is a pre-formatted string, which is why no formatter is passed
   * in. See `BarcodeLabelData`'s doc comment.
   */
  labels: BarcodeLabelData[]
  config: BarcodeLabelConfig
  onProgress?: (done: number, total: number) => void
  signal?: AbortSignal
}

type ItemOutcome =
  | { kind: 'ready'; label: RenderedBarcodeLabel }
  | { kind: 'skip'; skip: BarcodeLabelSkip }

/** One item's worth of the loop body in `buildBarcodeLabels`, pulled out so the loop itself
 * stays under the cognitive-complexity gate — the branching (no barcode / invalid / too-small /
 * encode-failed / ready) belongs to a single item's outcome, not to the batch orchestration. */
async function renderOneLabel(
  data: BarcodeLabelData,
  config: BarcodeLabelConfig,
  today: string,
  index: number,
  usedNames: Map<string, number>
): Promise<ItemOutcome> {
  if (!data.barcode || data.barcode.trim() === '') {
    return { kind: 'skip', skip: { id: data.id, reason: 'no-barcode' } }
  }

  if (config.symbology !== 'AUTO') {
    const check = validateBarcode(data.barcode, config.symbology)
    if (!check.valid) {
      return {
        kind: 'skip',
        skip: { id: data.id, reason: 'invalid', detailKey: check.reason },
      }
    }
  }

  try {
    const rendered = await renderBarcodeLabelBlob(data, config)
    if (rendered.symbology === null) {
      // Defensive floor only — the empty-barcode check above should already have caught this.
      return { kind: 'skip', skip: { id: data.id, reason: 'no-barcode' } }
    }

    // Every filename token the pattern language supports already lives on `BarcodeLabelData`,
    // which is what lets this whole module stay domain-free.
    const stem = resolveFilenamePattern(
      config.filenamePattern,
      {
        sku: data.sku,
        barcode: data.barcode,
        item_name: data.name,
        category: data.category,
        date: today,
        index: index + 1,
      },
      data.id
    )
    const fileName = `${uniqueFilename(stem, usedNames)}.png`
    const bytes = new Uint8Array(await rendered.blob.arrayBuffer())
    return {
      kind: 'ready',
      label: {
        id: data.id,
        fileName,
        bytes,
        symbology: rendered.symbology,
        downgraded: rendered.downgraded,
      },
    }
  } catch (err) {
    return {
      kind: 'skip',
      skip: {
        id: data.id,
        reason:
          err instanceof BarcodeTooSmallError ? 'too-small' : 'encode-failed',
      },
    }
  }
}

/**
 * Renders a batch of already-adapted labels to PNGs, one at a time.
 *
 * Sequential ON PURPOSE, unlike a network fan-out that can use bounded concurrency: that
 * exists because its work is network-bound (one HTTP round-trip per item).
 * Canvas rendering here is synchronous main-thread CPU — fanning it out would only interleave
 * the same blocking work, not parallelise it. What this loop needs instead is the opposite: a
 * periodic yield so React can actually flush the progress bar between labels, or the UI looks
 * frozen until the whole batch finishes.
 *
 * Partial failure never aborts the run — a label with no barcode, an invalid value, one that
 * can't fit its symbology, or one jsbarcode can't encode all fall into `skipped` with a reason,
 * and the rest of the selection still exports.
 */
export async function buildBarcodeLabels({
  labels,
  config,
  onProgress,
  signal,
}: BuildLabelsOptions): Promise<BuildLabelsResult> {
  const ready: RenderedBarcodeLabel[] = []
  const skipped: BarcodeLabelSkip[] = []
  const usedNames = new Map<string, number>()
  const today = new Date().toISOString().slice(0, 10)
  const total = labels.length

  // Prime the Lao webfont once for the whole batch — see `label-fonts.ts` — rather than once
  // per label, which would repeat the same (cheap, but non-zero) font-load round trip. Every
  // printable row is primed, not just `name`: a batch can draw a Lao category badge, and
  // priming `name` alone left the first label of such a batch metric-substituted.
  await prepareLabelFonts(
    labels.flatMap((l) =>
      [l.name, l.category, l.unit, l.branch, l.sku].filter(
        (v): v is string => !!v
      )
    )
  )

  for (let index = 0; index < labels.length; index++) {
    if (signal?.aborted) break
    const outcome = await renderOneLabel(
      labels[index],
      config,
      today,
      index,
      usedNames
    )
    if (outcome.kind === 'ready') ready.push(outcome.label)
    else skipped.push(outcome.skip)

    onProgress?.(index + 1, total)
    if (index % 4 === 0) await new Promise((resolve) => setTimeout(resolve, 0))
  }

  return { ready, skipped }
}
