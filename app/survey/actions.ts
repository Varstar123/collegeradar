'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { authClient, getAccount } from '@/lib/auth/server';
import { surveyCategories } from '@/lib/survey';
export type SurveyState = {error?:string;success?:boolean};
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
 revalidatePath('/survey');revalidatePath('/colleges/geck');revalidatePath('/survey/results');
 return {success:true};
}
export async function withdrawSurvey():Promise<SurveyState>{
 const account=await getAccount();if(!account)return {error:'Sign in first.'};
 if(account.test_mode){(await cookies()).delete('cr_test_survey');revalidatePath('/survey');return {success:true};}
 const client=await authClient();const {error}=await client!.from('college_surveys').delete().eq('student_id',account.id);
 if(error)return {error:'Could not withdraw your ratings. Try again.'};
 revalidatePath('/survey');revalidatePath('/colleges/geck');revalidatePath('/survey/results');return {success:true};
}
