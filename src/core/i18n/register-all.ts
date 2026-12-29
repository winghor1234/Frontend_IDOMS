/**
 * Single source of truth for i18n registration order.
 *
 * `core/i18n/index` calls `i18n.init()` synchronously with the core strings inline; every
 * `register()` call below then deep-merges one folder's bundle onto that same singleton (order
 * matters — later registrations overwrite earlier keys). This module is imported by BOTH the app
 * (`app/providers/i18n-provider`) and the i18n golden-master test, so the two can never drift: a
 * bundle added here is picked up by the app and the test in lockstep.
 *
 * A bundle is a folder holding an `en.ts` and a `lo.ts` — the two languages this app ships. To
 * add one, import both below and add a `register()` call in the right place.
 */
import i18n from '@/core/i18n/index'
import { en as activityEn } from '@/modules/activity/i18n/en'
import { lo as activityLo } from '@/modules/activity/i18n/lo'
import { en as approvalWorkflowsEn } from '@/modules/approval-workflows/i18n/en'
import { lo as approvalWorkflowsLo } from '@/modules/approval-workflows/i18n/lo'
import { en as approvalsEn } from '@/modules/approvals/i18n/en'
import { lo as approvalsLo } from '@/modules/approvals/i18n/lo'
import { en as auditsEn } from '@/modules/audits/i18n/en'
import { lo as auditsLo } from '@/modules/audits/i18n/lo'
import { en as branchesEn } from '@/modules/branches/i18n/en'
import { lo as branchesLo } from '@/modules/branches/i18n/lo'
import { en as certificatesEn } from '@/modules/certificates/i18n/en'
import { lo as certificatesLo } from '@/modules/certificates/i18n/lo'
import { en as commonEn } from '@/modules/common/i18n/en'
import { lo as commonLo } from '@/modules/common/i18n/lo'
import { en as complaintsEn } from '@/modules/complaints/i18n/en'
import { lo as complaintsLo } from '@/modules/complaints/i18n/lo'
import { en as extensionsEn } from '@/modules/extensions/i18n/en'
import { lo as extensionsLo } from '@/modules/extensions/i18n/lo'
import { en as geoAreasEn } from '@/modules/geo/i18n/en'
import { lo as geoAreasLo } from '@/modules/geo/i18n/lo'
import { en as importsEn } from '@/modules/imports/i18n/en'
import { lo as importsLo } from '@/modules/imports/i18n/lo'
import { en as messagingEn } from '@/modules/messaging/i18n/en'
import { lo as messagingLo } from '@/modules/messaging/i18n/lo'
import { en as obligationsEn } from '@/modules/obligations/i18n/en'
import { lo as obligationsLo } from '@/modules/obligations/i18n/lo'
import { en as overviewEn } from '@/modules/overview/i18n/en'
import { lo as overviewLo } from '@/modules/overview/i18n/lo'
import { en as paymentsEn } from '@/modules/payments/i18n/en'
import { lo as paymentsLo } from '@/modules/payments/i18n/lo'
import { en as periodsEn } from '@/modules/periods/i18n/en'
import { lo as periodsLo } from '@/modules/periods/i18n/lo'
import { en as auditLogsEn } from '@/modules/platform/audit-logs/i18n/en'
import { lo as auditLogsLo } from '@/modules/platform/audit-logs/i18n/lo'
import { en as authEn } from '@/modules/platform/auth/i18n/en'
import { lo as authLo } from '@/modules/platform/auth/i18n/lo'
import { en as meEn } from '@/modules/platform/me/i18n/en'
import { lo as meLo } from '@/modules/platform/me/i18n/lo'
import { en as notificationsEn } from '@/modules/notifications/i18n/en'
import { lo as notificationsLo } from '@/modules/notifications/i18n/lo'
import { en as organizationsEn } from '@/modules/platform/organizations/i18n/en'
import { lo as organizationsLo } from '@/modules/platform/organizations/i18n/lo'
import { en as rolesEn } from '@/modules/platform/roles/i18n/en'
import { lo as rolesLo } from '@/modules/platform/roles/i18n/lo'
import { en as usersEn } from '@/modules/platform/users/i18n/en'
import { en as usersExportEn } from '@/modules/platform/users/i18n/export/en'
import { lo as usersExportLo } from '@/modules/platform/users/i18n/export/lo'
import { en as usersImportEn } from '@/modules/platform/users/i18n/import/en'
import { lo as usersImportLo } from '@/modules/platform/users/i18n/import/lo'
import { lo as usersLo } from '@/modules/platform/users/i18n/lo'
import { en as usersSignInEn } from '@/modules/platform/users/i18n/sign-in/en'
import { lo as usersSignInLo } from '@/modules/platform/users/i18n/sign-in/lo'
import { en as projectsEn } from '@/modules/projects/i18n/en'
import { lo as projectsLo } from '@/modules/projects/i18n/lo'
import { en as reportsEn } from '@/modules/reports/i18n/en'
import { lo as reportsLo } from '@/modules/reports/i18n/lo'
import { en as rolesAdminEn } from '@/modules/roles/i18n/en'
import { lo as rolesAdminLo } from '@/modules/roles/i18n/lo'
import { en as staffEn } from '@/modules/users/i18n/en'
import { lo as staffLo } from '@/modules/users/i18n/lo'
import { en as barcodeEn } from '@/shared/i18n/barcode/en'
import { lo as barcodeLo } from '@/shared/i18n/barcode/lo'
import { en as barcodeExportEn } from '@/shared/i18n/barcode-export/en'
import { lo as barcodeExportLo } from '@/shared/i18n/barcode-export/lo'
import { en as colorPickerEn } from '@/shared/i18n/color-picker/en'
import { lo as colorPickerLo } from '@/shared/i18n/color-picker/lo'
import { en as deviceEn } from '@/shared/i18n/device/en'
import { lo as deviceLo } from '@/shared/i18n/device/lo'
import { en as entityEn } from '@/shared/i18n/entity/en'
import { lo as entityLo } from '@/shared/i18n/entity/lo'
import { en as exportDataEn } from '@/shared/i18n/export-data/en'
import { lo as exportDataLo } from '@/shared/i18n/export-data/lo'
import { en as filtersEn } from '@/shared/i18n/filters/en'
import { lo as filtersLo } from '@/shared/i18n/filters/lo'
import { en as geoEn } from '@/shared/i18n/geo/en'
import { lo as geoLo } from '@/shared/i18n/geo/lo'
import { en as imageEditorEn } from '@/shared/i18n/image-editor/en'
import { lo as imageEditorLo } from '@/shared/i18n/image-editor/lo'
import { en as importChromeEn } from '@/shared/i18n/import/en'
import { lo as importChromeLo } from '@/shared/i18n/import/lo'
import { en as searchEn } from '@/shared/i18n/search/en'
import { lo as searchLo } from '@/shared/i18n/search/lo'
import { en as translationsEn } from '@/shared/i18n/translations/en'
import { lo as translationsLo } from '@/shared/i18n/translations/lo'
import { en as trashEn } from '@/shared/i18n/trash/en'
import { lo as trashLo } from '@/shared/i18n/trash/lo'
import { en as wizardEn } from '@/shared/i18n/wizard/en'
import { lo as wizardLo } from '@/shared/i18n/wizard/lo'

