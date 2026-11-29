# CivicPrep local review

Prepared November 28–29, 2026. Local branch: `codex/civics-2026-review` (uncommitted changes). No push, deployment, external contact or social post.

## Audit and resulting behavior

The previous entry point described only the 100-question/10-question test, localized some answers to Weehawken, and presented simulation as multiple choice with backward navigation. Practice returned home after a single answer. Progress lived in server memory. The documented preview port was 5000 although the server used 3000. The mobile navigation had light text on a light background. The page also loaded an unrelated icon and Replit banner from third-party hosts and prevented zoom beyond the initial scale.

The revised entry point supports both official banks, filing-period selection, the correct special banks, continuous oral recall, focused missed/topic review, simulation stopping rules and challenge coverage. Progress is saved in the browser after every mark; simulations are explicitly self-assessed. Source links replace placeholder footer/social links. Touch targets are at least 44px for primary controls; text remains zoomable; question headings receive focus; a skip link is available; dark and light themes are supported. Layout uses navy ink, blue actions, white study surfaces and quiet topic text, with one focused recall card per question.

The older source modules are retained for review. They are not mounted in the app, and `/api/*` returns 410 rather than offering outdated answers/scoring. Baseline TypeScript issues in those modules were corrected so the repository-wide check passes. The browser-storage migration is an intentional product change for owner review; no earlier progress was deleted or imported.

## Verified USCIS primary evidence

Downloads succeeded directly from USCIS using the local environment. The web fetch tool returned 403 for these same URLs; the implementation relies on the directly downloaded USCIS documents, not third-party summaries.

