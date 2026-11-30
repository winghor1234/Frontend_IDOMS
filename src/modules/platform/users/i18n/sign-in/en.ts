/**
 * Copy for a member's sign-in details (`users.signIn.*`): the username and email fields, "How
 * will they sign in?" (a setup link or a password set now), the success panel, Set password,
 * the reset link for someone with no email, and the managed-account refusals.
 *
 * A FOURTH bundle on the same `users.*` key path as `../en.ts`, `../import/en.ts` and
 * `../export/en.ts` — i18next deep-merges them. Split out so the module's main bundle stops
 * growing past the size gate.
 *
 * Deliberately NOT `as const` — that narrows every value to a literal and breaks the `lo`
 * bundle's `typeof en` annotation.
 */
export const en = {
  users: {
    signIn: {
      username: 'Username',
      usernamePlaceholder: 'e.g. noy.k',
      usernameHint:
        '3–32 characters: a–z, 0–9, dots, dashes or underscores. Saved in lowercase.',
      emailHint:
        'With an email they can also sign in with it and reset their own password.',
      managedByPerson: 'Managed by this person in My Account',
      check: {
        checking: 'Checking…',
        available: '{{username}} is available',
        taken: '{{username}} is already taken',
        reserved: '{{username}} is reserved — choose another',
        invalid: "{{username}} can't be used as a username",
        try: 'Try {{suggestion}}',
      },
      method: {
        eyebrow: 'Sign-in',
        title: 'How will they sign in?',
        invite: 'Setup link',
        inviteDesc:
          'They choose their own password. The link works for 7 days.',
        password: 'Set a password now',
        passwordDesc:
          'The account works right away — you give them the password.',
        alsoEmail: 'Also email it to them',
        generate: 'Generate',
        generateHint: 'Type a password, or generate a strong one.',
        mustChange: 'Ask them to change it at first sign-in',
        mustChangeHint:
          'Recommended — you know this password, so they should replace it.',
      },
      errors: {
        usernameOrEmail: 'Enter a username, an email, or both.',
        usernameFormat:
          'Use 3–32 characters — a–z, 0–9, dots, dashes or underscores — starting and ending with a letter or number.',
        usernameTaken: 'This username is already taken.',
        emailTaken: 'This email already belongs to another account.',
        accountExists:
          'This email already has a NAFRI account — send a setup link instead, so they keep their own password.',
        usernameMismatch:
          "This email's account has a different username — leave Username empty to add them.",
        pending:
          "This person hasn't accepted their invite yet — re-send the invite instead.",
      },
      refusal: {
        self: 'Manage your own sign-in details in My Account.',
        owner: "Only the owner can change the owner's sign-in details.",
        platformStaff: 'This account is managed by NAFRI staff.',
        otherOrg:
          'This person also belongs to another organization, so they manage their own sign-in details.',
        peerAdmin:
          'Only the owner can change the sign-in details of someone who manages users.',
        generic: "You can't change this person's sign-in details.",
      },
      success: {
        title: '{{name}} has been added',
        inviteDesc:
          'Share the setup link so they can choose a password. It works until {{date}}.',
        passwordDesc:
          'Their account is ready. Share these sign-in details with them.',
        password: 'Password',
        setupLink: 'Setup link',
        copy: 'Copy',
        copied: '{{label}} copied',
        copyDetails: 'Copy sign-in details',
        detailsCopied: 'Sign-in details copied',
        passwordOnce: 'This password is shown only once — copy it now.',
        mustChangeNote:
          "They'll be asked to choose their own at first sign-in.",
        notEmailed: 'Nothing was emailed — share the link with them yourself.',
      },
      details: {
        username: 'Username: {{value}}',
        email: 'Email: {{value}}',
        password: 'Password: {{value}}',
        setupLink: 'Set up your account: {{value}}',
        signInAt: 'Sign in at: {{value}}',
        changeNote:
          "You'll be asked to choose your own password when you first sign in.",
      },
      actions: {
        copyUsername: 'Copy username',
        copyResetLink: 'Copy reset link',
        setPassword: 'Set password',
      },
      toast: {
        usernameCopied: 'Username copied',
        resetEmailed: 'Reset link emailed',
        resetLinkCopied: 'Reset link copied — share it with them',
      },
      reset: {
        emailedTitle: 'Reset link emailed',
        emailOnly:
          "A reset link was emailed to {{email}}. For their security it goes only to their inbox, so it isn't shown here.",
        linkOnly:
          '{{name}} has no email, so share this link with them directly.',
      },
      setPassword: {
        title: 'Set password',
        description: 'Choose a new password for {{name}}.',
        signOutNote: 'Saving signs {{name}} out on every device.',
        confirm: 'Set password',
        failed: "Couldn't set the password.",
        doneTitle: 'Password set',
        doneDescription:
          '{{name}} has been signed out everywhere. Share the new password with them.',
      },
      contact: {
        noEmailHint: "Without an email they can't reset their own password.",
      },
    },
  },
}

export type UsersSignInI18nBundle = typeof en
