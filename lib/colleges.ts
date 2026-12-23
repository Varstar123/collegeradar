import {localTestingAllowed} from './auth/testing';
import {readLocalAdminState} from './local-admin-store';
import seed from './cee-directory.json';
import { createPublicDatabaseClient } from './neon/public';

export type College = Omit<(typeof seed)[number], 'cee_code' | 'btech_course_count'> & {
  cee_code?: string;
  btech_course_count?: number | null;
  autonomous?: boolean | null;
  image_url?: string | null;
  overview?:string;
  address?:string;
  contact_email?:string;
};
export async function getColleges(): Promise<{ colleges: College[]; source: string }> {
  if(await localTestingAllowed()){const state=await readLocalAdminState();if(Object.keys(state.colleges).length)return {colleges:seed.map(college=>({...college,...state.colleges[college.id]})).filter(college=>!('published' in college)||college.published!==false),source:'CEE directory with local admin edits'};}
  const client = createPublicDatabaseClient();
  if (!client) return { colleges: seed, source: 'CEE 2025 directory · Database not configured' };
  let data: College[];
  if(process.env.NEON_FUNCTION_HELLO_BASE_URL && process.env.NEON_FUNCTION_SECRET){
    const response=await fetch(process.env.NEON_FUNCTION_HELLO_BASE_URL,{headers:{'x-secret':process.env.NEON_FUNCTION_SECRET},cache:'no-store',signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw new Error('The college directory service could not be loaded.');
    data=(await response.json()).colleges;
  } else {
    const result=await client.from('colleges').select('id,name,district,type,short,color,url,btech_course_count,autonomous,image_url,overview,address,contact_email').eq('published',true).order('name');
    if(result.error)throw new Error('The college directory could not be loaded. Check the Neon database migration.');
    data=result.data;
  }
  const published = data as College[];
  const publishedById = new Map(published.map(college => [college.id, college]));
  const seedIds = new Set(seed.map(college => college.id));
  const colleges: College[] = seed.map(college => ({ ...college, ...publishedById.get(college.id) }));
  colleges.push(...published.filter(college => !seedIds.has(college.id)));
  return { colleges, source: 'College directory · Research verification in progress' };
}
