import { useEffect, useRef, useState } from 'react'

import { renderBarcodeLabel } from '../render-label'
import type { BarcodeLabelConfig, BarcodeLabelData } from '../types'

const PREVIEW_DEBOUNCE_MS = 150
/** The preview always renders at 300dpi regardless of the export DPI setting, so dragging the
 * DPI select doesn't churn a 600dpi canvas render on every keystroke. */
const PREVIEW_DPI = 300

/** Debounced live preview for one label. Re-renders whenever `data` (the item being previewed)
 * or `config` changes, discarding a stale in-flight render if a newer one starts first. */
export function useLabelPreview(
  data: BarcodeLabelData | null,
  config: BarcodeLabelConfig
) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const generation = useRef(0)

  // Serialised rather than referential: the label is seven short optional strings, so this is
  // cheap, and it makes the effect immune to a caller that rebuilds its adapted labels on every
  // render. Keying on `data` itself would re-arm the debounce below in a loop instead.
  const dataKey = data ? JSON.stringify(data) : null

  useEffect(() => {
    if (!dataKey) {
      setDataUrl(null)
      setFailed(false)
      return
    }
    // Re-parsed from the key rather than closed over `data`, so the dependency list is complete
    // and honest — there is no stale-closure hazard and no lint suppression to outlive it.
    const snapshot = JSON.parse(dataKey) as BarcodeLabelData
    const gen = ++generation.current
    const timer = setTimeout(() => {
      renderBarcodeLabel(snapshot, { ...config, dpi: PREVIEW_DPI })
        .then((result) => {
          if (generation.current !== gen) return
          setDataUrl(result.dataUrl)
          setFailed(false)
        })
        .catch(() => {
          if (generation.current !== gen) return
          setDataUrl(null)
          setFailed(true)
        })
    }, PREVIEW_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [dataKey, config])

  return { dataUrl, failed } as const
}
