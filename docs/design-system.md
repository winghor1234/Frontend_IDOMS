# NAFRI portal — design system notes

Short record of the UI patterns the portal settled on, so the next screen copies a decision
instead of re-deriving it. The source of truth for tokens is `src/styles/globals.css`
(Tailwind 4 `@theme inline`); primitives live in `src/shared/components/ui/`.

## Cross-module rules

- **Tokens, never palette.** Status colour comes from `--success` / `--warning` / `--info` /
  `--destructive` (and their `-foreground` pairs), applied through `Badge` variants or the
  `text-success` / `text-destructive` utilities. Avoid `emerald-*` / `amber-*` / `sky-*` classes
  in `src/modules/**` — they miss the dark-mode and brand overrides. (The activity feed still
  carries a few raw palette classes for its diff highlights; move them to tokens when touching
  them.) A module keeps its colour vocabulary in one file rather than repeating class strings.
- **Eyebrows are `.text-eyebrow`.** Not a hand-rolled `text-[10px] uppercase tracking-wider`;
  helper text is `text-xs` at the smallest. Nothing under 12 px except the kit's own eyebrow.
- **`uppercase` never sits on a translated badge** — Lao and Thai have no case, so it only
  changes the Latin locales and makes the badge read like a shout.
- **Layout gating reads `useMediaQuery`** (`core/hooks/use-media-query.ts`,
  `useSyncExternalStore`, correct on the first render), not `useIsMobile` (effect-based, paints
  desktop first). Rows whose width is not a function of the viewport — the same row is 600 px
  wide on one screen and 130 px on another at the same viewport — re-flow with a
  **container query** (`@container` on the row, `@max-[30rem]:` utilities).
- **Counts that change under the user are live regions**: `role="status"` on "N results" and on
  the bulk bar's "N selected" (`shared/table/table-bulk-action-bar.tsx`).
- **Price boxes hide their steppers** (`hideSteppers` on `CurrencyInput` / `FormCurrencyInput`) —
  a ±1 step is noise on a currency amount.
- **Leaving unsaved work asks in-app, never `window.confirm`.** Every navigation guard — an
  import review with edited rows, a dirty editor form — goes through `useLeaveGuard` (or its
  import-page wrapper `useImportLeaveGuard`), which awaits `LeaveGuardProvider`'s single shared
  `LeaveGuardDialog` (`shared/components/feedback/`): Cancel is the safe, autofocused default,
  the destructive action names what it does ("Leave without saving", never "OK"), the backdrop
  and outside clicks are inert, and colour never carries the only signal — `destructive` (red)
  for discarding work vs. `warning` (amber) for a run that keeps going in the background. A tab
  close or reload still shows the browser's own `beforeunload` prompt; no custom UI can replace
  that one.
