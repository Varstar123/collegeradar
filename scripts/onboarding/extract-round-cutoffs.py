"""Audit 2025 Phase 1 and Phase 3 against official CEE PDF columns.

Phase 3 closing ranks are maxima of allotted seat ranks, not candidate categories.
The Phase 2 allotment parser is checked against the published Phase 2 last-rank
table before it is used for Phase 3. No applicant identifiers are exported.
"""
from pathlib import Path
import argparse
import hashlib
import json
import re
import pymupdf

ROOT = Path(__file__).resolve().parents[2]
SOURCES = ROOT / '.openai/geck-research'
CATALOGUE = json.loads((ROOT / 'lib/onboarding-catalogue.json').read_text(encoding='utf-8'))
CATEGORIES = CATALOGUE['categories']
def normalize(text):
    return re.sub(r'[^a-z0-9]', '', text.lower().replace('&', 'and'))
COURSES = {normalize(name): index for index, name in enumerate(CATALOGUE['courses'])}

def spans_on(page):
    return [s for block in page.get_text('dict')['blocks'] for line in block.get('lines', []) for s in line['spans']]

def phase_one():
    doc = pymupdf.open(SOURCES / 'cutoffs-2025-p1.pdf')
    records = []
    last_course = None
    last_centres = None
    for page_index, page in enumerate(doc):
        spans = spans_on(page)
        headings = sorted([s for s in spans if s['bbox'][0] < 30 and s['size'] >= 11.5 and 'Bold' in s['font']], key=lambda s:s['bbox'][1])
        rows = sorted([s for s in spans if s['bbox'][0] < 25 and s['size'] == 8 and re.fullmatch('[A-Z0-9]{3}', s['text'].strip())], key=lambda s:s['bbox'][1])
        for row in rows:
            y = row['bbox'][1]
            previous = [h for h in headings if h['bbox'][1] < y]
            course = previous[-1]['text'].strip() if previous else last_course
            assert normalize(course) in COURSES, ('Unknown Phase 1 course', course)
            last_course = course
            anchors = [s for s in spans if s['text'].strip() == 'SM' and s['size'] == 9 and s['bbox'][1] < y]
            if anchors:
                header_y = max(s['bbox'][1] for s in anchors)
                header = sorted([s for s in spans if abs(s['bbox'][1]-header_y) < 1 and s['text'].strip() in CATEGORIES], key=lambda s:s['bbox'][0])
                assert [s['text'].strip() for s in header] == CATEGORIES
                last_centres = {s['text'].strip():(s['bbox'][0]+s['bbox'][2])/2 for s in header}
            assert last_centres
            ranks = {}
            for cell in spans:
                x = (cell['bbox'][0]+cell['bbox'][2])/2
                if abs(cell['bbox'][1]-y) >= 1 or not min(last_centres.values())-17 < x < max(last_centres.values())+17 or not re.fullmatch(r'\d+|-',cell['text'].strip()):
                    continue
                category = min(last_centres, key=lambda key:abs(last_centres[key]-x))
                assert abs(last_centres[category]-x) < 5 and category not in ranks
                ranks[category] = None if cell['text'].strip() == '-' else int(cell['text'].strip())
            assert set(ranks) == set(CATEGORIES), (page_index+1,row['text'],'Incomplete category row')
            records.append({'course':COURSES[normalize(course)],'college':row['text'].strip(),'ranks':{key:ranks[key] for key in CATEGORIES},'page':page_index+1})
        if headings:
            last_course = headings[-1]['text'].strip()
    assert len({(row['college'],row['course']) for row in records}) == len(records)
    return records

