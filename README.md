# CivicPrep

[Use CivicPrep online](https://joseprendergast.github.io/CivicPrep/)

An independent, free **online web app** for the civics portion of the U.S. naturalization interview. Learners use the website directly in a browser. No installation, downloads or source build is needed.

## Study the right test

- **N-400 filed before October 20, 2025:** 2008 bank, 100 questions; up to 10 asked, 6 correct to pass, stop after 5 incorrect.
- **Filed on or after October 20, 2025:** 2025 bank, 128 questions; up to 20 asked, 12 correct to pass, stop after 9 incorrect.
- **65/20 special consideration:** age 65+ and at least 20 years as a lawful permanent resident at filing; 20 marked questions from the applicable bank, up to 10 asked, 6 correct required. Consult USCIS for eligibility and exceptions.

States use the same applicable USCIS bank. Only local answers change by location. Sources: [USCIS Test Updates](https://www.uscis.gov/citizenship/testupdates), [testing policy](https://www.uscis.gov/policy-manual/volume-12-part-e-chapter-2), [2008 questions](https://www.uscis.gov/sites/default/files/document/questions-and-answers/100q.pdf), [2025 questions](https://www.uscis.gov/sites/default/files/document/questions-and-answers/2025-Civics-Test-128-Questions-and-Answers.pdf). Banks rechecked November 29, 2026; identical to retained official PDFs.

## Practice

Choose your filing period and optionally enter a ZIP or select any state/territory. Practice speaking answers aloud, reveal official alternatives and mark your recall honestly. Missed questions come first; topic filters, full-bank challenges and self-assessed interview simulations support continued study. **New test**, **Stats** and **Review** are available in navigation. Dark mode, keyboard controls and mobile layouts are supported.

ZIP suggestions use **2020 Census ZIP Code Tabulation Areas**, not a current USPS ZIP directory. A single-state area suggests a state for you to confirm. Cross-state and missing areas require explicit state selection. ZIP or county never selects a congressional district. Use the [official House lookup](https://www.house.gov/representatives/find-your-representative), entering an exact address only on that official site when needed. CivicPrep collects no street addresses.

The snapshot includes all 50 states, D.C. and five territories; 100 senators; capitals verified against the USCIS study-guide map; governors from USA.gov; and 3,222 counties/equivalents from Census 2025. Northern Mariana Islands governor David M. Apatang and U.S. Virgin Islands governor Albert Bryan Jr. were verified directly against territorial government sources on November 29, 2026. Refresh these entries at the USVI January 4, 2027 inauguration and CNMI January 11, 2027 transition; see [dated evidence](docs/territory-governor-overrides.json). Four territories lack counties in this Census file. Gaps are explicit in the app. Recheck interview-day officials. See [coverage and sources](docs/location-manifest.json) and [ZIP provenance](docs/ZIP_SOURCES.json).

## Privacy and limits

Progress and optional state/county/ZIP preferences stay in this browser's local storage. They are not submitted to a backend. Clearing browser data removes them. This app is online-only; it has no service worker, offline cache or install prompts. Official source links need internet. Device read-aloud availability varies. No account is required.

Results are self-assessed practice, not a prediction of passing or legal eligibility guidance. English speaking, reading and writing requirements are separate. CivicPrep is not affiliated with USCIS.

## Development and verification

```sh
npm ci
npm run dev
```

Open **http://localhost:3000**. The Express/Vite development entry point binds to loopback. Learners do not need these commands.

```sh
npm test                 # bank integrity, filing cutoff, stopping rules, adaptive ordering
npm run check            # TypeScript
npm run build            # production build
npm run test:browser     # with dev server running; uses installed Google Chrome
```

Browser checks cover both banks and special tracks, simulation boundaries, challenge coverage, mobile widths, accessibility, location privacy, TX/NJ ZIP suggestions and ambiguous ZIP handling. Source snapshots and review evidence are under `docs/`. The original single-bank API is retired with HTTP 410; the current browser app uses the bundled verified banks.

## Hosting and contributions

The existing repository had no configured Pages site, homepage or recorded deployment. Publication uses **GitHub Pages from this same repository**, with static assets on `gh-pages` and source on `codex/civics-2026-review`. Hash routes support direct browser links under `/CivicPrep/`. No domain is registered and civicprep.com is unrelated.

See [CONTRIBUTING.md](CONTRIBUTING.md) for bug reports, dataset updates, PR checks and release instructions. A software license has not been selected; package metadata is intentionally left without an asserted MIT license. The repository's prior MIT metadata was unsupported by a LICENSE file. Public availability does not itself grant an open-source license.
