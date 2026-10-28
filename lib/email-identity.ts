import domains from './college-email-domains.json';

export type EmailIdentity = {kind:'college'|'personal'|'unrecognized'|'invalid';domain:string;collegeId:string|null;collegeName:string|null};
const personalDomains=new Set(['gmail.com','googlemail.com','outlook.com','hotmail.com','live.com','yahoo.com','yahoo.co.in','icloud.com','me.com','proton.me','protonmail.com','aol.com','zoho.com']);
const collegesByDomain=new Map(domains.map(entry=>[entry.domain,entry]));
export function normalizeEmail(email:string){return email.trim().toLowerCase();}
export function classifyEmail(email:string):EmailIdentity{
 const normalized=normalizeEmail(email);
 const empty={domain:'',collegeId:null,collegeName:null};
 if(normalized.length>254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(normalized) || normalized.split('@').length!==2)return {kind:'invalid',...empty};
 const [local,domain]=normalized.split('@');
 if(local.length>64||local.startsWith('.')||local.endsWith('.')||local.includes('..')||domain.split('.').some(label=>!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)))return {kind:'invalid',...empty};
 // Exact match only: neither a lookalike suffix nor an arbitrary subdomain is trusted.
 const college=collegesByDomain.get(domain);
 if(college)return {kind:'college',domain,collegeId:college.college_id,collegeName:college.college_name};
 return {kind:personalDomains.has(domain)?'personal':'unrecognized',domain,collegeId:null,collegeName:null};
}
