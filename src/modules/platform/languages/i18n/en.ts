/**
 * English source bundle for Settings ▸ Language. Also the canonical shape: the `lo`
 * bundle is typed as `LanguagesI18nBundle`, so a missing or extra key fails typecheck rather
 * than silently falling back to English at runtime. Merged into the global `translation`
 * namespace by `core/i18n/register-all`, so every key lives under `languages.*`.
 */
export const en = {
  languages: {
    section: {
      title: 'Content languages',
      description:
        'Interface decides which languages people can run the app in. Content decides which languages your own records can be written in. Turning either off hides it without deleting anything you have already translated.',
      add: 'Add language',
    },
    add: {
      title: 'Add a language',
      description:
        'Your content gets a field in this language. It does not change the language of the app itself.',
      search: 'Search by name, code or region',
      noResults: 'No languages match these filters.',
      continentFilter: 'Filter by continent',
      allContinents: 'All',
      showFilter: 'Show',
      showAll: 'All languages',
      showAvailable: 'Not added yet',
      showUi: 'Translates the app too',
      showContent: 'Content only',
      clearFilters: 'Clear filters',
      already: 'Added',
      contentOnly: 'Content only',
      fallbackLabel: 'Show the app itself in',
      fallbackHint:
        'We do not translate the app into {{language}} yet, so menus and buttons will use this language instead.',
      confirm: 'Add language',
    },
    delete: {
      title: 'Delete {{language}}?',
      description:
        'This removes the language from your content forms. If you have already translated anything into it, delete will be refused — turn it off instead to keep your work.',
    },
    inUse: {
      title: 'That language still has translations',
    },
    interfaceIn: 'Show the app in',
    interface: 'Interface',
    content: 'Content',
    contentOnly: 'Content only',
    contentOnlyHint:
      'The app is not translated into this language, so it cannot render the interface. It can still be a content language.',
    lastUiLanguage:
      'The app needs at least one interface language. Turn another one on first.',
    disabled: 'Disabled',
    toggle: 'Enabled',
    moveUp: 'Move up',
    moveDown: 'Move down',
    added: 'Language added',
    deleted: 'Language deleted',
  },
}

/**
 * NO `as const`. It would give every value a string-literal type, and the `lo` bundle
 * is typed as this — so each translation would be forced to equal the English word.
 */
export type LanguagesI18nBundle = typeof en
