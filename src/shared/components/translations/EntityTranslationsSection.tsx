import { Languages, Rows3 } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { FormSectionCard } from '@/shared/components/form'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { useLeaveGuard } from '@/shared/hooks/use-leave-guard'
import type {
  TranslatableEntity,
  TranslationsPayload,
} from '@/shared/translations'
import {
  incompleteLocales,
  synthesizeTranslationsItem,
  translatedCount,
  useContentBaseLocale,
} from '@/shared/translations'
import { languageLabel } from '@/shared/translations/org-languages'
import { useOrgLanguages } from '@/shared/translations/use-org-languages'
import {
  type TranslatableFieldSpec,
  TranslationsEditorBody,
} from './TranslationsEditorBody'
import { TranslationsSheet } from './TranslationsSheet'
import { useEntityTranslationsDraftContext } from './translations-draft'
import { useEntityTranslationsEditor } from './use-entity-translations-editor'
import { useLiveBaseValues } from './use-live-base-values'
import { useTranslationsLayoutMode } from './use-translations-layout-mode'

interface Props {
  entityType: TranslatableEntity
  /** Undefined while creating — see `useEntityTranslationsDraftContext` for how a page-level
   *  draft still makes typing possible before the record exists. */
  entityId: string | undefined
  fields: TranslatableFieldSpec[]
  className?: string
  /** Fired after a successful save so the caller can invalidate the entity's OWN caches (list,
   *  detail, stats). Translations live in a different query, so nothing does this otherwise. */
  onSaved?: () => void
  /**
   * Handed a `save()` whenever there is an independently-saveable editor mounted (a real
   * record), and `null` when there is not (creating, or no record yet at all). Call it right
   * after your OWN submit succeeds so both writes ride one click — see
   * `use-entity-translations-editor.ts` for why this exists instead of a second Save button.
   */
  onEditorReady?: (save: (() => Promise<void>) | null) => void
}

/**
 * Drop-in per-locale editor for any registered translatable entity: a compact summary row
 * (progress + missing languages) that opens a full-width side sheet to actually edit.
 *
 * Three states, resolved from `entityId` and an optional page-level draft context:
 *
 * 1. **`entityId` present** (a real record) — `useEntityTranslationsEditor` owns the fetch and
 *    draft; this component renders the summary row and the sheet, and hands the editor's
 *    `save()` up via `onEditorReady` so the PARENT form's own submit can await it too. Never
 *    touches the parent's react-hook-form state or its zod schema — the parent's schema
 *    validates a flat record and would have to grow a sparse per-locale map to accommodate
 *    this, and every one of the five editors has a different shell (wizard, section rail,
 *    nested field arrays). A section that saves itself drops into all of them with one line.
 * 2. **No `entityId`, but the create page mounted an `EntityTranslationsDraftProvider`** — the
 *    draft lives THERE instead of local state, so it survives this component being unmounted by
 *    its own parent (the categories wizard tears down step 0 when the operator moves to step 1
 *    and back) and reaches the page's own submit handler, which saves it with the record. No
 *    sheet here: the record doesn't exist yet, so there's nothing an independent Save could
 *    attach to — this renders inline, same as before.
 * 3. **Neither** — "save this record first". Keeps the entities with no editor honest: no
 *    provider means no silently-discarded typing, just an explanatory line.
 */
export function EntityTranslationsSection({
  entityType,
  entityId,
  fields,
  className,
  onSaved,
  onEditorReady,
}: Props) {
  const { t } = useTranslation()
  const contextDraft = useEntityTranslationsDraftContext(entityType)
  const effectiveEntityId = entityId ?? contextDraft?.savedEntityId ?? undefined

  // Neither remaining branch owns an independent save step: the page's own create-submit
  // already handles the context draft, and there is nothing to send for a record that
  // doesn't exist yet. Registered unconditionally (hooks can't be conditional) but only takes
  // effect when the OTHER branch below isn't the one actually rendering.
  React.useEffect(() => {
    if (effectiveEntityId) return
    onEditorReady?.(async () => {})
    return () => onEditorReady?.(null)
  }, [effectiveEntityId, onEditorReady])

  if (effectiveEntityId) {
    return (
      <SavedTranslationsSection
        entityType={entityType}
        entityId={effectiveEntityId}
        fields={fields}
        className={className}
        onSaved={onSaved}
        onEditorReady={onEditorReady}
        seedDraft={contextDraft?.payload}
        onSeedConsumed={contextDraft?.reset}
      />
    )
  }

  if (contextDraft) {
    return (
      <DraftTranslationsSection
        entityType={entityType}
        fields={fields}
        className={className}
        draft={contextDraft.payload}
        onDraftChange={contextDraft.setPayload}
      />
    )
  }

  return (
    <FormSectionCard
      accent="brand"
      icon={<Languages aria-hidden />}
      title={t('translations.section')}
      description={t('translations.hint')}
      className={className}
      compact
    >
      <p className="text-sm text-muted-foreground">
        {t('translations.createFirst')}
      </p>
    </FormSectionCard>
  )
}

// ---------------------------------------------------------------------------

interface SavedProps {
  entityType: TranslatableEntity
  entityId: string
  fields: TranslatableFieldSpec[]
  className?: string
  onSaved?: () => void
  onEditorReady?: (save: (() => Promise<void>) | null) => void
  seedDraft?: TranslationsPayload
  onSeedConsumed?: () => void
}

/**
 * The record exists — fetch, own draft, own sheet. Also covers the retry state after a
 * create's translations PUT failed, where `seedDraft` carries what the vendor already typed
 * so it is not lost when this component switches from the draft-context variant to this one.
 */
