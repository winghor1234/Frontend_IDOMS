export const en = {
  login: {
    mfa: {
      title: 'Two-step verification',
      subtitleApp: 'Enter the 6-digit code from your authenticator app.',
      subtitleRecovery: 'Enter one of your saved recovery codes.',
      recoveryPlaceholder: 'xxxxx-xxxxx',
      verify: 'Verify & sign in',
      useRecovery: 'Use a recovery code',
      useApp: 'Use authenticator app',
      back: 'Back',
      invalidCode: "That code isn't right. Please try again.",
    },
    title: 'Sign in',
    subtitle: 'Use the account the system administrator set up for you',
    identifier: 'Email or phone number',
    identifierPlaceholder: 'you@example.com or 020 5555 5555',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    togglePasswordVisibility: 'Toggle password visibility',
    showPassword: 'Show password',
    forgotPassword: 'Forgot password',
    submit: 'Sign in',
    submitting: 'Signing in…',
    rememberMe: 'Keep me signed in',
    rememberMeHint:
      "Turn this off on a shared computer — you'll be signed out when the browser closes.",
    invalidCredentials: 'Wrong email / phone number or password',
    tooManyAttempts: 'Too many attempts — please wait a minute and try again',
    networkError:
      'Could not reach the server. Check your connection and try again.',
    signInFailed: "Couldn't sign you in. Please try again.",
    errors: {
      identifierRequired: 'Enter your email or phone number',
    },
    /** Biometric sign-in — shown only when the device has a platform authenticator. */
    biometric: {
      button: 'Sign in with Face ID / Touch ID',
      signingIn: 'Waiting for your device…',
      or: 'or',
      cancelled: 'Biometric sign-in was cancelled.',
      unsupported: 'This device cannot use biometric sign-in.',
      failed: "Biometric sign-in didn't work. Use your password instead.",
    },
    /** Shown when the app bounced here because the session ended (see fetcher.ts). */
    signedOut: {
      revokedTitle: 'You were signed out',
      revokedHint:
        'This device was signed out from Active sessions. Sign in again to continue.',
      expiredTitle: 'Your session expired',
      expiredHint: 'Sign in again to pick up where you left off.',
    },
    protectedAccess: 'Protected access only',
    noAccount: 'No account yet?',
    askAdmin: 'Ask the system administrator',
    eyebrow: 'One connected workspace',
    heroTitle: 'Run every part of your business with confidence',
    heroDescription:
      'Bring your teams, access and activity together in one clear and reliable workspace.',
    featureInsights: 'Real-time business insights',
    featureOperations: 'Connected daily operations',
    featureSecurity: 'Secure role-based access',
    tagline: 'Built for better business.',
  },
  /** Design `Auth`: the aside beside the sign-in and reset boxes. */
  authFrame: {
    mark: 'O',
    org: 'Department of Environmental Inspection',
    headline: 'Every obligation, end to end, in one place',
    register: {
      title: 'Register and create obligations',
      text: 'Duplicates are checked before saving',
    },
    approve: {
      title: 'Approve and notify',
      text: 'The creator and the approver are different people',
    },
    chase: {
      title: 'Follow up and chase',
      text: 'SMS and email reminders on schedule',
    },
    close: {
      title: 'Confirm payment and issue certificates',
      text: 'Every step records who did it',
    },
  },
  /** Shared by every credential page reached from an emailed link. */
  authShared: {
    password: 'Password',
    passwordPlaceholder: 'Create a password',
    confirmPassword: 'Confirm password',
    confirmPlaceholder: 'Re-enter your password',
    togglePasswordVisibility: 'Toggle password visibility',
    capsLockOn: 'Caps Lock is on',
    passwordsMatch: 'Passwords match',
    strengthLabel: 'Password strength:',
    strength: {
      weak: 'Weak',
      fair: 'Fair',
      strong: 'Strong',
    },
    rules: {
      length: 'At least {{min}} characters',
      letter: 'Contains a letter',
      digit: 'Contains a number',
    },
    errors: {
      tooShort: 'Use at least 8 characters',
      tooLong: 'Use at most 128 characters',
      letterAndDigit: 'Include at least one letter and one number',
      confirmRequired: 'Please re-enter your password',
      mismatch: 'Passwords do not match',
    },
    backToLogin: 'Back to sign in',
  },
  acceptInvite: {
    title: 'Set up your account',
    subtitle: 'Choose a password to finish accepting your invitation.',
    name: 'Your name',
    namePlaceholder: 'How your teammates will see you',
    optional: 'Optional',
    securityNote:
      'Your password is never shared with the person who invited you',
    submit: 'Accept invite',
    success: 'Account set up — please sign in',
    yourUsername: 'Your username is {{username}}',
    missingTitle: "We couldn't find your invite",
    missingHint: 'The link is incomplete or has been opened in the wrong app.',
    expiredTitle: 'This invite has expired',
    expiredHint:
      'Invites expire after 14 days. Ask the person who invited you to send a new one.',
    failedGeneric: 'Failed to accept invite',
  },
  forgotPassword: {
    title: 'Set a new password',
    subtitle: 'The system sends a link to set the password to the account',
    identifier: 'Email or phone number',
    identifierPlaceholder: 'you@example.com or 020 5555 5555',
    submit: 'Send link',
    // Deliberately conditional — the endpoint answers the same for an unknown account, one
    // with no email and one it mailed, and this copy must not contradict that.
    sentHint:
      'If this account exists, the link is on its way and works for 30 minutes.',
    // Static, on the form and after sending alike: shown only to accounts without an email,
    // it would tell a visitor which ones exist.
    noEmailNote:
      'The link goes by email only. No email on the account? Ask the system administrator to set a new password.',
    errors: {
      required: 'Enter your email or phone number',
    },
  },
  /** The first-sign-in screen after an admin set this person's password (PasswordChangeGate). */
  passwordGate: {
    title: 'Choose a new password',
    subtitle:
      'Your account was set up with a temporary password. Choose one only you know to continue.',
    current: 'Current password',
    currentPlaceholder: 'The password you were given',
    newPassword: 'New password',
    submit: 'Save and continue',
    success: 'Password changed',
    signOut: 'Sign out',
    errors: {
      currentRequired: 'Enter the password you were given',
      currentIncorrect: 'Current password is incorrect',
      sameAsCurrent: 'Choose a password different from the one you were given',
      failed: "Couldn't change your password. Please try again.",
    },
  },
  resetPassword: {
    title: 'Set a new password',
    subtitle: 'Choose a new password for your account.',
    submit: 'Set new password',
    success: 'Password updated — please sign in',
    securityNote:
      'This link works once and stops working after you set a password',
    missingTitle: "We couldn't find your reset link",
    missingHint:
      'The link is incomplete or was opened in the wrong app. Ask an administrator for a new one.',
    expiredTitle: 'This reset link is no longer valid',
    // The "12 hours" tracks RESET_TOKEN_EXPIRE_HOURS on the backend.
    expiredHint:
      'Reset links expire after 12 hours and can only be used once. Ask an administrator to send a new one.',
    inactiveTitle: 'This account is not active',
    inactiveHint:
      'Your account has been deactivated or suspended. Contact an administrator.',
    failedGeneric: 'Could not set your new password',
  },
}

export type AuthI18nBundle = typeof en
