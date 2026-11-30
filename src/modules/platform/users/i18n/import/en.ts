/**
 * Copy for the bulk user import wizard (`users.import.*`). Canonical shape: the `lo` bundle
 * is typed as `UsersImportI18nBundle`, so a missing or extra key fails typecheck.
 *
 * A second bundle on the same `users.*` key path as `../en`, split out because the wizard's copy
 * alone is ~90 keys and would otherwise swamp the module bundle.
 *
 * Generic wizard chrome (`import.steps.*`, `import.footer.*`, `import.leaveGuard.*`) comes from
 * `shared/i18n/import` and is deliberately NOT repeated here.
 */
export const en = {
  users: {
    import: {
      title: 'Import users',
      description:
        'Add or update several people at once from a spreadsheet. New people are created as pending — you choose whether to send their invitations; an address that is already a member is updated instead.',

      stepConfirm: 'Check',
      stepReview: 'Review & fix',

      safetyNote:
        'Your file is read in this browser and never uploaded. Nothing is saved until you press Import.',
      parsing: 'Reading your spreadsheet…',
      noRows: 'That file has no rows to import.',

      previewFailedBanner:
        'We could not check this file against your organisation, so roles and branches have not been verified. You can still import — anything unresolved will be reported per row.',
      seatBlockedBanner_one:
        '{{count}} row cannot be imported: the user limit has no seat left for it.',
      seatBlockedBanner_other:
        '{{count}} rows cannot be imported: the user limit has no seats left for them.',
      updatesBanner_one:
        '{{count}} row will change a member you already have, rather than inviting a new one.',
      updatesBanner_other:
        '{{count}} rows will change members you already have, rather than inviting new ones.',

      searchPlaceholder: 'Search by email or name',
      addRow: 'Add a person',
      removeRow: 'Remove this row',
      untitledRow: 'No email address',
      sheetRow: 'Sheet row {{row}}',
      fromFile: 'from file',

      badge: {
        invite: 'New member',
        update: 'Updates an existing member',
        updateNamed: 'Updates {{name}}',
        noSeat: 'No seat left',
        problems_one: '{{count}} problem',
        problems_other: '{{count}} problems',
      },

      fields: {
        branchesBarcodes: 'Branch barcodes',
        defaultBranchBarcode: 'Default branch barcode',
        email: 'Email',
        name: 'Name',
        role: 'Role',
        branches: 'Branches',
        defaultBranch: 'Default branch',
        staffId: 'Staff ID',
        staffTitle: 'Job title',
        staffNote: 'Note',
        barcode: 'Badge barcode',
      },
      rolePlaceholder: 'Choose a role',
      branchesPlaceholder: 'Choose branches',
      branchesBarcodesPlaceholder: 'Choose branch codes',
      branchesBarcodesHint:
        'The same branches by scan code. Combined with the names, so a branch in both counts once; a code that matches nothing fails the row.',
      defaultBranchBarcodeHint:
        'Wins over the default branch name. A code that matches nothing fails the row rather than falling back to the name.',
      defaultBranchBarcodeUnknown:
        'No record here has this code — the check will say whether your organization does.',
      branchesSearch: 'Search branches',
      branchesHint:
        'At least one for a new member — one with no branches sees no data. Blank keeps an existing member’s branches.',
      barcodeHint:
        'Blank keeps the existing badge, or lets one be generated for a new member.',
      blanksKept: 'blank cells keep what is already saved',
      defaultBranchPlaceholder: 'Let them choose',
      defaultBranchEmpty: 'Pick branches first',

      sendInvites: {
        label_one: 'Send the invitation email to {{count}} person now',
        label_other: 'Send invitation emails to {{count}} people now',
        on: 'Each person will be emailed a link to set their password. The link expires in 7 days.',
        off: 'No email will be sent. Everyone is created as pending, and you can invite them whenever you are ready from the Users list.',
      },
      seatsNote:
        'Each new person uses one seat toward the user limit as soon as they are created; updates use none.',

      seats: {
        title_one: '{{count}} row is over the user limit',
        title_other: '{{count}} rows are over the user limit',
        description:
          'You have {{remaining}} seat(s) left. Rows past the limit will be skipped — remove them, or raise the limit to import everyone.',
      },

      result: {
        invitesSent_one: 'An invitation email was sent to {{count}} person.',
        invitesSent_other: 'Invitation emails were sent to {{count}} people.',
        invitesPending_one:
          '{{count}} person was added as pending. No email was sent — invite them from the Users list when you are ready.',
        invitesPending_other:
          '{{count}} people were added as pending. No emails were sent — invite them from the Users list when you are ready.',
      },

      /** Local, per-cell rules — everything the browser can judge without asking the server. */
      validation: {
        emailRequired: 'An email address is required',
        emailInvalid: '“{{value}}” is not a valid email address',
        emailTooLong: 'This email address is too long',
        duplicateEmail: 'An earlier row in this file already uses “{{value}}”',
        nameTooLong: 'Name is too long (120 characters maximum)',
        roleTooLong: 'Role name is too long',
        branchesTooMany: 'At most {{max}} branches',
        defaultBranchNotListed: '“{{value}}” is not one of this row’s branches',
        staffIdTooLong: 'Staff ID is too long (120 characters maximum)',
        staffTitleTooLong: 'Job title is too long (120 characters maximum)',
        staffNoteTooLong: 'Note is too long (500 characters maximum)',
        barcodeTooLong: 'Badge barcode is too long (64 characters maximum)',
      },

      /**
       * Backend rejection codes, translated. These win over `import.serverErrors.*`; see
       * `shared/import/review/server-message`. A code with no entry falls back to the server's
       * English sentence rather than showing nothing.
       */
      serverErrors: {
        branchBarcodeNotFound: 'No branch has the barcode “{{value}}”',
        emailRequired: 'An email address is required',
        emailInvalid: '“{{value}}” is not a valid email address',
        alreadyMember:
          '{{matched_name}} ({{value}}) is already a member of this organisation',
        memberTrashed:
          '“{{value}}” was removed from this organisation. Restore them from Trash instead of importing them again.',
        membershipConflict:
          '“{{value}}” already has a membership here. They may have been removed — check Trash.',
        roleRequired: 'A role is required',
        roleNotFound: 'No role named “{{value}}” in this organisation',
        branchesRequired: 'Assign at least one branch',
        branchesTooMany: 'That is more branches than a member can be assigned',
        defaultBranchNotListed: '“{{value}}” is not one of this row’s branches',
        barcodeInvalid:
          '“{{value}}” is not a valid barcode — the check digit is wrong',
        barcodeForbidden:
          'Changing a badge barcode needs the staff barcode permission',
        ownerRoleFixed: 'The owner’s role cannot be changed',
        ownRoleFixed: 'You cannot change your own role',
        seatLimitExceeded:
          'The user limit is {{limit}} and {{remaining}} seat(s) are left. Remove a row or raise the limit.',
      },
    },
  },
}

/** Key-parity contract for the `lo` bundle. */
export type UsersImportI18nBundle = typeof en
