import { useTranslation } from 'react-i18next'
import { ConfigSectionShell } from '@/shared/components/layout/config-section-shell'
import { type BarcodeDomainSpec, visibleFieldsFor } from '../model/domain-spec'
import type { BarcodeLabelConfig, BarcodeLabelData } from '../types'
import { BarcodeFieldsSection } from './BarcodeFieldsSection'
import { BarcodeNamingSection } from './BarcodeNamingSection'
import { BarcodeSizeSection } from './BarcodeSizeSection'

interface Props {
  config: BarcodeLabelConfig
  onChange: (next: BarcodeLabelConfig) => void
  previewData: BarcodeLabelData | null
  spec: BarcodeDomainSpec
  busy: boolean
}

/**
 * The three numbered configuration steps. Split out of `BarcodeExportDialog` so that file stays
 * under the 200-line component gate once it grew the spec plumbing — this column is pure
 * presentation over `config`, with no state of its own.
 */
export function BarcodeExportConfigColumn({
  config,
  onChange,
  previewData,
  spec,
  busy,
}: Props) {
  const { t } = useTranslation()

  return (
    <div className="space-y-4">
      <ConfigSectionShell
        index={1}
        title={t('barcodeExport.section.dimensions.title')}
        description={t('barcodeExport.section.dimensions.description')}
      >
        <BarcodeSizeSection
          config={config}
          onChange={onChange}
          disabled={busy}
        />
      </ConfigSectionShell>

      <ConfigSectionShell
        index={2}
        title={t('barcodeExport.section.fields.title')}
        description={t('barcodeExport.section.fields.description')}
      >
        <BarcodeFieldsSection
          config={config}
          onChange={onChange}
          fields={visibleFieldsFor(spec)}
          fieldCopy={spec.fieldCopy}
          disabled={busy}
        />
      </ConfigSectionShell>

      <ConfigSectionShell
        index={3}
        title={t('barcodeExport.section.naming.title')}
        description={t('barcodeExport.section.naming.description')}
      >
        <BarcodeNamingSection
          config={config}
          onChange={onChange}
          previewData={previewData}
          disabled={busy}
        />
      </ConfigSectionShell>
    </div>
  )
}