| Source | Verified behavior | Source date |
| --- | --- | --- |
| [USCIS Test Updates](https://www.uscis.gov/citizenship/testupdates) | Before October 20, 2025 → 2008; on/after → 2025. Interview-day officials. National answer updates and location-dependent guidance. | Page displays September 18, 2025; retrieved November 28, 2026. |
| [USCIS Policy Manual, Vol. 12, Part E, Chapter 2](https://www.uscis.gov/policy-manual/volume-12-part-e-chapter-2) | Oral testing; standard pass/fail thresholds and stopping rules; age/residency eligibility at filing; special bank and English exceptions. | Retrieval November 28, 2026; source snapshot retained. |
| [2008 bank PDF](https://www.uscis.gov/sites/default/files/document/questions-and-answers/100q.pdf) | All 100 questions, alternatives and the 20 marked special questions. | PDF revision 01/19. |
| [2025 bank PDF](https://www.uscis.gov/sites/default/files/document/questions-and-answers/2025-Civics-Test-128-Questions-and-Answers.pdf) | All 128 questions, alternatives and the 20 marked special questions. | M-1778 (09/25). |

The source PDFs and extracted text are in `docs/sources/`; SHA-256 hashes are in `docs/source-manifest.json`. PDF import checks consecutive original numbering, nonempty answers and exactly 20 special questions per bank. The national-answer override is explicit in the importer and must be re-reviewed when refreshing sources.

| Track | Question bank | Maximum asked | Pass | Stop for incorrect answers |
| --- | --- | --- | --- | --- |
| 2008 standard | 100 | 10 | 6 | 5 |
| 2025 standard | 128 | 20 | 12 | 9 |
| Either version, 65/20 | Its own 20 marked questions | 10 | 6 | 5 |

65/20 requires age 65 or older and at least 20 years as an LPR at filing. It is separate from the 50/20 and 55/15 English exceptions. Interpreter and medical-disability exception eligibility are referred to USCIS rather than inferred by the app. English reading, writing and speaking are outside this practice flow.

### Answers that change

National snapshots checked against USCIS Test Updates: Donald J. Trump (President), JD Vance (Vice President), Mike Johnson (Speaker), John Roberts (Chief Justice); also nine justices and Republican Party in the 2008 bank. The app displays a November 28, 2026 check date on affected answers and asks learners to verify again before their interview. The source page's own displayed update date is also disclosed.

Local questions retain USCIS's “Answers will vary” guidance and territory/D.C. exceptions. No local official is guessed or selected from an NJ default. The official [House lookup](https://www.house.gov/representatives/find-your-representative), [Senate](https://www.senate.gov/senators/) and [USA.gov state/territory directory](https://www.usa.gov/states-and-territories) are linked. No learner street address is requested, stored or submitted. Self-marking a local answer requires the learner to confirm it; unconfirmed answers are directed to “Need more practice.”

## Validation

The app was exercised through `npm run dev` at `http://localhost:3000`, the repository's actual entry point. Browser automation used installed Google Chrome with isolated test storage.

- Domain tests: both complete banks, distinct IDs, correct marked bank counts, filing cutoff on both sides, invalid dates, national/local separation, adaptive missed/unseen ordering, and every reachable correct/incorrect sequence up to the stopping point for all four tracks.
- Browser tests: all eight version/special/pass-fail combinations, answer concealment and reveal, continuous practice, missed-question review, persistence after reload, full 128-question challenge with no repetition and an 8-question final round, track isolation, direct simulation link, retired API response, zero study API submissions, and no browser runtime errors in the primary flow.
- Layout checks: 390×844 and 320×740 mobile viewports without horizontal overflow, 1440×1000 desktop, dark theme, zoom-friendly viewport, focused headings and keyboard skip link. Screenshots retained locally in `.review/`.
- Automated accessibility: axe checks cover mobile home, a local-answer recall card, dark home and sources. These supplement, and do not replace, manual assistive-technology testing.
- Final results: **10 domain tests passed; 12 browser tests passed**. `npm run check`, `npm run build` and `git diff --check` passed. The production build was also launched locally on port 3001 and its mobile practice/reveal flow passed a browser smoke test; that extra server was then stopped. The dev preview remains on port 3000.
- Required commands: `npm test`, `npm run check`, `npm run build`, `npm run test:browser`.

## Limits and release approval

No production domain or deployment configuration could be verified from repository contents. The only verified remote is `https://github.com/joseprendergast/CivicPrep.git`. The local preview is `http://localhost:3000`; civicprep.com is not attributed to this project.

Not verified: real iOS Safari/Android behavior, screen reader announcements on devices, actual voice playback quality across installed voices, learner comprehension, English test preparation, and whether the author's earlier pilot/portfolio outcome claims can be substantiated. Those outcome claims are not repeated in the revised UI or README. No guarantees of passing are made.

The owner should approve the experience and browser-storage migration, confirm a controlled deployment target and public URL, decide the software license (MIT metadata without an accompanying LICENSE file), and authorize public release separately. Before release, refresh USCIS sources and officials, run device/assistive-technology and learner checks, and review the captured data. Hosting on a public interface requires explicit host configuration; local hosting defaults to loopback. No action is pending on an approval card or blocked by auto-review.

## Superseding online release scope — November 29, 2026

The owner subsequently authorized public deployment from the same repository and clarified that this is online-only. All experimental installation, manifest, service-worker and offline-build work was removed before commit. Browser installation and offline caching are not features of the released app.

The app now has ZIP-first suggestions and an explicit selector for every state, D.C. and five territories. All 50 states have verified statewide data. Senate data comes from the official XML roster; capital names were transcribed and visually checked against USCIS study-guide page 41 (captured map retained); governors come from official USA.gov government-directory pages. County lists use Census 2025. The Northern Mariana Islands governor conflicts across government/association directories, and the Virgin Islands source could not be verified; neither is guessed. County data is absent for AS, GU, MP and VI in this file. Detailed evidence is in `location-manifest.json`.

ZIP suggestions cover 33,774 Census 2020 ZCTAs. They are dated geographic approximations, not a current USPS list. Multi-state areas, including 02861, do not auto-select a state. All suggestions must be confirmed against the learner's home. No district is inferred; exact-address lookup happens on the official House site only. No street address is collected or transmitted. State/county/ZIP preferences remain local. Question-bank selection still follows only filing date.

Hosting discovery confirmed no repository homepage, GitHub Pages configuration, deployment records or hosting manifest. The authorized new hosting target is GitHub Pages in `joseprendergast/CivicPrep`, without changing its existing public visibility. Source changes are on `codex/civics-2026-review`; the static deployment branch is `gh-pages`. Live proof will be reported after verification. Earlier statements in this historical report about no publication authorization are superseded by this section.

Final online release QA: 10 domain tests and 17 browser tests passed, alongside TypeScript and production build checks. ZIP tests include 77002 (TX), 07086 (NJ), 02861 (cross-state) and 00000 (not covered). No installer code or service worker is included.

## Territory governor correction — November 29, 2026

Direct territorial government evidence now resolves the two earlier governor gaps: CNMI David M. Apatang and USVI Albert Bryan Jr. Names, official lookup URLs and verification dates are recorded in `territory-governor-overrides.json`, applied by the reproducible importer, and reflected in the location manifest. The CNMI licensing board names Apatang in its December 2, 2026 meeting notice. The USVI governor biography identifies Bryan. Neither page displays a publication date, so the record distinguishes retrieval date from dated events.

Refresh after the USVI January 4, 2027 inauguration (official November 6 holiday-leave announcement for 2026–2027) and CNMI January 11, 2027 transition (Commonwealth Election Commission 2026 candidates' pamphlet, PDF page 7). These are refresh checkpoints; no successor is guessed. County coverage gaps remain unchanged. Both territories are tested through the location selector and governor-answer reveal for each USCIS bank.
