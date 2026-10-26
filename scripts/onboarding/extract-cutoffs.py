"""Extract the official report used only by the admissions onboarding overlay."""
from pathlib import Path
import argparse,json,re,hashlib
import pymupdf
root=Path(__file__).resolve().parents[2]
source=root/'.openai/geck-research/cutoffs-2025-p2.pdf'
doc=pymupdf.open(source)
definitions=json.loads((root/'lib/keam-categories.json').read_text(encoding='utf-8'))
categories=[item['code'] for item in definitions['categories']]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check',action='store_true',help='Audit the checked-in data against the source PDF without writing files')
args=parser.parse_args()
checked_headers=0
continued_rows=0
last_centres=None
def column_centres(spans,header_y):
 header=sorted([s for s in spans if abs(s['bbox'][1]-header_y)<1 and s['text'].strip() in categories],key=lambda s:s['bbox'][0])
 assert [s['text'].strip() for s in header]==categories,'Unexpected category columns'
 return {s['text'].strip():(s['bbox'][0]+s['bbox'][2])/2 for s in header}
courses=[];colleges={};records=[];last_course=None
for page_index,page in enumerate(doc):
 spans=[s for b in page.get_text('dict')['blocks'] for line in b.get('lines',[]) for s in line['spans']]
 headings=sorted([s for s in spans if s['bbox'][0]<30 and s['size']>=11.5 and 'Bold' in s['font']],key=lambda s:s['bbox'][1])
 rows=sorted([s for s in spans if s['bbox'][0]<25 and s['size']==8 and re.fullmatch('[A-Z0-9]{3}',s['text'].strip())],key=lambda s:s['bbox'][1])
 for index,row in enumerate(rows):
  code=row['text'].strip();y=row['bbox'][1]
  previous=[h for h in headings if h['bbox'][1]<y]
  course=max(previous,key=lambda h:h['bbox'][1])['text'].strip() if previous else last_course
  assert course is not None,(page_index+1,code)
  last_course=course
  if course not in courses:courses.append(course)
  aligned=sorted([s for s in spans if abs(s['bbox'][1]-y)<1],key=lambda s:s['bbox'][0])
  # Read the actual header above this row, then bind each value to its code.
  # This deliberately avoids treating the nth numeric token as the nth category.
  anchors=[s for s in spans if s['text'].strip()=='SM' and s['size']==9 and s['bbox'][1]<y]
  if anchors:
   centres=column_centres(spans,max(s['bbox'][1] for s in anchors))
  else:
   # Some continuation pages omit the preceding table header.
   assert last_centres is not None,(page_index+1,code,'missing category header')
   centres=last_centres
   continued_rows+=1
  last_centres=centres
  bounds=(min(centres.values())-17,max(centres.values())+17)
  cells=[s for s in aligned if bounds[0]<(s['bbox'][0]+s['bbox'][2])/2<bounds[1] and re.fullmatch(r'\d+|-',s['text'].strip())]
  ranks={}
  for cell in cells:
   x=(cell['bbox'][0]+cell['bbox'][2])/2
   category=min(centres,key=lambda item:abs(centres[item]-x))
   assert abs(centres[category]-x)<5,(page_index+1,code,category,'misaligned cell')
   assert category not in ranks,(page_index+1,code,category,'duplicate cell')
   ranks[category]=None if cell['text'].strip()=='-' else int(cell['text'].strip())
  assert set(ranks)==set(categories),(page_index+1,code,'missing category cell')
  ranks={category:ranks[category] for category in categories}
  checked_headers+=1
  kind=[s for s in aligned if 195<s['bbox'][0]<233 and s['text'].strip() in ('G','N','S')]
  assert len(kind)==1,(page_index+1,code)
  lower=(rows[index-1]['bbox'][1]+y)/2 if index else y-20
  upper=(rows[index+1]['bbox'][1]+y)/2 if index+1<len(rows) else y+20
  parts=sorted([s for s in spans if lower<s['bbox'][1]<upper and 39<s['bbox'][0]<190 and s['size']==8 and s['text'].strip()],key=lambda s:(s['bbox'][1],s['bbox'][0]))
  name=' '.join(s['text'].strip() for s in parts)
  assert len(name)>10,(code,name)
  if code in colleges:assert colleges[code]['name']==name,(code,colleges[code]['name'],name)
  colleges[code]={'code':code,'name':name,'type':kind[0]['text'].strip()}
  records.append({'course':courses.index(course),'college':code,'ranks':ranks,'page':page_index+1})
 if headings:last_course=headings[-1]['text'].strip()
 page_headers=[s for s in spans if s['text'].strip()=='SM' and s['size']==9]
 if page_headers:last_centres=column_centres(spans,max(s['bbox'][1] for s in page_headers))
assert len(records)==773 and len(courses)==51 and len(colleges)==139
assert len({(r['college'],r['course']) for r in records})==len(records)
meta={'year':2025,'phase':2,'date':'2025-07-30','source':'https://www.cee.kerala.gov.in/keam2025/list/lastrank/last_rank_engg_p2_final.pdf','sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'categories':categories,'categorySource':definitions['source'],'categoryClause':definitions['clause'],'courses':courses,'colleges':sorted(colleges.values(),key=lambda c:c['name'])}
catalogue_path=root/'lib/onboarding-catalogue.json'
records_path=root/'lib/onboarding-cutoffs.json'
if args.check:
 assert json.loads(catalogue_path.read_text(encoding='utf-8'))==meta,'Catalogue differs from official PDF or category definitions'
 assert json.loads(records_path.read_text(encoding='utf-8'))==records,'Closing ranks differ from their official category columns'
else:
 # Check migration against the existing array-based records before replacing them.
 old=json.loads(records_path.read_text(encoding='utf-8')) if records_path.exists() else []
 if old and isinstance(old[0]['ranks'],list):
  old=[{**row,'ranks':dict(zip(categories,row['ranks'],strict=True))} for row in old]
  assert old==records,'Header-based audit found a discrepancy in the previous ranks'
 catalogue_path.write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
 records_path.write_text(json.dumps(records,separators=(',',':'))+'\n',encoding='utf-8')
print(f'{"Verified" if args.check else "Extracted and audited"} {len(records)} college-course records, {len(courses)} courses and {len(colleges)} colleges.')
print(f'Checked {checked_headers} headers and all {len(records)*len(categories):,} category cells against their named PDF columns. Missing ranks remain null.')
print(f'{continued_rows} continuation rows use the preceding table header, with every cell aligned to its named column.')
