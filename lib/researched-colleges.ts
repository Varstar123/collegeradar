import raw from './first-ten-college-research.json';
import nextBatch from './next-ten-college-research.json';
import thirdBatch from './next-three-college-research.json';
import fourthBatch from './fourth-batch-college-research.json';
import fifthBatch from './fifth-batch-college-research.json';
import sixthBatch from './sixth-batch-college-research.json';
import seventhBatch from './seventh-batch-college-research.json';
import eighthBatch from './eighth-batch-college-research.json';
import ninthBatch from './ninth-batch-college-research.json';
import tenthBatch from './tenth-batch-college-research.json';
import eleventhBatch from './eleventh-batch-college-research.json';
import finalBatch from './final-batch-college-research.json';
import type {CollegePhoto} from './geck-profile';

export type ResearchSource={id:string;title:string;url:string;period:string;publisher:string;locator?:string;access:'page'|'document'|'indexed excerpt'};
export type ResearchSection={summary:string;note:string;sources:string[];columns?:string[];rows?:string[][]};
export type ResearchedCollege={
 id:string;website:string;address:string;overview:string;reviewedOn:string;
 identitySource:string;programmes:{name:string;intake?:number}[];programmeSource:string;programmeNote:string;
 accreditation:ResearchSection;fees:ResearchSection;placements:ResearchSection;recruiters:ResearchSection;
 photos:CollegePhoto[];photoNote:string;sources:ResearchSource[];
};
export const researchedColleges=[...raw,...nextBatch,...thirdBatch,...fourthBatch,...fifthBatch,...sixthBatch,...seventhBatch,...eighthBatch,...ninthBatch,...tenthBatch,...eleventhBatch,...finalBatch] as ResearchedCollege[];
export function collegeResearch(id:string){return researchedColleges.find(college=>college.id===id);}
