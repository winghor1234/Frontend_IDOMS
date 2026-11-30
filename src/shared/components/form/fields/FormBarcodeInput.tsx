import { ScanLineIcon } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Field } from './Field'

export type BarcodeSymbology =
  | 'EAN13'
  | 'EAN8'
  | 'UPCA'
  | 'UPCE'
  | 'CODE128'
  | 'CODE39'
  | 'ITF'
  | 'QR'
  | 'PLU'
  /**
   * Infer the symbology from the value's own shape and check only what it can prove: 13 digits
   * are checked as EAN-13, 12 as UPC-A, everything else passes. Written for catalogs that mix
   * scanned retail barcodes with internal references (`RM-1407`, a 4-digit PLU) in one field,
   * where a fixed symbology would reject half the real data and `CUSTOM` catches nothing.
   */
  | 'AUTO'
  | 'CUSTOM'

/**
 * EAN-13 check digit over the first TWELVE digits.
 *
 * It used to loop over thirteen, feeding the check digit into its own checksum — so every real
 * barcode failed validation, `generateEan13Barcode` emitted FOURTEEN characters, and the only
 * reason nobody noticed is that no caller passed a symbology, leaving the whole field unchecked.
 */
function ean13CheckDigit(d12: string): number {
  let sum = 0
  for (let i = 0; i < 12; i++) {
    const n = Number(d12[i])
    sum += i % 2 === 0 ? n : n * 3
  }
  return (10 - (sum % 10)) % 10
}

/**
 * A locally-minted EAN-13, matching what the server generates for a record saved without one
 * (`_shared/barcode-generate.ts` in the backend). The two MUST agree: a code the user sees here
 * and a code the server mints on a blank field should be the same kind of thing.
 *
 * Leading `2` is GS1's restricted-circulation (in-store) range, so a generated value can never
 * collide with a real manufacturer's global GS1 code — scanning a manufacturer's carton will never
 * resolve to a locally-minted item. That leaves 11 free digits plus the check digit.
 */
export function makeInternalEan13(): string {
  const bytes = new Uint8Array(11)
  crypto.getRandomValues(bytes)
  let base = '2'
  for (let i = 0; i < 11; i++) {
    base += String(bytes[i]! % 10)
  }
  return base + String(ean13CheckDigit(base))
}

function upcaCheckDigit(d11: string): number {
  let oddSum = 0
  let evenSum = 0
  for (let i = 0; i < 11; i++) {
    const n = Number(d11[i])
    if (i % 2 === 0) oddSum += n
    else evenSum += n
  }
  return (10 - ((oddSum * 3 + evenSum) % 10)) % 10
}

/**
 * `reason` is an i18n KEY under `barcode.invalid.*`, not a sentence — the caller resolves it. That
 * keeps this callable from a plain function (a schema refinement, a bulk check) without dragging a
 * translator through, and it is why the reasons finally show up in Lao rather than English.
 */
export function validateBarcode(
  value: string,
  symbology: BarcodeSymbology
): { valid: boolean; reason?: string } {
  const v = value.trim()
  if (v === '') return { valid: true } // empty is fine — symbology only fires when there is a value
  switch (symbology) {
    case 'EAN13': {
      if (!/^\d{13}$/.test(v))
        return { valid: false, reason: 'barcode.invalid.ean13Length' }
      if (Number(v[12]) !== ean13CheckDigit(v.slice(0, 12)))
        return { valid: false, reason: 'barcode.invalid.ean13Check' }
      return { valid: true }
    }
    case 'EAN8':
      if (!/^\d{8}$/.test(v))
        return { valid: false, reason: 'barcode.invalid.ean8' }
      return { valid: true }
    case 'UPCA': {
      if (!/^\d{12}$/.test(v))
        return { valid: false, reason: 'barcode.invalid.upcaLength' }
      if (Number(v[11]) !== upcaCheckDigit(v.slice(0, 11)))
        return { valid: false, reason: 'barcode.invalid.upcaCheck' }
      return { valid: true }
    }
    case 'UPCE':
      if (!/^\d{6,8}$/.test(v))
        return { valid: false, reason: 'barcode.invalid.upce' }
      return { valid: true }
    case 'CODE128':
      if (v.length < 1 || v.length > 80)
        return { valid: false, reason: 'barcode.invalid.code128' }
      return { valid: true }
    case 'CODE39':
      if (!/^[A-Z0-9\-. $/+%]+$/.test(v))
        return { valid: false, reason: 'barcode.invalid.code39' }
      return { valid: true }
    case 'ITF':
      if (!/^\d+$/.test(v) || v.length % 2 !== 0)
        return { valid: false, reason: 'barcode.invalid.itf' }
      return { valid: true }
    case 'QR':
      if (v.length > 2953) return { valid: false, reason: 'barcode.invalid.qr' }
      return { valid: true }
    case 'PLU':
      if (!/^\d{4,5}$/.test(v))
        return { valid: false, reason: 'barcode.invalid.plu' }
      return { valid: true }
    case 'AUTO': {
      // Mirrors the server's `barcodeShapeIssue` — keep the two in step, or the field accepts a
      // value the PATCH then rejects with a 422 the user has no way to predict.
      if (/\s/.test(v))
        return { valid: false, reason: 'barcode.invalid.spaces' }
      if (
        /^\d{13}$/.test(v) &&
        Number(v[12]) !== ean13CheckDigit(v.slice(0, 12))
      )
        return { valid: false, reason: 'barcode.invalid.ean13Check' }
      if (
        /^\d{12}$/.test(v) &&
        Number(v[11]) !== upcaCheckDigit(v.slice(0, 11))
      )
        return { valid: false, reason: 'barcode.invalid.upcaCheck' }
      return { valid: true }
    }
    case 'CUSTOM':
      return { valid: true }
  }
}

