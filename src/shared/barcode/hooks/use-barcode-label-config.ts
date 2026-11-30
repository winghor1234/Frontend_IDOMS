import { useEffect, useState } from 'react'

import { saveBarcodeLabelConfig } from '../label-config-storage'
import {
  type BarcodeDomainSpec,
  defaultConfigFor,
  loadConfigFor,
} from '../model/domain-spec'
import type { BarcodeLabelConfig } from '../types'

/**
 * The saved label config for one domain.
 *
 * Two things here are load-bearing and easy to get wrong:
 *
 *  - The load effect depends on `spec` by identity, which is only safe because every spec is a
 *    module-level `const`. Building one inline at a call site would re-read localStorage on
 *    every render — declare specs as constants, never as object literals in JSX.
 *  - `reset()` restores `defaultConfigFor(spec)`, not the shared `DEFAULT_BARCODE_LABEL_CONFIG`.
 *    Missing that is exactly how "Reset defaults" would tick a field the domain cannot fill.
 */
export function useBarcodeLabelConfig(spec: BarcodeDomainSpec) {
  const [config, setConfig] = useState<BarcodeLabelConfig>(() =>
    defaultConfigFor(spec)
  )

  useEffect(() => {
    setConfig(loadConfigFor(spec))
  }, [spec])

  const update = (next: BarcodeLabelConfig) => {
    setConfig(next)
    saveBarcodeLabelConfig(spec.storageKey, next)
  }

  const reset = () => update(defaultConfigFor(spec))

  return { config, update, reset } as const
}
