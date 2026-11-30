/**
 * Shared strings for the per-locale CONTENT editor (`translations.*`), merged into the
 * global `translation` namespace by `core/i18n/register-all`.
 *
 * These are UI CHROME for the translation editor — the labels around the inputs. The values
 * a vendor types INTO those inputs are content, live in `entity_translation`, and never
 * appear in an i18n bundle. Keeping the two apart is the whole point of the feature.
 */
export const en = {
  translations: {
    section: 'Translations',
    base: 'Base',
    language: 'Language',
    missing: 'Missing translation',
    fallsBack: 'Empty — falls back to the base language.',
    hint: 'Leave a language empty to show the base language instead.',
    saved: 'Translations saved',
    saveFailed: 'Could not save translations',
    baseEditedAbove: 'The base language is edited in the fields above.',
    createFirst: 'Save this record first, then add translations.',
    importBaseIgnored:
      'The base language comes from the plain column — this one is ignored on import.',
    modeOne: 'One language',
    modeAll: 'All languages',
    modeLabel: 'Translation layout',
    progress: '{{done}} of {{total}} translated',
    copyFromBase: 'Copy from base',
    copiedFromBase: 'Copied from the base language',
    copyFromBaseEmpty: 'The base language fields are empty.',
    savedWithRecord: 'These are saved together with the record.',
    leaveGuard: {
      title: 'Leave without saving translations?',
      description:
        "Your translations haven't been saved yet. If you leave now, they will be lost.",
    },
    jumpTo: 'Jump to language',
    allLanguagesHint:
      'Every language at once. Empty fields fall back to the base language.',
    noOtherLanguages: 'This organization publishes in one language only.',
    manage: 'Manage',
    manageAria: 'Manage translations',
    missingPrefix: 'Missing',
    allDone: 'All languages translated',
    searchLanguages: 'Search languages…',
    noLanguageMatches: 'No languages match your search.',
    unsaved: 'Unsaved',
  },
} as const
