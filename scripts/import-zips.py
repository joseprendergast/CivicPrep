"""Derive state suggestions, never districts, from official 2020 Census ZCTAs.
Download the URLs in docs/ZIP_SOURCES.json into .review/location first.
"""
from pathlib import Path
import json,csv,zipfile,io,collections,hashlib
root=Path(__file__).resolve().parents[1];cache=root/'.review/location'
county=csv.DictReader(io.StringIO(zipfile.ZipFile(cache/'counties.zip').read('2025_Gaz_counties_national.txt').decode('utf-8-sig')),delimiter='|')
fips={r['GEOID'][:2]:r['USPS'] for r in county};z=collections.defaultdict(set)
for r in csv.DictReader(open(cache/'zcta.txt',encoding='utf-8-sig'),delimiter='|'):
 code=r['GEOID_ZCTA5_20'];state=fips.get(r['GEOID_COUNTY_20'][:2])
 if code and state:z[code].add(state)
(root/'client/src/data/zip-states.json').write_text(json.dumps({k:sorted(v) for k,v in sorted(z.items())},separators=(',',':'))+'\n')
(root/'docs/ZIP_SOURCES.json').write_text(json.dumps({'source':'https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt','checked':'2026-11-29','vintage':'2020 Census ZCTA boundaries; not a USPS deliverable ZIP directory','sourceSha256':hashlib.sha256((cache/'zcta.txt').read_bytes()).hexdigest(),'areas':len(z),'multiStateAreas':sum(len(v)>1 for v in z.values()),'districtsInferred':False},indent=2)+'\n')
