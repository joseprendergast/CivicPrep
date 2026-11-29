# Skip-link correction for release review

Scope: local patch only. No deployment, remote push, main change, visibility change or social post.

## Reproduction on the deployed entry point

Using an isolated Chrome browser at `https://joseprendergast.github.io/CivicPrep/` (source release `9d4c52a`), selected the 2025 bank, started practice, marked the first answer and reached question 2 of 128. Reverse-tabbed through the actual keyboard order to “Skip to content” and pressed Enter.

The native link changed `#/practice` to `#main`. After the hashchange and React effects settled, the study home replaced the active question and the in-memory session was cleared. Previously saved question history remained; the current question/session did not. Local reproduction evidence is in `.review/skip-live-reproduction.json` and `.review/skip-live-reproduction.png` (ignored test artifacts).

## Narrow fix

Keep the skip link's accessible text and landmark target. Prevent the link's default fragment navigation, explicitly focus the `main` landmark via a ref and `tabIndex=-1`, and scroll it into view. No URL, hash, history or session mutation is needed. Question content, scoring, datasets and session behavior are otherwise unchanged.

## Verification

`tests/skip-navigation.spec.ts` reuses the same checks for home, sources and advanced practice/simulation/challenge sessions. Tests reverse-tab to the skip link and use actual keyboard Enter. They compare the complete route, history length/state, question, progress text/value, saved study data and answer-reveal state before and after, assert main focus after two render frames, and verify scrolling within the document's permitted limits. Session tests reach question 2 before Skip and then successfully continue to question 3; they also test Skip while the official answers are revealed.

The same suite runs at the normal development entry point and against a built production preview with the real `/CivicPrep/` base and Wouter hash routing:

```sh
npm test
npm run check
npm run build
# Keep npm run dev running for the full development browser suite:
npm run test:browser
npx playwright test --config playwright.hash.config.ts
```

Final validation: **10 domain tests, 24 full browser tests and 5 production-base/hash-router tests passed**. TypeScript, production builds and diff checks passed. The browser suite used installed Chrome. The public build metadata was rechecked after testing and still identifies `9d4c52a38e22785d0e24c13921a01929774c497d`.

## Separate observation: Reveal focus

On the deployed version, focusing “Reveal official answers” and pressing Enter removes the button and leaves `document.activeElement` as `BODY`. This was readily reproduced in the same isolated browser. It is reported for separate review and deliberately not changed in this patch.

Actual screen-reader announcements and physical-device/Safari behavior were not verified. The patched behavior is tested locally; production remains on the existing release until a separately authorized deployment.
