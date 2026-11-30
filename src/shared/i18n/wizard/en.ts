/**
 * App-wide wizard-chrome strings, shared by the products-style wizard shell
 * (WizardStepRail, WizardProgressFooter, WizardLiveSummary) so the generic
 * controls aren't duplicated across every module bundle. Canonical shape: the
 * `lo` bundle is typed as `WizardChromeI18nBundle`. Merged into the
 * global `translation` namespace by `core/i18n/register-all`, resolved as `wizard.*`.
 */
export const en = {
  wizard: {
    back: 'Back',
    continue: 'Continue',
    cancel: 'Cancel',
    saving: 'Saving…',
    saveDraft: 'Save draft',
    clearDraft: 'Clear saved draft',
    stepOf: 'Step {{current}} of {{total}}',
    steps: 'Form steps',
    preview: 'Live preview',
    optional: 'Optional',
    leaveGuard: {
      title: 'Leave without saving?',
      description:
        'You have unsaved changes. If you leave now, they will be lost.',
      confirm: 'Leave without saving',
    },
  },
}

export type WizardChromeI18nBundle = typeof en
