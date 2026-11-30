/**
 * How a device, a network and a client app are spelled.
 *
 * Shared rather than per-module because the same machine must read identically
 * wherever it appears — Activity, Sessions, anywhere provenance is shown. The BACKEND
 * also computes English labels for these (`common/utils/device-view.ts`); surfaces that
 * translate do so from the raw enum here and ignore that label.
 */
export const en = {
  shared: {
    copy: { action: 'Copy' },
  },
  device: {
    type: {
      desktop: 'Computer',
      mobile: 'Phone',
      tablet: 'Tablet',
      tv: 'TV',
      bot: 'Automated client',
      unknown: 'Unrecognised device',
    },
    network: {
      LOOPBACK: 'This device',
      PRIVATE: 'Local network',
      PUBLIC: 'Public internet',
      unknown: 'Unknown network',
    },
    loginMethod: {
      PASSWORD: 'Password',
      MFA_TOTP: 'Password + 2FA code',
      RECOVERY_CODE: 'Password + recovery code',
      INVITE: 'Invitation link',
      REGISTER: 'Sign-up',
      PLATFORM: 'Platform console',
    },
    // The `hankha-*` ids stay: sessions and audit rows recorded before the NAFRI rename still
    // carry them, and an id with no label here would render as a raw token.
    clientApp: {
      'nafri-portal': 'Admin portal',
      'hankha-vendor-portal': 'Admin portal',
      'hankha-admin-platform': 'Platform console',
    },
    field: {
      ip: 'IP address',
      browser: 'Browser',
      system: 'System',
      engine: 'Engine',
      model: 'Model',
      appVersion: 'App version',
    },
  },
}
