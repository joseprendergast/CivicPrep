# Contributing to CivicPrep

[Open a GitHub issue](https://github.com/joseprendergast/CivicPrep/issues/new/choose) describing the observed behavior, expected behavior, test version and device/browser. Do not include immigration documents, names, street addresses, receipt numbers or other private learner data.

For a PR, create a branch from `codex/civics-2026-review` while the production-source PR into `main` is under review. After that merge, use the updated main branch. [Compare your branch and open a PR](https://github.com/joseprendergast/CivicPrep/compare); GitHub requires an account to submit issues and PRs. Check the [live build metadata](https://joseprendergast.github.io/CivicPrep/build.json) for the exact deployed revision; source-branch documentation commits may be newer. Do not start from the historical ZIP. Keep changes focused. Use the issue and PR templates when they are available on the default branch. Include what changed, why, screenshots for UI changes, and verification results. Do not change the question bank by state. Filing date selects the bank; location personalizes only affected answers.

Run `npm ci`, `npm test`, `npm run check`, `npm run build`, then `npm run dev` and `npm run test:browser` in another terminal. Browser tests use installed Google Chrome. For production-base iPhone-engine checks, install the test browser with `npx playwright install webkit` and run `npx playwright test --config playwright.mobile.config.ts`. These are contributor checks, not app installation instructions for learners. Verify narrow mobile layouts, keyboard access, TX and NJ, a cross-state ZIP such as 02861, and missing ZIP behavior.

Dataset changes need current primary government evidence, retrieval date, source URL and documented gaps. Preserve official numbering, all accepted alternatives and exactly 20 special questions per bank. Do not infer a House district from county or ZIP. Refresh location snapshots with `scripts/import-locations.py` and ZIP-area suggestions with `scripts/import-zips.py` after downloading the documented official source files. Inspect government directory freshness; source disagreement must remain unverified until resolved. Never include learner data or credentials in commits.

License choice remains with the owner. Discuss substantial contributions and intended reuse until a LICENSE is established; no new license is imposed by these instructions.

## Maintainer release

The online app is a static build hosted on GitHub Pages from `gh-pages`; the source repository remains `joseprendergast/CivicPrep`. A release must have explicit owner authorization. Do not register domains or change repository visibility.

After QA and a scoped source commit, build with `VITE_BASE_PATH=/CivicPrep/ npm run build`. Include `build.json` with the full source commit and branch, plus `.nojekyll`. Publish only `dist/public` to the existing `gh-pages` branch in a separate worktree; make a normal commit/push, never force-push. Verify Pages configuration, anonymous HTTP response, `build.json`, asset bytes and the real ZIP/state/test flows at the public URL before declaring success. Future updates should append commits to `gh-pages` and preserve unrelated work. The source branch can be merged into main via a reviewed PR independently of the hosting branch.
