"""Build snapshots from Senate, Census, USCIS and USA.gov. No learner data."""
from pathlib import Path
import json,re,html,xml.etree.ElementTree as ET,zipfile,csv,io,subprocess,concurrent.futures,hashlib
root=Path(__file__).resolve().parents[1]; cache=root/'.review/location';cache.mkdir(parents=True,exist_ok=True)
rows='''AL|Alabama|Montgomery
AK|Alaska|Juneau
AZ|Arizona|Phoenix
AR|Arkansas|Little Rock
CA|California|Sacramento
CO|Colorado|Denver
CT|Connecticut|Hartford
DE|Delaware|Dover
FL|Florida|Tallahassee
GA|Georgia|Atlanta
HI|Hawaii|Honolulu
ID|Idaho|Boise
IL|Illinois|Springfield
IN|Indiana|Indianapolis
IA|Iowa|Des Moines
KS|Kansas|Topeka
KY|Kentucky|Frankfort
LA|Louisiana|Baton Rouge
ME|Maine|Augusta
MD|Maryland|Annapolis
MA|Massachusetts|Boston
MI|Michigan|Lansing
MN|Minnesota|St. Paul
MS|Mississippi|Jackson
MO|Missouri|Jefferson City
MT|Montana|Helena
NE|Nebraska|Lincoln
NV|Nevada|Carson City
NH|New Hampshire|Concord
NJ|New Jersey|Trenton
NM|New Mexico|Santa Fe
NY|New York|Albany
NC|North Carolina|Raleigh
ND|North Dakota|Bismarck
OH|Ohio|Columbus
OK|Oklahoma|Oklahoma City
OR|Oregon|Salem
PA|Pennsylvania|Harrisburg
RI|Rhode Island|Providence
SC|South Carolina|Columbia
SD|South Dakota|Pierre
TN|Tennessee|Nashville
TX|Texas|Austin
UT|Utah|Salt Lake City
VT|Vermont|Montpelier
VA|Virginia|Richmond
WA|Washington|Olympia
WV|West Virginia|Charleston
WI|Wisconsin|Madison
WY|Wyoming|Cheyenne
DC|District of Columbia|
AS|American Samoa|Fagatogo
GU|Guam|Hagåtña
MP|Northern Mariana Islands|Saipan
PR|Puerto Rico|San Juan
VI|U.S. Virgin Islands|Charlotte Amalie'''
senators=ET.parse(cache/'senators.xml').getroot()
county=csv.DictReader(io.StringIO(zipfile.ZipFile(cache/'counties.zip').read('2025_Gaz_counties_national.txt').decode('utf-8-sig')),delimiter='|'); counties={}
for c in county:counties.setdefault(c['USPS'],[]).append(c['NAME'])
map_url='https://www.uscis.gov/sites/default/files/document/brochures/USCIS-2025-Civics-Test-Study-Guide.pdf#page=41'
def make(row):
 code,name,capital=row.split('|');slug=name.lower().replace('u.s. ','').replace(' ','-');url='https://www.usa.gov/states/'+slug
 path=cache/(code+'.html')
 if not path.exists():subprocess.run(['curl','-fsSL','--max-time','20',url,'-o',str(path)],capture_output=True)
 raw=path.read_text() if path.exists() else ''
 m=re.search(r'field--name-field-governor\s[^>]*>\s*<a href="([^"]+)"[^>]*>(.*?)</a>',raw,re.S)
 governor=html.unescape(re.sub('<[^>]+>','',m[2])).removeprefix('Contact ').removeprefix('Governor ').strip() if m else None
 if code=='DC':governor=None
 # Reviewed official-territory evidence supersedes stale/missing USA.gov entries.
 override=json.loads((root/'docs/territory-governor-overrides.json').read_text()).get(code)
 if override: governor=override['governor'];url=override['governorSource'];raw=raw or 'verified territory override'
 return {'code':code,'name':name,'capital':capital or None,'capitalSource':map_url,'governor':governor,'governorSource':url if raw else 'https://www.usa.gov/states-and-territories','governorWebsite':override['governorWebsite'] if override else html.unescape(m[1]) if m else None,'senators':[{'name':(m.findtext('first_name')+' '+m.findtext('last_name')).strip(),'url':m.findtext('website')} for m in senators.findall('member') if m.findtext('state')==code], 'counties':sorted(counties.get(code,[])),'kind':'state' if code not in ['DC','AS','GU','MP','PR','VI'] else 'district' if code=='DC' else 'territory'}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool: result=list(pool.map(make,rows.splitlines()))
assert len(result)==56
assert sum(len(r['senators']) for r in result)==100
assert all(len(r['senators'])==2 for r in result if r['kind']=='state')
assert all(r['counties'] for r in result if r['kind']=='state')
(root/'client/src/data/locations.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
# Retain source data without contact addresses or page boilerplate.
out=root/'docs/sources/locations';out.mkdir(exist_ok=True)
(out/'capital-map.png').write_bytes((cache/'capitals.png').read_bytes())
(out/'counties.zip').write_bytes((cache/'counties.zip').read_bytes())
manifest={'checked':'2026-11-29','capitalSource':map_url,'senatorsSource':'https://www.senate.gov/general/contact_information/senators_cfm.xml','countySource':'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_counties_national.zip','jurisdictions':len(result),'senators':100,'counties':sum(len(r['counties']) for r in result),'missingGovernors':[r['code'] for r in result if r['kind']!='district' and not r['governor']],'verifiedGovernorOverrides':json.loads((root/'docs/territory-governor-overrides.json').read_text()),'countyGaps':[r['code'] for r in result if not r['counties']],'governmentDirectoryEvidence':[]}
for r in result:
 p=cache/(r['code']+'.html');raw=p.read_text() if p.exists() else '';m=re.search(r'<span[^>]*field--name-field-governor\s[^>]*>.*?</span>',raw,re.S)
 override=manifest['verifiedGovernorOverrides'].get(r['code'])
 manifest['governmentDirectoryEvidence'].append({'code':r['code'],'url':r['governorSource'],'sourceFragment':override['sourceExcerpt'] if override else m[0] if m else None,'sha256':None if override else hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else None})
(root/'docs/location-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print({k:v for k,v in manifest.items() if k!='governmentDirectoryEvidence'})
