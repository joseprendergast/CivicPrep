"""Build a 119th Congress county/district and House roster snapshot.

Use the official sources listed below; pass Census and Clerk files explicitly.
No learner information is used.
"""
import argparse, csv, json, re
from pathlib import Path
from xml.etree import ElementTree

COUNTY_SOURCE = "https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd11920_county20_natl.txt"
HOUSE_SOURCE = "https://clerk.house.gov/xml/lists/MemberData.xml"
STATE_FIPS = dict(zip(
    "01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56 60 66 69 72 78".split(),
    "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI".split(),
))
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("county_file", type=Path)
parser.add_argument("house_file", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
data = root / "client/src/data"
locations = {s["code"]: s for s in json.loads((data / "locations.json").read_text())}
raw_house = ElementTree.parse(args.house_file).getroot()
assert raw_house.findtext("title-info/congress-num") == "119"
members = {}
for member in raw_house.findall("members/member"):
    district = member.findtext("statedistrict", "").strip()
    name = member.findtext("member-info/official-name", "").strip()
    official_id = member.findtext("member-info/bioguideID", "").strip()
    if not re.fullmatch(r"[A-Z]{2}\d{2}", district):
        continue
    if district[:2] not in locations:
        continue
    if not name or not re.fullmatch(r"[A-Z]\d{6}", official_id):
        continue  # A vacant seat has no study answer; fall back to the official lookup.
    assert district not in members
    members[district] = name
districts = {}
counties = {}
with args.county_file.open(encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f, delimiter="|"):
        district = row["GEOID_CD119_20"]
        county_id = row["GEOID_COUNTY_20"]
        if len(district) != 4 or len(county_id) != 5 or district[2:] == "ZZ":
            continue
        state = STATE_FIPS[county_id[:2]]
        if locations[state]["kind"] != "state":
            continue
        assert district[:2] == county_id[:2]
        number = district[2:]
        districts.setdefault(state, set()).add(number)
        county = row["NAMELSAD_COUNTY_20"]
        if county in locations[state]["counties"] and int(row["AREALAND_PART"] or 0) > 0:
            counties.setdefault(state, {}).setdefault(county, set()).add(number)
assert len(districts) == 50
assert sum(map(len, districts.values())) == 435
assert len([d for d in members if locations[d[:2]]["kind"] == "state"]) >= 425
assert counties["NJ"]["Hudson County"] == {"08", "09", "10"}
assert counties["FL"]["Miami-Dade County"] == {"24", "26", "27", "28"}
result = {
    "congress": 119,
    "housePublished": raw_house.attrib["publish-date"],
    "expiresAt": "2027-01-03T17:00:00Z",
    "countySource": COUNTY_SOURCE,
    "houseSource": HOUSE_SOURCE,
    "states": {s: sorted(numbers) for s, numbers in districts.items()},
    "counties": {s: {c: sorted(numbers) for c, numbers in values.items()} for s, values in counties.items()},
    "members": members,
}
(data / "congressional-districts.json").write_text(json.dumps(result, ensure_ascii=False, sort_keys=True, separators=(",", ":"))+"\n")
