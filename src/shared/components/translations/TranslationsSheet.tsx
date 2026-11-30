import { Languages, Rows3 } from 'lucide-react'
import type * as React from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/shared/components/ui/sheet'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import type {
  TranslationsItem,
  TranslationsPayload,
} from '@/shared/translations'
import { translatedCount } from '@/shared/translations'
import {
  type TranslatableFieldSpec,
  TranslationsEditorBody,
} from './TranslationsEditorBody'
import { useTranslationsLayoutMode } from './use-translations-layout-mode'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: TranslationsItem | undefined
  isLoading: boolean
  fields: TranslatableFieldSpec[]
  draft: TranslationsPayload
  onDraftChange: (next: TranslationsPayload) => void
  onSave: () => void | Promise<void>
  saving: boolean
  dirty: boolean
  baseSlot?: React.ReactNode
}

/**
 * The full-width editor: a language rail plus the active field group, in a side sheet instead
 * of squeezed inline into the parent form. Closing this WITHOUT saving does not discard
 * anything — the draft it renders is owned by the caller (`useEntityTranslationsEditor`), one
 * level above this component, so reopening shows the same pending edits.
 */
export function TranslationsSheet({
  open,
  onOpenChange,
  item,
  isLoading,
  fields,
  draft,
  onDraftChange,
  onSave,
  saving,
  dirty,
  baseSlot,
}: Props) {
  const { t } = useTranslation()
  const [mode, setMode] = useTranslationsLayoutMode()
  const fieldNames = fields.map((f) => f.name)
  const progress = item ? translatedCount(item, draft, fieldNames) : undefined
  const showModeToggle = (item?.locales.length ?? 2) > 1

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-3xl lg:max-w-5xl"
      >
        <SheetHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b px-6 py-4">
          <div className="flex items-center gap-2">
            <Languages className="size-4 text-muted-foreground" aria-hidden />
            <SheetTitle>{t('translations.section')}</SheetTitle>
            {progress && showModeToggle ? (
              <span className="text-sm text-muted-foreground">
                {t('translations.progress', {
                  ...progress,
                  defaultValue: '{{done}} of {{total}} translated',
                })}
              </span>
            ) : null}
          </div>
          {showModeToggle ? (
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={mode}
              onValueChange={(next: string) => {
                // Radix emits '' when the pressed item is clicked again — keep the current
                // mode rather than collapsing to neither.
                if (next) setMode(next as typeof mode)
              }}
              aria-label={t('translations.modeLabel', 'Translation layout')}
            >
              <ToggleGroupItem
                value="one"
                aria-label={t('translations.modeOne', 'One language')}
              >
                <Languages className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">
                  {t('translations.modeOne', 'One language')}
                </span>
              </ToggleGroupItem>
              <ToggleGroupItem
                value="all"
                aria-label={t('translations.modeAll', 'All languages')}
              >
                <Rows3 className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">
                  {t('translations.modeAll', 'All languages')}
                </span>
              </ToggleGroupItem>
            </ToggleGroup>
          ) : null}
        </SheetHeader>
        <SheetDescription className="sr-only">
          {t('translations.hint')}
        </SheetDescription>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <TranslationsEditorBody
            item={item}
            isLoading={isLoading}
            fields={fields}
            draft={draft}
            onDraftChange={onDraftChange}
            mode={mode}
            baseSlot={baseSlot}
          />
        </div>

        <SheetFooter className="flex-row items-center justify-end gap-2 border-t px-6 py-4">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            type="button"
            onClick={() => onSave()}
            disabled={!dirty || saving}
          >
            {t('common.save', 'Save')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
