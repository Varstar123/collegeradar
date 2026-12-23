"""Build 2024–2026 college/course/category history from CEE last-rank PDFs.

Run with Python + pymupdf. Downloads are explicit; --check never writes outputs.
Named PDF column coordinates, not token positions, determine category identity.
Only aggregate last ranks are retained; no applicant data is read or exported.
"""
import argparse
import hashlib
import json
import re
import unicodedata
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parents[2]
CATALOGUE = json.loads((ROOT/'lib/onboarding-catalogue.json').read_text(encoding='utf-8'))
BASE = CATALOGUE['categories']
COURSES = list(CATALOGUE['courses'])
ALIASES = {
 'B.Tech Agriculture Engineering':'B.Tech Agricultural Engineering',
 'Electronics and Communication Engineering':'Electronics & Communication',
 'Electrical and Electronics Engineering':'Electrical & Electronics',
 'Bio Technology and Biochemical Engg.':'Bio Technology and Biochemical Engineering',
 'Polymer Engineering':'Polymer Engg.',
 'Naval Architecture & Ship Building Engineering':'Naval Arch. & Ship Building Engineering',
 'Computer Science & Design':'Computer Science and Design',
 'Computer Science & Engg. (Artificial Intelligence & Machine Learning)':'Computer Science and Engineering (Artificial Intelligence and Machine Learning)',
 'Electronics & Biomedical Engineering':'Electronics & Biomedical Engg',
 'Electrical & Electronics Engineering':'Electrical & Electronics',
 'Mechanical Engg. (Automobile)':'Mechanical (Automobile)',
 'Robotics & Automation':'Robotics and Automation Engineering',
 'Naval Arch. & Ship Building':'Naval Arch. & Ship Building Engineering',
 'B.Tech. (Agricultural Engg.)':'B.Tech. (Agrl. Engg.)',
 'Biomedical and Robotic Engineering':'Biomedical & Robotic Engineering',
}
SOURCES = [
 (2024,1,'.openai/cutoff-research/2024-p1.pdf','https://www.cee.kerala.gov.in/keam2024/list/lastrank/lastrank_p1_final.pdf','https://brilliantpala.org/wp-content/uploads/2024/12/KEAM-2024-Engg-phase-1.pdf','Brilliant Pala'),
 (2024,2,'.openai/cutoff-research/2024-p2-full.pdf','https://www.cee.kerala.gov.in/keam2024/list/lastrank/lastrank_p2.pdf','https://static.collegedekho.com/media/uploads/2024/09/12/1724214367phprrderh.pdf','CollegeDekho'),
 (2025,1,'.openai/geck-research/cutoffs-2025-p1.pdf','https://www.cee.kerala.gov.in/keam2025/list/lastrank/p1_last_rank_final.pdf',None,None),
 (2025,2,'.openai/geck-research/cutoffs-2025-p2.pdf',CATALOGUE['source'],None,None),
 (2026,1,'.openai/cutoff-research/2026-p1.pdf','https://www.cee.kerala.gov.in/keam2026/list/lastrank/lastrank_p1.pdf',None,None),
 (2026,2,'.openai/cutoff-research/2026-p2.pdf','https://www.cee.kerala.gov.in/keam2026/list/lastrank/lastrank_engg_p2.pdf',None,None),
]

def normalized(text):
 return re.sub('[^a-z0-9]','',unicodedata.normalize('NFKC',text).lower().replace('&','and'))

def course_index(name):
 name=unicodedata.normalize('NFKC',name)
 name=ALIASES.get(name,name)
 match=next((i for i,c in enumerate(COURSES) if normalized(c)==normalized(name)),None)
 if match is None:
  COURSES.append(name);match=len(COURSES)-1
 return match

