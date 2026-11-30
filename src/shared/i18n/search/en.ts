/**
 * ⌘K command palette strings, merged into the global `translation` namespace by
 * `core/i18n/register-all` and resolved as `search.*`.
 *
 * `_one`/`_other` are i18next-native plurals. BOTH forms are declared in every locale, even
 * where the language only ever uses `other`: `typeof en` is what enforces key parity at
 * compile time, so a locale that omits `_one` fails `tsc` rather than falling back at
 * runtime — same rule as `shared/i18n/trash/en.ts`.
 */
export const en = {
  search: {
    trigger: 'Search',
    triggerPlaceholder: 'Search…',
    title: 'Search',
    description: 'Search pages across your workspace.',
    placeholder: 'Search pages…',
    groups: {
      recent: 'Recent',
      navigation: 'Go to',
      /** Wraps the "Look in Trash" row on the no-results state. */
      suggestions: 'Suggestions',
    },
    states: {
      noResultsTitle: 'Nothing found for “{{query}}”',
    },
    recents: {
      clear: 'Clear',
    },
    suggestions: {
      spelling: 'Check the spelling',
      trash: 'Look in Trash',
    },
    hints: {
      navigate: 'Navigate',
      open: 'Open',
      close: 'Close',
      shortcuts: 'Shortcuts',
    },
    a11y: {
      results_one: '{{count}} result',
      results_other: '{{count}} results',
      noResults: 'No results',
    },
    shortcuts: {
      title: 'Keyboard shortcuts',
      description: 'Everything you can do without reaching for the mouse.',
      sections: {
        general: 'General',
        palette: 'In search',
      },
      openSearch: 'Open search',
      toggleSidebar: 'Show or hide the sidebar',
      openShortcuts: 'Show this list',
      moveSelection: 'Move between results',
      openResult: 'Open the selected result',
      closeDialog: 'Close',
    },
  },
}

export type SearchI18nBundle = typeof en
