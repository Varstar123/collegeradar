import type {CollegePhoto} from './geck-profile';
import type {CutoffPhase} from './geck-admissions';
export type CollegeProfileIdentity={id:string;name:string;address:string;website:string;photos:CollegePhoto[];reviewedOn?:string;typeLabel?:string;websiteLabel?:string};
export type CollegeCutoffData={collegeName:string;collegeCode:string;branches:Record<string,string>;rounds:{year:number;phase:CutoffPhase;source:string;sourceLabel?:string;columns:readonly string[];rows:Partial<Record<string,(number|null)[]>>}[]};
