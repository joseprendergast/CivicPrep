# Location-aware civics answers
CivicPrep starts with state and county. House districts can split counties or ZIP areas, so the learner confirms a district (or uses the official House address lookup) before the app shows a representative. Exact addresses are never entered or stored in CivicPrep. ZIP is a state hint, not a district lookup. State and county choices stay in this browser.

- District options: [Census 119th district-to-county relationship data](https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd11920_county20_natl.txt). County menus use the existing Census gazetteer. When an equivalent is not in the relationship snapshot, the app offers the state district list and asks the learner to verify.
- House names: [Clerk's public member XML](https://clerk.house.gov/xml/lists/MemberData.xml), published December 3, 2026. Names without a verified seated member are not substituted.
- At the change of Congress (January 3, 2027, noon Eastern), this app stops offering answers from its 119th Congress House snapshot and links to the official lookup. Refresh both the county relationship and member roster before publishing post-turnover names. Do not change the date without refreshing the dataset.
- [USCIS test updates](https://www.uscis.gov/citizenship/testupdates): study the person in office on the day of the interview.

Regenerate this version with `python3 scripts/import-districts.py /path/to/county-file /path/to/MemberData.xml`. The import checks that the data covers all 50 states and 435 voting districts and validates two known split counties.
