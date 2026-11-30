/**
 * Shared Trash / Undo / Restore strings, merged into the global `translation` namespace by
 * `core/i18n/register-all` and resolved as `trash.*`. One bundle for fifteen surfaces — every
 * module's Trash page renders the same component, so the copy has exactly one home.
 *
 * `_one` / `_other` are i18next-native plurals. BOTH forms are declared in every locale, even
 * where the language only ever uses `other`: `typeof en` is what enforces key parity at compile
 * time, so a locale that omits `_one` fails `tsc` rather than falling back at runtime.
 */
export const en = {
  trash: {
    title: 'Trash',
    pageTitle: '{{resource}} in the trash',
    description:
      'Deleted {{resource}} stay here for {{days}} days. Restore anything you still need.',
    backToList: 'Back to {{resource}}',
    open: 'Trash',
    empty: {
      title: 'Nothing in the trash',
      description:
        'Deleted records land here so a mistake is never final. Nothing has been deleted yet.',
      searchTitle: 'No matches',
      searchDescription: 'Nothing in the trash matches “{{query}}”.',
    },
    columns: {
      name: 'Name',
      details: 'Details',
      deletedAt: 'Deleted',
      deletedBy: 'Deleted by',
      autoDelete: 'Auto-deletes',
    },
    autoDelete: {
      inDays_one: 'in {{count}} day',
      inDays_other: 'in {{count}} days',
      today: 'today',
      overdue: 'any time now',
    },
    /**
     * Resource names, owned HERE rather than in each module's bundle.
     *
     * The Trash surfaces need a singular ("Product deleted") and a plural ("Products in the
     * trash") for every resource. Sourcing those from the module bundles would mean one new
     * key per module × locale, each free to drift; one map keeps the Trash copy reading
     * consistently no matter which module you reached it from.
     */
    resources: {
      currencies: { one: 'currency', other: 'Currencies' },
      branches: { one: 'branch', other: 'Branches' },
      roles: { one: 'role', other: 'Roles' },
    },
    unknownActor: 'Unknown',
    search: 'Search the trash',
    actions: {
      restore: 'Restore',
      restoreSelected_one: 'Restore {{count}} item',
      restoreSelected_other: 'Restore {{count}} items',
      deleteForever: 'Delete forever',
      deleteSelected_one: 'Delete {{count}} item forever',
      deleteSelected_other: 'Delete {{count}} items forever',
    },
    restore: {
      success_one: 'Restored {{count}} item',
      success_other: 'Restored {{count}} items',
      none: 'Nothing was restored',
      failed: 'Could not restore',
      conflictTitle_one: '{{count}} item could not be restored',
      conflictTitle_other: '{{count}} items could not be restored',
      conflictDetail:
        '“{{label}}” uses the same {{field}} as “{{liveLabel}}”, which is still in use. Rename one of them, then try again.',
    },
    purge: {
      title_one: 'Permanently delete {{count}} item?',
      title_other: 'Permanently delete {{count}} items?',
      description:
        'This cannot be undone. The records and any attached images are removed for good.',
      confirmLabel: 'Type {{word}} to confirm',
      confirmWord: 'DELETE',
      submit: 'Delete forever',
      submitting: 'Deleting…',
      cancel: 'Cancel',
      success_one: 'Permanently deleted {{count}} item',
      success_other: 'Permanently deleted {{count}} items',
      failed: 'Could not delete',
    },
    /** The Trash Center at `/trash` — every module's deleted rows in one place. */
    center: {
      title: 'Trash',
      description:
        'Everything deleted across the workspace. Items stay here for {{days}} days.',
      resourceNav: 'Deleted item types',
    },
    /**
     * The one line every module's bulk-delete confirm shows.
     *
     * It replaces eleven hand-written variants of "This cannot be undone", which stopped being
     * true the moment these resources became soft-deletable: the rows go to the trash. Copy
     * that overstates the stakes is not a harmless safety margin — it teaches people to skim
     * the dialog, and then the one that really is permanent gets skimmed too.
     */
    bulkConfirm: {
      description: 'They move to the trash, where you can restore them.',
    },
    undo: {
      action: 'Undo',
      deleted: '{{resource}} deleted',
      restored: '{{resource}} restored',
      deleteFailed: 'Could not delete this {{resource}}',
      restoreFailed: 'Could not restore this {{resource}}',
      bulkDeleted_one: 'Deleted {{count}} {{resource}}',
      bulkDeleted_other: 'Deleted {{count}} {{resource}}',
      bulkRestored_one: 'Restored {{count}} {{resource}}',
      bulkRestored_other: 'Restored {{count}} {{resource}}',
      bulkPartial:
        'Deleted {{count}} {{resource}} · {{failed}} could not be deleted',
      bulkFailed: 'Could not delete the selected {{resource}}',
      hint: 'Press ⌘Z to undo',
    },
  },
}

export type TrashI18nBundle = typeof en
