'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { authClient, getAccount } from '@/lib/auth/server';
import { surveyCategories } from '@/lib/survey';
export type SurveyState = {error?:string;success?:boolean};
export async function loadSurvey():Promise<{error?:string;college?:string;ratings?:Record<string,number>}>{
 const account=await getAccount();
 if(!account || account.role!=='student')return {error:'Only students can rate their college.'};
 if(!account.email_verified || !account.college_id)return {error:'Verify your college email before rating your college.'};
 if(account.test_mode){
  let ratings={};try{ratings=JSON.parse((await cookies()).get('cr_test_survey')?.value||'{}').ratings||{};}catch{}
  return {college:account.college_id,ratings};
 }
 if(!account.student_verified_until || Date.parse(account.student_verified_until)<=Date.now())return {error:'Your current enrollment needs to be verified before you can submit college ratings.'};
 const client=await authClient();
 const [college,response]=await Promise.all([client!.from('colleges').select('name').eq('id',account.college_id).single(),client!.from('college_surveys').select('ratings').eq('student_id',account.id).maybeSingle()]);
 if(college.error||response.error)return {error:'Your survey could not load. Please try again.'};
 return {college:college.data.name,ratings:response.data?.ratings||{}};
}
export async function saveSurvey(_:SurveyState, form:FormData):Promise<SurveyState> {
 const account=await getAccount();
 if (!account?.email_verified || account.role!=='student' || !account.college_id) return {error:'Only verified current students can rate their own college.'};
 if (!account.test_mode && (!account.student_verified_until || Date.parse(account.student_verified_until)<=Date.now())) return {error:'Your current enrollment must be verified before submitting.'};
 if (form.get('attestation')!=='yes') return {error:'Confirm that you currently study here and are rating your own experience.'};
 const ratings:Record<string,number>={};
 for(const category of surveyCategories) {
  const raw=String(form.get(category.id)||'');
  if(!raw) {if('required' in category && category.required)return {error:`Please rate ${category.label.toLowerCase()}.`};continue;}
  const value=Number(raw);
  if(!/^([1-9]|10)$/.test(raw) || !Number.isInteger(value))return {error:'Ratings must be whole numbers from 1 to 10.'};
  ratings[category.id]=value;
 }
 if(account.test_mode){(await cookies()).set('cr_test_survey',JSON.stringify({college:account.college_id,ratings}),{httpOnly:true,sameSite:'lax',path:'/',maxAge:86400});revalidatePath('/survey');return {success:true};}
 const client=await authClient();
 const {error}=await client!.rpc('submit_college_survey',{scores:ratings,attestation:true});
 if(error)return {error:'Your ratings could not be saved. Check your verification and try again.'};
 revalidatePath('/survey');revalidatePath('/colleges/geck');
 return {success:true};
}
export async function withdrawSurvey():Promise<SurveyState>{
 const account=await getAccount();if(!account)return {error:'Sign in first.'};
 if(account.test_mode){(await cookies()).delete('cr_test_survey');revalidatePath('/survey');return {success:true};}
 const client=await authClient();const {error}=await client!.from('college_surveys').delete().eq('student_id',account.id);
 if(error)return {error:'Could not withdraw your ratings. Try again.'};
 revalidatePath('/survey');revalidatePath('/colleges/geck');return {success:true};
}
