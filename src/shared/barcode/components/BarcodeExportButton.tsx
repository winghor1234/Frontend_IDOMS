import { ChevronDown, Download } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui/tooltip'

import { useBarcodeLabelConfig } from '../hooks/use-barcode-label-config'
import { useLabelDownload } from '../hooks/use-label-download'
import { BARCODE_LABEL_SIZE_PRESETS } from '../label-sizes'
import type { BarcodeDomainSpec } from '../model/domain-spec'
import type { BarcodeLabelData } from '../types'
import { BarcodeExportDialog } from './BarcodeExportDialog'

interface Props {
  /** Pre-adapted, and `useMemo`d by the caller — see `BarcodeExportDialogProps.labels`. */
  label: BarcodeLabelData
  spec: BarcodeDomainSpec
}

/**
 * Split button: the main action downloads with the saved config, the dropdown offers one-click
 * size presets (not persisted — a one-off size pick shouldn't rewrite the saved default) plus
 * "Customize…", which opens the full config dialog in single-item mode.
 *
 * Deliberately NOT a fused split-button primitive, and NOT wrapped in a single `PermissionGate`:
 * `PermissionGate` (`@/core/permissions/permission-gate`) `cloneElement`s `disabled` onto its
 * DIRECT children only — wrapping a `<div>` holding two buttons would set `disabled` on the div
 * and silently do nothing to either button. Each half checks `useCan` itself instead.
 */
export function BarcodeExportButton({ label, spec }: Props) {
  const { t } = useTranslation()
  const canBarcode = useCan(spec.permission)
  const { config } = useBarcodeLabelConfig(spec)
  const { download, pendingId } = useLabelDownload(spec)
  const [customizeOpen, setCustomizeOpen] = useState(false)

  const hasBarcode = Boolean(label.barcode && label.barcode.trim() !== '')
  const disabled = !canBarcode || !hasBarcode || pendingId === label.id
  const reason = !canBarcode
    ? t(spec.copy.needsPermission)
    : t(spec.copy.noBarcode)

  return (
    <>
      <div className="inline-flex">
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="rounded-r-none border-r-0"
                disabled={disabled}
                onClick={() => void download(label, config)}
              >
                <Download className="mr-2 size-4" />
                {t(spec.copy.exportPng)}
              </Button>
            </span>
          </TooltipTrigger>
          {disabled ? <TooltipContent>{reason}</TooltipContent> : null}
        </Tooltip>

        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-l-none px-2"
                    disabled={disabled}
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
              </span>
            </TooltipTrigger>
            {disabled ? <TooltipContent>{reason}</TooltipContent> : null}
          </Tooltip>
          <DropdownMenuContent align="end">
            {BARCODE_LABEL_SIZE_PRESETS.map((preset) => (
              <DropdownMenuItem
                key={preset.id}
                onClick={() =>
                  void download(label, { ...config, size: preset.id })
                }
              >
                {t('barcodeExport.size', {
                  w: preset.widthMm,
                  h: preset.heightMm,
                })}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setCustomizeOpen(true)}>
              {t(spec.copy.customize)}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <BarcodeExportDialog
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        labels={[label]}
        spec={spec}
      />
    </>
  )
}