function SavedTranslationsSection({
  entityType,
  entityId,
  fields,
  className,
  onSaved,
  onEditorReady,
  seedDraft,
  onSeedConsumed,
}: SavedProps) {
  const { t } = useTranslation()
  const [open, setOpen] = React.useState(false)
  const editor = useEntityTranslationsEditor(
    entityType,
    entityId,
    fields,
    seedDraft
  )

  // Absorb a page-level draft exactly once. After this, `editor`'s own state is the sole
  // source of truth, same as any other edit-mode section.
  const consumedSeed = React.useRef(false)
  React.useEffect(() => {
    if (consumedSeed.current) return
    consumedSeed.current = true
    onSeedConsumed?.()
  }, [onSeedConsumed])

  const saveAndNotify = React.useCallback(async () => {
    const wasDirty = editor.dirty
    await editor.save()
    if (wasDirty) onSaved?.()
  }, [editor.dirty, editor.save, onSaved])

  React.useEffect(() => {
    onEditorReady?.(saveAndNotify)
    return () => onEditorReady?.(null)
  }, [saveAndNotify, onEditorReady])

  useLeaveGuard({
    when: editor.dirty,
    title: t('translations.leaveGuard.title'),
    description: t('translations.leaveGuard.description'),
    // No specific confirm label for this one — the generic "Leave without saving" fits fine.
  })

  const handleSheetSave = async () => {
    await saveAndNotify()
  }

  const item = editor.item
  const fieldNames = fields.map((f) => f.name)
  const incomplete = item
    ? incompleteLocales(item, editor.draft, fieldNames)
    : []
  const hasOtherLanguages = (item?.locales.length ?? 0) > 1

  return (
    <>
      <FormSectionCard
        accent="brand"
        icon={<Languages aria-hidden />}
        title={t('translations.section')}
        description={t('translations.hint')}
        badge={
          item && hasOtherLanguages
            ? t('translations.progress', {
                ...editor.progress,
                defaultValue: '{{done}} of {{total}} translated',
              })
            : undefined
        }
        className={className}
        compact
        headerControl={
          <div className="flex items-center gap-2">
            {editor.dirty ? (
              <Badge variant="warning" size="sm">
                {t('translations.unsaved', 'Unsaved')}
              </Badge>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(true)}
              aria-label={t('translations.manageAria', 'Manage translations')}
            >
              {t('translations.manage', 'Manage')}
            </Button>
          </div>
        }
      >
        {!item || !hasOtherLanguages ? (
          <p className="text-sm text-muted-foreground">
            {t(
              'translations.noOtherLanguages',
              'This organization publishes in one language only.'
            )}
          </p>
        ) : incomplete.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('translations.missingPrefix', 'Missing')}:{' '}
            {incomplete.map((l) => languageLabel(l)).join(', ')}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t('translations.allDone', 'All languages translated')}
          </p>
        )}
      </FormSectionCard>

      <TranslationsSheet
        open={open}
        onOpenChange={setOpen}
        item={item}
        isLoading={editor.isLoading}
        fields={fields}
        draft={editor.draft}
        onDraftChange={editor.setDraft}
        onSave={handleSheetSave}
        saving={editor.saving}
        dirty={editor.dirty}
        baseSlot={
          <p className="text-sm text-muted-foreground">
            {t('translations.baseEditedAbove')}
          </p>
        }
      />
    </>
  )
}

// ---------------------------------------------------------------------------

interface DraftProps {
  entityType: TranslatableEntity
  fields: TranslatableFieldSpec[]
  className?: string
  draft: TranslationsPayload
  onDraftChange: (next: TranslationsPayload) => void
}

/**
 * No record yet — the draft lives in the page-level context, fed by the create page's own
 * submit. No fetch, no self-save, no sheet (there is nothing yet for an independent save to
 * attach to); `synthesizeTranslationsItem` stands in for a `GET` response so this shares one
 * render path with the saved section.
 */
function DraftTranslationsSection({
  entityType,
  fields,
  className,
  draft,
  onDraftChange,
}: DraftProps) {
  const { t } = useTranslation()
  const [mode, setMode] = useTranslationsLayoutMode()
  const base = useContentBaseLocale()
  const languages = useOrgLanguages()
  const names = fields.map((f) => f.name)
  const baseValues = useLiveBaseValues(names, {})

  const item = synthesizeTranslationsItem({
    entityType,
    base,
    languages,
    fields: names,
    baseValues,
  })
  const progress = translatedCount(item, draft, names)
  const showModeToggle = languages.length > 1

  return (
    <FormSectionCard
      accent="brand"
      icon={<Languages aria-hidden />}
      title={t('translations.section')}
      description={t('translations.hint')}
      badge={
        showModeToggle
          ? t('translations.progress', {
              ...progress,
              defaultValue: '{{done}} of {{total}} translated',
            })
          : undefined
      }
      className={className}
      compact
      headerControl={
        showModeToggle ? (
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={mode}
            onValueChange={(next: string) => {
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
        ) : null
      }
    >
      <TranslationsEditorBody
        item={item}
        fields={fields}
        draft={draft}
        onDraftChange={onDraftChange}
        mode={mode}
        baseSlot={
          <p className="text-sm text-muted-foreground">
            {t('translations.baseEditedAbove')}
          </p>
        }
        panelClassName="sm:max-h-[22rem] sm:overflow-y-auto sm:pr-1"
      />
      <p className="text-xs text-muted-foreground">
        {t(
          'translations.savedWithRecord',
          'These are saved together with the record.'
        )}
      </p>
    </FormSectionCard>
  )
}
