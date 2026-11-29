"""Import downloaded USCIS PDFs after pdftotext -layout; no AI-generated answers."""
import re, json, pathlib, hashlib
root=pathlib.Path(__file__).resolve().parents[1]
for version,count in [('2008',100),('2025',128)]:
 text=(root/f'docs/sources/{version}.txt').read_text()
 category=''; section=''; current=None; result=[]
 for raw in text.splitlines():
  line=raw.strip().replace('\x07','')
  if not line or re.match(r'^(-\d+-|\d+ of \d+)',line) or 'www.uscis.gov' in line or 'uscis.gov/citizenship'==line: continue
  if line.startswith('*') or line.startswith('may study just') or line.startswith('If you are 65'):
   current=None; continue
  if line in ['AMERICAN GOVERNMENT','AMERICAN HISTORY','INTEGRATED CIVICS','SYMBOLS AND HOLIDAYS']:
   category=line.title(); current=None; continue
  if re.match(r'^[ABC]: ',line): section=line[3:];current=None;continue
  m=re.match(r'^(\d+)\.\s+(.+)',line)
  if m:
   current={'number':int(m[1]),'text':m[2].replace('*','').strip(),'special': '*' in m[2], 'category':category,'section':section,'answers':[]}
   result.append(current)
  elif current:
   if line.startswith(('•','▪')): current['answers'].append(line[1:].strip())
   elif current['answers']: current['answers'][-1]+=' '+line
   else: current['text']+=' '+line.replace('*','').strip();current['special']|='*' in line
 assert [q['number'] for q in result]==list(range(1,count+1)), (version,len(result))
 assert sum(q['special'] for q in result)==20,(version,[q['number'] for q in result if q['special']])
 assert all(q['answers'] for q in result)
 updates={ '2008':{28:['Donald J. Trump','Donald Trump','Trump'],29:['JD Vance','Vance'],39:['nine (9)'],40:['John Roberts','John G. Roberts, Jr.'],46:['Republican (Party)'],47:['Mike Johnson','Johnson','James Michael Johnson (birth name)']},'2025':{30:['Mike Johnson','Johnson','James Michael Johnson (birth name)'],38:['Donald J. Trump','Donald Trump','Trump'],39:['JD Vance','Vance'],57:['John Roberts','John G. Roberts, Jr.','Roberts']}}
 local={'2008':[20,23,43,44],'2025':[23,29,61,62]}
 for q in result:
  q['id']=f"{version}:{q['number']}"; q['version']=version
  q['dynamic']=q['number'] in updates[version] or q['number'] in local[version]
  q['local']=q['number'] in local[version]
  if q['number'] in updates[version]:q['answers']=updates[version][q['number']]
 (root/f'client/src/data/{version}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print(version,len(result),'questions; special:',[q['number'] for q in result if q['special']])