def allotment_maxima(phase):
    doc = pymupdf.open(SOURCES / f'allotments-2025-p{phase}.pdf')
    # Column boundaries are checked against the named header on every page.
    bounds = {'rank':(118,154), 'college':(200,371), 'course':(371,509), 'seat':(509,563)} if phase == 2 else {'rank':(98,129), 'college':(175,331), 'course':(331,457), 'seat':(457,495)}
    records = {}
    serial = 0
    course_codes = {}
    for page_index, page in enumerate(doc):
        spans = spans_on(page)
        for label, key in [('Rank','rank'),('College Name' if phase == 2 else 'College','college'),('Course Name' if phase == 2 else 'Course','course'),('Seat Type' if phase == 2 else 'Seat','seat')]:
            assert any(s['text'].strip() == label and bounds[key][0] <= s['bbox'][0] < bounds[key][1] for s in spans), (phase,page_index+1,'Header moved',label)
        anchors = sorted([s for s in spans if s['bbox'][0] < 60 and 130 < s['bbox'][1] < 780 and re.fullmatch(r'\d+',s['text'].strip())],key=lambda s:s['bbox'][1])
        for index, anchor in enumerate(anchors):
            serial += 1
            assert int(anchor['text']) == serial, (phase,page_index+1,'Missing or duplicated allotment row')
            y = anchor['bbox'][1]
            bottom = anchors[index+1]['bbox'][1]-.5 if index+1 < len(anchors) else 780
            def column(key, multiline=False):
                low,high = bounds[key]
                cells = sorted([s for s in spans if low <= s['bbox'][0] < high and y-.5 <= s['bbox'][1] < (bottom if multiline else y+.5) and s['text'].strip() != 'Commissioner for Entrance Examinations'],key=lambda s:(s['bbox'][1],s['bbox'][0]))
                return ' '.join(s['text'].strip() for s in cells).strip()
            rank_text, seat = column('rank').replace('#','').strip(), column('seat').replace('#','').strip()
            # The published last-rank table groups SM-category and FL-category
            # seat labels under their named category (checked across all P2 cells).
            if seat.startswith(('FL-','SM-')) and seat[3:] in CATEGORIES:
                seat = seat[3:]
            assert re.fullmatch(r'\d+',rank_text), (phase,page_index+1,'Invalid engineering rank',rank_text)
            college_match = re.match(r'([A-Z0-9]{3})\s*-', column('college',True))
            course_match = re.match(r'([A-Z0-9]{2})\s*-\s*(.+)', column('course',True))
            assert college_match and course_match, (phase,page_index+1,'Invalid college/course column')
            code, name = course_match.groups()
            normalized = normalize(name)
            new_courses = {'CK':'Civil Engineering with Computer Application','MN':'Mechanical Engineering (Industry Integrated)'}
            if phase == 3 and code in new_courses and normalized == normalize(new_courses[code]):
                continue  # New in P3; not among the 51 selectable P2 course labels.
            assert normalized in COURSES, ('Unmapped course',code,name)
            course = COURSES[normalized]
            assert code not in course_codes or course_codes[code] == course
            course_codes[code] = course
            key = (college_match[1],course)
            if key not in records:
                records[key] = {'course':course,'college':key[0],'ranks':{category:None for category in CATEGORIES},'pages':{}}
            if seat not in CATEGORIES:
                continue  # Exclude fee-waiver, management, and other special quotas.
            record = records[key]
            rank = int(rank_text)
            if record['ranks'][seat] is None or rank > record['ranks'][seat]:
                record['ranks'][seat] = rank
                record['pages'][seat] = page_index+1
    assert serial == (25184 if phase == 2 else 25659), ('Unexpected allotment count',phase,serial)
    return records

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    p1=phase_one()
    p2=allotment_maxima(2)
    published=json.loads((ROOT/'lib/onboarding-cutoffs.json').read_text(encoding='utf-8'))
    for row in published:
        derived=p2.get((row['college'],row['course']))
        assert derived is not None, ('Phase 2 college-course missing',row['college'],row['course'])
        assert derived['ranks'] == row['ranks'], ('Phase 2 parser does not reproduce the official last-rank table',row['college'],row['course'],derived['ranks'],row['ranks'])
    p3=allotment_maxima(3)
    files={'phase1':'cutoffs-2025-p1.pdf','phase3':'allotments-2025-p3.pdf'}
    sources={'phase1':'https://cee.kerala.gov.in/keam2025/list/lastrank/p1_last_rank_final.pdf','phase3':'https://cee.kerala.gov.in/keam2025/list/allot/p3_engg_final.pdf'}
    output={'year':2025,'sources':{key:{'url':sources[key],'sha256':hashlib.sha256((SOURCES/name).read_bytes()).hexdigest(),'method':'Published last-rank table' if key=='phase1' else 'Maximum engineering rank by allotted seat category in the final Phase 3 allotment list'} for key,name in files.items()},'phase1':p1,'phase3':sorted(p3.values(),key=lambda row:(row['course'],row['college'])),'spot':[],'spotNote':'College-level spot admission; no verified college/course/category cutoff dataset is available. Not substituted with CEE stray-vacancy or DTE centralized spot allotments.'}
    path=ROOT/'lib/directory-round-cutoffs.json'
    if args.check:
        assert json.loads(path.read_text(encoding='utf-8')) == output
    else:
        path.write_text(json.dumps(output,separators=(',',':'),ensure_ascii=False)+'\n',encoding='utf-8')
    print(f"{'Verified' if args.check else 'Extracted'} {len(p1)} Phase 1 and {len(p3)} Phase 3 college-course records; Phase 2 reproduced across all {len(published)*len(CATEGORIES):,} published category cells.")

if __name__=='__main__':
    main()