type Props = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'name' | 'id' | 'type'
> & {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  placeholder?: string
  requiredMark?: boolean
  /** Override default EAN-13 generation. */
  onGenerateBarcode?: () => string
  /** Restrict / validate the input to a symbology. Defaults to 'CUSTOM' (no check). */
  symbology?: BarcodeSymbology
  /** Show a camera-scan button. Wire `onScan` to open the host app's scanner. */
  onScanRequested?: () => void
}

export function FormBarcodeInput({
  name,
  label,
  hint,
  icon,
  placeholder,
  requiredMark,
  className,
  onGenerateBarcode,
  symbology = 'CUSTOM',
  onScanRequested,
  disabled,
  ...rest
}: Props) {
  const { register, setValue, watch } = useFormContext()
  const { t } = useTranslation()
  const value = watch(name) as string | undefined
  const [liveReasonKey, setLiveReasonKey] = useState<string | null>(null)

  const handleGenerate = () => {
    const next = onGenerateBarcode?.() ?? makeInternalEan13()
    setValue(name, next, {
      shouldDirty: true,
      shouldValidate: true,
      shouldTouch: true,
    })
    setLiveReasonKey(null)
  }

  const handleCopy = async () => {
    const text = typeof value === 'string' ? value.trim() : ''
    if (!text) {
      toast.warning(t('barcode.nothingToCopy'), {
        description: t('barcode.nothingToCopyHint'),
      })
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      toast.success(t('barcode.copied'))
    } catch {
      toast.error(t('barcode.copyFailed'), {
        description: t('barcode.copyFailedHint'),
      })
    }
  }

  const handleBlur = () => {
    if (symbology === 'CUSTOM') return
    const text = typeof value === 'string' ? value : ''
    const result = validateBarcode(text, symbology)
    setLiveReasonKey(result.valid ? null : (result.reason ?? null))
  }

  return (
    <Field
      name={name}
      label={label ?? t('barcode.label')}
      hint={liveReasonKey ? t(liveReasonKey) : hint}
      requiredMark={requiredMark}
    >
      <div className="flex min-w-0 flex-row items-center gap-2">
        <div className="relative min-w-0 flex-1">
          {icon ? (
            <span className="pointer-events-none absolute left-3 top-1/2 z-[1] flex -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
              {icon}
            </span>
          ) : null}
          <Input
            id={name}
            type="text"
            autoComplete="off"
            className={cn(
              'min-w-0 w-full',
              icon && 'pl-9',
              liveReasonKey && 'border-destructive',
              className
            )}
            placeholder={placeholder ?? t('barcode.placeholder')}
            disabled={disabled}
            {...register(name, { onBlur: handleBlur })}
            {...rest}
          />
        </div>
        <div className="flex shrink-0 flex-row gap-2">
          {onScanRequested ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9"
              disabled={disabled}
              onClick={onScanRequested}
              aria-label={t('barcode.scan')}
              title={t('barcode.scan')}
            >
              <ScanLineIcon className="size-4" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9"
            disabled={disabled}
            onClick={handleGenerate}
          >
            {t('barcode.generate')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9"
            disabled={disabled}
            onClick={() => void handleCopy()}
          >
            {t('barcode.copy')}
          </Button>
        </div>
      </div>
    </Field>
  )
}
