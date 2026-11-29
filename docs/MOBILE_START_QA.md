# Mobile start-flow correction — November 29, 2026

## Confirmed before behavior

Isolated Playwright WebKit contexts used the iPhone 13 device profile and the real branded entry `https://joseprendergast.com/civictest`. It returned HTTP 302 to `https://joseprendergast.github.io/CivicPrep/`. No portfolio change was made.

On the released `01a885b` application, fresh visits had New test disabled because no filing-period version was saved. The filing choices were about 1,488 CSS pixels down the page, after the verbose location panel, versus an observed visual viewport height of 664. Stats was enabled but its scroll target did not exist before version selection. Returning state with a valid saved version reached a question through an actual touch tap. The New test target was 56×44 pixels and unobstructed at its center; there were no browser runtime errors. Blocked storage recreated the fresh-state dead end, with choices even farther down due to notices.

This establishes a disabled/setup-discoverability bug, not evidence that WebKit was intercepting taps. It does not establish the exact iOS version, private-browsing policy or embedded webview behavior on Jose's physical device. The evidence is retained locally in `.review/ios-before.json` and screenshots.

## Bounded change

New test is enabled for every visitor. With a saved valid version, it starts immediately. Otherwise it opens home, announces what is needed, scrolls to filing-date setup and focuses the first choice. Stats and Review also guide fresh users instead of targeting missing content. A prominent Start test button sits directly below the filing choices. The welcome copy is shorter and optional local-answer details are collapsed below the primary action. Location can be skipped to begin the general bank; the official location guidance remains available for affected questions.

Filing date still determines the bank. Both question banks, local answer data, scoring, progress persistence, source URLs and the existing skip-link correction are unchanged. There is no new installation flow or address collection. No main, visibility, portfolio or LinkedIn changes are included.

## Validation and limits

- 10 domain tests and TypeScript passed.
- All 29 Chrome browser tests passed, including mobile touch, existing accessibility, both test tracks/special tracks, nationwide location and skip-link regressions.
- Five production-base iPhone WebKit tests passed: fresh 2008 and 2025 touch setup without location, returning state, blocked storage, and fresh Stats/Review guidance. Tests tap New test, complete setup, reach question one, reveal/self-mark, reach question two and open Stats. The build runs at the real `/CivicPrep/` base with hash routing.
- Production build and diff checks passed. The only application edits are startup behavior, copy hierarchy and layout; dataset files have no diff.

Commands: `npm test`, `npm run check`, `npm run test:browser` with `npm run dev` active, and `npx playwright test --config playwright.mobile.config.ts` (builds and starts its own production-base preview).

Playwright WebKit is Safari-engine testing with iPhone touch/viewport emulation, not a physical iPhone. Real iOS Safari chrome, native select-picker interaction, VoiceOver and the user's exact private/embedded browser environment are not fully verified. Storage denial was simulated explicitly. The real branded redirect and anonymous live touch flow are checked again after deployment; public build metadata and asset bytes identify the release.
