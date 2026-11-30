import {
  Building2,
  Check,
  Info,
  Landmark,
  Mail,
  ReceiptText,
} from 'lucide-react'
import { useFormContext, useFormState, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  FormInput,
  FormPercentBps,
  FormSectionCard,
  FormSwitch,
} from '@/shared/components/form'
import { coerceBps } from '@/shared/components/form/fields/FormPercentBps'
import { Badge } from '@/shared/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui/tooltip'
import type { OrganizationFormValues } from '../../model/schema'
import { useBillingStatusLine } from '../../settings/settings-status'
import { BillingVatExample } from './billing-vat-example'
import { BillingVatRatePresets } from './billing-vat-rate-presets'

export function OrganizationBillingCard() {
  const { t } = useTranslation()
  const { control } = useFormContext<OrganizationFormValues>()
  const billingStatusLine = useBillingStatusLine()

  const vatRateBps = coerceBps(useWatch({ control, name: 'vat_rate_bps' }))
  const pricesIncludeVat = Boolean(
    useWatch({ control, name: 'prices_include_vat' })
  )
  const vatId = useWatch({ control, name: 'vat_id' })
  const { dirtyFields } = useFormState({ control, name: 'vat_id' })

  const vatIdSaved = Boolean(vatId) && !dirtyFields.vat_id

  return (
    <FormSectionCard
      icon={<ReceiptText aria-hidden />}
      accent="amber"
      title={t('organization.form.sectionBilling')}
      description={t('organization.form.sectionBillingDesc')}
      headerControl={
        <Badge
          variant={vatRateBps > 0 ? 'success' : 'muted'}
          size="sm"
          className="font-normal"
        >
          {billingStatusLine}
        </Badge>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Shows percent, stores basis points — the integer the API takes. */}
        <FormPercentBps
          name="vat_rate_bps"
          label={
            <span className="inline-flex items-center gap-1.5">
              {t('organization.form.vatRate')}
              <Tooltip>
                <TooltipTrigger asChild>
                  {/* `type="button"` + preventDefault: the label wraps this in a
                      `<label htmlFor>`, so a plain click would focus the field. */}
                  <button
                    type="button"
                    onClick={(e) => e.preventDefault()}
                    className="cursor-help text-muted-foreground"
                  >
                    <Info className="size-3.5" aria-hidden />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {t('organization.form.vatRateTooltip')}
                </TooltipContent>
              </Tooltip>
            </span>
          }
          labelRight={t('organization.form.vatRateLabelHelper')}
          hint={t('organization.form.vatRateHint')}
          stepPercent={1}
          icon={<Landmark aria-hidden />}
          belowControl={<BillingVatRatePresets vatRateBps={vatRateBps} />}
        />
        <FormInput
          name="vat_id"
          label={t('organization.form.vatId')}
          labelRight={t('organization.form.vatIdLabelHelper')}
          hint={t('organization.form.vatIdHint')}
          icon={<Building2 aria-hidden />}
          trailing={
            vatIdSaved ? (
              <Badge
                variant="success"
                size="sm"
                leadingIcon={<Check className="size-3" />}
              >
                {t('organization.form.vatIdSaved')}
              </Badge>
            ) : undefined
          }
        />
        <div className="sm:col-span-2">
          <FormSwitch
            name="prices_include_vat"
            label={
              <span className="inline-flex flex-wrap items-center gap-2">
                {t('organization.form.pricesIncludeVat')}
                <Badge variant="info" size="sm" className="font-normal">
                  {pricesIncludeVat
                    ? t('organization.form.pricesIncludeVatGross')
                    : t('organization.form.pricesIncludeVatNet')}
                </Badge>
              </span>
            }
            hint={t('organization.form.pricesIncludeVatHint')}
            footer={
              <BillingVatExample
                bps={vatRateBps}
                inclusive={pricesIncludeVat}
              />
            }
          />
        </div>
        <div className="sm:col-span-2">
          <FormInput
            name="billing_email"
            type="email"
            label={t('organization.form.billingEmail')}
            labelRight={t('organization.form.billingEmailLabelHelper')}
            hint={t('organization.form.billingEmailHint')}
            icon={<Mail aria-hidden />}
          />
        </div>
      </div>
    </FormSectionCard>
  )
}