/** Deep-merge one folder's strings into the global `translation` namespace, overwriting keys. */
function register({ en, lo }: { en: object; lo: object }): void {
  i18n.addResourceBundle('en', 'translation', en, true, true)
  i18n.addResourceBundle('lo', 'translation', lo, true, true)
}

// Shared bundles first, so a module bundle registered further down can override any of their
// strings just by declaring the same key.
register({ en: barcodeEn, lo: barcodeLo })
// Right after `barcode`: siblings (barcode field copy vs. label-export copy) but distinct
// bundles, so their relative order does not matter — adjacency is only for readability.
register({ en: barcodeExportEn, lo: barcodeExportLo })
register({ en: colorPickerEn, lo: colorPickerLo })
register({ en: filtersEn, lo: filtersLo })
register({ en: wizardEn, lo: wizardLo })
register({ en: imageEditorEn, lo: imageEditorLo })
register({ en: importChromeEn, lo: importChromeLo })
// The shared Export Data chrome (`exportData.*`) and the Users export sheet's filter labels.
register({ en: exportDataEn, lo: exportDataLo })
register({ en: deviceEn, lo: deviceLo })
register({ en: geoEn, lo: geoLo })
register({ en: translationsEn, lo: translationsLo })
// BEFORE `search`, whose `type_label_key` lookups (`entity.*`) depend on these names.
register({ en: entityEn, lo: entityLo })
register({ en: searchEn, lo: searchLo })
// Last of the shared bundles: every module's Trash page renders the same component, so a module
// bundle registered below can override a `trash.*` string just by declaring the same key.
register({ en: trashEn, lo: trashLo })

register({ en: rolesEn, lo: rolesLo })
register({ en: activityEn, lo: activityLo })
register({ en: authEn, lo: authLo })
register({ en: auditLogsEn, lo: auditLogsLo })
register({ en: meEn, lo: meLo })
register({ en: notificationsEn, lo: notificationsLo })
register({ en: usersEn, lo: usersLo })
// AFTER the line above: a second bundle on the same users.* path (the import wizard).
register({ en: usersImportEn, lo: usersImportLo })
// AFTER the line above: a third bundle on the same users.* path (the export page).
register({ en: usersExportEn, lo: usersExportLo })
// A fourth on the same users.* path (sign-in details: username, set password). AFTER `users`.
register({ en: usersSignInEn, lo: usersSignInLo })
register({ en: organizationsEn, lo: organizationsLo })
// Obligation tracking — one bundle per module (mirrors the backend modules).
register({ en: commonEn, lo: commonLo })
register({ en: projectsEn, lo: projectsLo })
register({ en: overviewEn, lo: overviewLo })
register({ en: approvalsEn, lo: approvalsLo })
register({ en: approvalWorkflowsEn, lo: approvalWorkflowsLo })
register({ en: obligationsEn, lo: obligationsLo })
register({ en: paymentsEn, lo: paymentsLo })
register({ en: certificatesEn, lo: certificatesLo })
register({ en: reportsEn, lo: reportsLo })
register({ en: auditsEn, lo: auditsLo })
register({ en: complaintsEn, lo: complaintsLo })
register({ en: geoAreasEn, lo: geoAreasLo })
register({ en: periodsEn, lo: periodsLo })
register({ en: extensionsEn, lo: extensionsLo })
register({ en: branchesEn, lo: branchesLo })
register({ en: rolesAdminEn, lo: rolesAdminLo })
register({ en: staffEn, lo: staffLo })
register({ en: messagingEn, lo: messagingLo })
register({ en: importsEn, lo: importsLo })