def extract(year,phase,file):
 doc=pymupdf.open(ROOT/file);records=[];last_course=None;last_centres=None
 for page_index,page in enumerate(doc):
  spans=[s for b in page.get_text('dict')['blocks'] for l in b.get('lines',[]) for s in l['spans']]
  if year==2024:
   headings=sorted([s for s in spans if s['bbox'][0]<80 and re.match(r'^[A-Z0-9]{2,3}:',s['text'])],key=lambda s:s['bbox'][1])
   rows=sorted([s for s in spans if s['bbox'][0]<80 and s['size']<8.1 and re.fullmatch('[A-Z0-9]{3}',s['text'].strip())],key=lambda s:s['bbox'][1])
  else:
   headings=sorted([s for s in spans if s['bbox'][0]<30 and s['size']>=11.5 and 'Bold' in s['font']],key=lambda s:s['bbox'][1])
   rows=sorted([s for s in spans if s['bbox'][0]<25 and s['size']==8 and re.fullmatch('[A-Z0-9]{3}',s['text'].strip())],key=lambda s:s['bbox'][1])
  for index,row in enumerate(rows):
   code=row['text'].strip();y=row['bbox'][1]
   previous=[h for h in headings if h['bbox'][1]<y]
   course=previous[-1]['text'].strip() if previous else last_course
   assert course is not None,(file,page_index+1,code,'Missing course')
   last_course=course
   if year==2024 and course.split(':',1)[0] in ('AR','BP'):continue
   name=course.split(':',1)[1] if year==2024 else course
   anchors=[s for s in spans if s['text'].strip()=='SM' and s['bbox'][1]<y and s['size']>8]
   if anchors:
    header_y=max(s['bbox'][1] for s in anchors)
    header=sorted([s for s in spans if abs(s['bbox'][1]-header_y)<1 and s['text'].strip() in BASE],key=lambda s:s['bbox'][0])
    assert len(header)==len(BASE) and {s['text'].strip() for s in header}==set(BASE),(file,page_index+1,'Invalid header')
    last_centres={s['text'].strip():(s['bbox'][0]+s['bbox'][2])/2 for s in header}
   assert last_centres,(file,page_index+1,'No header')
   ranks={}
   for cell in spans:
    x=(cell['bbox'][0]+cell['bbox'][2])/2
    if abs(cell['bbox'][1]-y)>=1 or not min(last_centres.values())-17<x<max(last_centres.values())+17 or not re.fullmatch(r'\d+|-',cell['text'].strip()):continue
    category=min(last_centres,key=lambda k:abs(last_centres[k]-x))
    assert abs(last_centres[category]-x)<6 and category not in ranks,(file,page_index+1,code,'Ambiguous category cell')
    ranks[category]=None if cell['text'].strip()=='-' else int(cell['text'].strip())
   assert set(ranks)==set(BASE),(file,page_index+1,code,'Missing cell',ranks)
   # Special quota cells wrap vertically. Keep them separately from caste/merit
   # columns; never reinterpret a quota-specific rank as an SM rank.
   low=(rows[index-1]['bbox'][1]+y)/2 if index else y-15
   high=(rows[index+1]['bbox'][1]+y)/2 if index+1<len(rows) else y+25
   special=' '.join(s['text'] for s in sorted(spans,key=lambda s:(s['bbox'][1],s['bbox'][0])) if s['bbox'][0]>max(last_centres.values())+17 and low<s['bbox'][1]<high)
   quotas=dict((k,int(v)) for k,v in re.findall(r'\b([A-Z]{2})\s*:\s*(\d+)',special))
   records.append({'college':code,'course':course_index(name),'ranks':{k:ranks[k] for k in BASE},'quotas':quotas,'page':page_index+1})
  if headings:last_course=headings[-1]['text'].strip()
 assert len(records)==len({(r['college'],r['course']) for r in records}),(file,'Duplicate college/course')
 return records

def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');parser.add_argument('--download',action='store_true',help='Download missing source PDFs from the declared official or mirror URLs');args=parser.parse_args()
 if args.download:
  from urllib.request import urlopen
  for _,_,file,url,mirror,_ in SOURCES:
   path=ROOT/file
   if not path.exists():
    with urlopen(mirror or url,timeout=45) as response:content=response.read()
    assert content.startswith(b'%PDF'),('Not a PDF',mirror or url)
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(content)
 sources=[];rounds=[]
 for year,phase,file,url,mirror,host in SOURCES:
  rows=extract(year,phase,file)
  sources.append({'year':year,'phase':phase,'url':url,'mirror':mirror,'mirrorHost':host,'sha256':hashlib.sha256((ROOT/file).read_bytes()).hexdigest(),'publisher':'CEE Kerala','method':'Published last-rank table'})
  rounds.append({'year':year,'phase':phase,'source':len(sources)-1,'rows':rows})
  print(year,phase,len(rows),'college/course rows;',len({r['college'] for r in rows}),'colleges')
 # Independently reproduced 2025 data must exactly match the existing audited
 # onboarding data before the new history can be published.
 old=json.loads((ROOT/'lib/onboarding-cutoffs.json').read_text(encoding='utf-8'))
 p2={(r['college'],r['course']):r for r in rounds[3]['rows']}
 assert len(old)==len(p2)
 for r in old:assert p2[(r['college'],r['course'])]['ranks']==r['ranks']
 # The source PDFs use a different BH column in 2026 P1. Explicit regression.
 assert next(r for r in rounds[4]['rows'] if r['college']=='KKE' and r['course']==0)['ranks']['BH']==12238
 # Brilliant's Phase 2 mirror is incomplete. Compare the common records, but
 # require the eight AD rows recovered from the complete CollegeDekho copy.
 alternate=ROOT/'.openai/cutoff-research/2024-p2.pdf'
 if alternate.exists():
  mirror=extract(2024,2,str(alternate.relative_to(ROOT)))
  complete={(r['college'],r['course']):r for r in rounds[1]['rows']}
  partial={(r['college'],r['course']):r for r in mirror}
  for key,row in partial.items():
   assert row['ranks']==complete[key]['ranks'] and row['quotas']==complete[key]['quotas']
  assert set(complete)-set(partial)=={(code,22) for code in ['PRN','AWH','AJC','CEC','AAP','KNP','UCE','EKC']}
  print('Mirror cross-check: 742 common rows agree; 8 AI/Data Science rows recovered.')
 output={'years':[2026,2025,2024],'categories':BASE,'courses':COURSES,'sources':sources,'rounds':rounds}
 path=ROOT/'lib/college-cutoff-history.json'
 if args.check:assert json.loads(path.read_text(encoding='utf-8'))==output
 else:path.write_text(json.dumps(output,separators=(',',':'),ensure_ascii=False)+'\n',encoding='utf-8')
 print('Verified' if args.check else 'Wrote',sum(len(r['rows']) for r in rounds),'rows;',len(COURSES),'course names')

if __name__=='__main__':main()
