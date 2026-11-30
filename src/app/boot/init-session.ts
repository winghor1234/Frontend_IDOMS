// Session initialization happens in AuthProvider.
// This file can hold any pre-render session setup (e.g. reading from URL params).
export function initSession() {
  // Nothing to do here yet.
  //
  // This used to stash `?invite_token=` into sessionStorage as `pending_invite_token`.
  // That was dead twice over: the backend emits `?token=` (see `buildInviteUrl`), and
  // nothing anywhere ever read the key back. The invite token is handled by the
  // `/accept-invite` route, which reads it straight off the URL.
}
