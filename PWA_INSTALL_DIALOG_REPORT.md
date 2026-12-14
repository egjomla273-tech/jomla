# PWA Install Dialog — Implementation Report

## Summary

Replaced the previous install button stub with a complete installation experience for the existing Next.js 16 App Router storefront. The implementation reuses the current Radix dialog, button, icon, Tailwind design-token, and RTL infrastructure. No new dependencies were added.

## Created files

| File | Purpose |
|---|---|
| `src/components/pwa/install-provider.tsx` | Installation state machine: `beforeinstallprompt`, `appinstalled`, display-mode changes, dismissal state, automatic timing, manual dialog control. |
| `src/components/pwa/install-dialog.tsx` | Responsive RTL/LTR, light/dark branded install dialog with Android/native prompt flow and the dedicated iOS Safari guide. |
| `src/lib/pwa.test.ts` | Unit tests for iOS/iPadOS detection, platform resolution, display-mode detection, and dismissal cooldown. |
| `PWA_INSTALL_DIALOG_REPORT.md` | This report. |

## Modified files

| File | Change |
|---|---|
| `src/lib/pwa.ts` | Rewrote detection and storage helpers; added typed `BeforeInstallPromptEvent`, iOS/iPadOS Safari detection, safe localStorage helpers, dismissal cooldown, benefits/steps constants, and an early-capture global type. Existing service-worker cache helpers were preserved. |
| `src/components/pwa/InstallButton.tsx` | Repurposed as the manual install trigger for the mobile menu and footer. It only renders when installation is actually available. |
| `src/app/layout.tsx` | Wrapped the app in `PwaInstallProvider`, mounted `InstallDialog`, and added a `next/script` `beforeInteractive` capture for early `beforeinstallprompt` events. Existing service-worker registration was left intact. |
| `src/components/layout/mobile-nav.tsx` | Added “ثبّت التطبيق” to the existing mobile menu. |
| `src/components/layout/site-footer.tsx` | Added a footer “تثبيت التطبيق” access point for desktop visitors. |
| `src/app/globals.css` | Added subtle mobile bottom-sheet entrance/exit keyframes. Existing reduced-motion rules automatically suppress them. |
| `package.json` | Added the PWA unit test file to `npm test`. |

## Installation flow

### Android / Chromium desktop

1. An inline `beforeInteractive` script listens for `beforeinstallprompt` before React hydrates and stores the event; the inline listener calls `preventDefault()`.
2. `PwaInstallProvider` reads the captured event (or a later event) and enables the install CTA.
3. The dialog opens only after at least 25 seconds on the page **and** a real user interaction, or manually from the mobile menu/footer.
4. “تثبيت التطبيق” calls `promptEvent.prompt()` once and reads `userChoice`.
5. `accepted` closes the dialog, persists the installed flag, and hides all install CTAs. `dismissed` closes the dialog and persists the dismissal. `appinstalled` and standalone display-mode changes also update state.
6. A stale installed flag is cleared if Chromium fires `beforeinstallprompt` again (for example after an uninstall).

### iOS / iPadOS Safari

1. iPadOS desktop user agents are detected with `Macintosh`/`MacIntel` plus `maxTouchPoints > 1`.
2. Only Safari is treated as manually installable. Chrome, Firefox, Edge, and in-app web views on iOS are excluded.
3. The dialog shows the three Arabic steps with Share, Add to Home Screen, and Add icons.
4. The primary action closes the guide; no native prompt is attempted.

### Display / dismissal rules

- No prompt on page load.
- Automatic prompt requires 25 seconds plus an interaction.
- No automatic prompt on `/admin` or `/checkout`.
- “ربما لاحقًا”, the close button, Escape, and overlay dismissal persist a 30-day cooldown in `localStorage`.
- Manual access remains available in the mobile menu and footer even during the cooldown.
- Unsupported browsers and already-installed/standalone sessions render no install trigger.

## Verification results

| Check | Result |
|---|---|
| `npm test` | **92/92 passed**, including 10 new PWA tests |
| `npx tsc --noEmit` | **Passed** |
| `npm run lint` | **0 errors**; 1 pre-existing warning in `checkout-view.tsx` |
| `npm run build` | **Passed** (Next.js 16.5.1 production build) |
| Lighthouse with dialog open | Accessibility **100**, Best Practices **100**, SEO **100** |
| Browser flow (Chromium, simulated `beforeinstallprompt`) | CTA appeared, dialog opened from footer and mobile menu, prompt called exactly once, accepted outcome closed the dialog and hid the CTA |
| Dismissal | `jomla.pwa.install-dismissed-at` persisted; no auto-dialog after reload + 27s; manual trigger remained |
| Automatic timing | Dialog opened after 25s + pointer interaction |
| Keyboard | Tab stayed trapped inside the dialog; Escape closed it and persisted dismissal |
| Installed state | Stored installed flag hid the trigger; a later prompt event cleared the stale flag and restored the CTA |
| RTL / LTR | RTL verified in the real layout; LTR verified by switching `dir` and confirming logical placement |
| Themes | Dark verified visually; light verified by disabling dark media rules and confirming base cream/plum palette |
| Service worker / manifest | Both files were left unchanged; existing registration and cache policy code were not modified |

## Browser limitations

- `beforeinstallprompt` is Chromium-only. Firefox and desktop Safari do not expose it, so no install CTA is shown there.
- iOS Safari is the only iOS browser with manual Add to Home Screen support. Other iOS browsers and in-app web views intentionally receive no install UI.
- Safari cannot report whether a PWA is already installed while the user is browsing in a tab. The implementation therefore persists an installed flag after `appinstalled`/standalone launch. On iOS, uninstalling the app may require clearing site data to see the guide again.
- The 30-day dismissal is a product choice; changing `INSTALL_DISMISS_COOLDOWN_MS` in `src/lib/pwa.ts` changes it.
- If `localStorage` is blocked, dismissal and installed state fall back to the current session only; the dialog still works and does not crash.
- Physical Android/iOS device installation and a real Safari guide session were not available in this environment. Native prompt behavior was exercised with the standard event contract; the iOS detection and guide markup are covered by unit tests and code review.
