'use server';
import {revalidatePath} from 'next/cache';
import {getAccount} from '@/lib/auth/server';
import {localTestingAllowed} from '@/lib/auth/testing';
import {mutateLocalAdminState,readLocalAdminState} from '@/lib/local-admin-store';
import {accountQuery} from '@/lib/neon/database';
import {reviewerKind,countCollegeReviews,type CollegeReview,type CollegeReviewFeed} from '@/lib/college-reviews';
import {findDirectoryCollege} from '@/lib/directory-profile';
export type ReviewState={error?:string;success?:boolean};
export async function loadCollegeReviews(offset=0,collegeId='geck'):Promise<CollegeReviewFeed>{
 if(!(await findDirectoryCollege(collegeId)))return {reviews:[],hasMore:false,error:'College unavailable.'};
 if(!Number.isInteger(offset)||offset<0||offset>10000)return {reviews:[],hasMore:false,error:'Invalid review page.'};
 const account=await getAccount();
 if(await localTestingAllowed()){
  const state=await readLocalAdminState();const rows=state.college_reviews.filter(row=>row.college_id===collegeId&&!state.removed_reviews.includes(row.id)&&!state.users.some(user=>user.id===row.author_id&&user.blocked)).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)||a.id.localeCompare(b.id));
  return {reviews:rows.slice(offset,offset+20).map(({author_id,...row})=>({...row,mine:author_id===account?.id})),hasMore:rows.length>offset+20,counts:countCollegeReviews(rows)};
 }
 if(!process.env.DATABASE_URL)return {reviews:[],hasMore:false,error:'Written reviews are not available yet.'};
 try{const [result,counts]=await Promise.all([accountQuery('SELECT * FROM public.college_written_review_feed($1,$2)',[collegeId,offset],account?.id??null),accountQuery('SELECT * FROM public.college_written_review_counts($1)',[collegeId],account?.id??null).catch(()=>null)]);return {reviews:result.rows.slice(0,20),hasMore:result.rows.length>20,counts:counts?.rows[0]?{total:Number(counts.rows[0].total),students:Number(counts.rows[0].students),alumni:Number(counts.rows[0].alumni)}:undefined};}
 catch{return {reviews:[],hasMore:false,error:'Written reviews could not load. Please try again.'};}
}
export async function loadOwnCollegeReview(collegeId='geck'):Promise<CollegeReview|null>{
 if(!(await findDirectoryCollege(collegeId)))return null;
 const account=await getAccount();if(!account)return null;
 if(account.test_mode){const row=(await readLocalAdminState()).college_reviews.find(row=>row.author_id===account.id&&row.college_id===collegeId);if(!row)return null;const {author_id:_,...safe}=row;return {...safe,mine:true};}
 try{const {rows}=await accountQuery('SELECT id,college_id,title,body,updated_at FROM public.college_written_reviews WHERE author_id=$1 AND college_id=$2',[account.id,collegeId],account.id);return rows[0]?{...rows[0],author_name:account.display_name,author_kind:reviewerKind(account,collegeId)??'student',mine:true}:null;}catch{return null;}
}
export async function saveCollegeReview(_:ReviewState,form:FormData):Promise<ReviewState>{
 const collegeId=String(form.get('college_id')??'geck');
 if(!(await findDirectoryCollege(collegeId)))return {error:'College unavailable.'};
 const account=await getAccount(),kind=reviewerKind(account,collegeId);
 if(!account||!kind)return {error:'Only students and alumni linked to this college can review it. Verify your college account first.'};
 const title=String(form.get('title')??'').trim(),body=String(form.get('body')??'').trim();
 if(title.length<5||title.length>100||body.length<40||body.length>2000)return {error:'Use a title of 5–100 characters and a review of 40–2,000 characters.'};
 if(form.get('attestation')!=='yes')return {error:'Confirm that this is your own experience and can be published with your name.'};
 try{
  if(account.test_mode)await mutateLocalAdminState(state=>{
   const row=state.college_reviews.find(row=>row.author_id===account.id&&row.college_id===collegeId);
   const value={id:row?.id??crypto.randomUUID(),author_id:account.id,college_id:collegeId,author_name:account.display_name,author_kind:kind,title,body,updated_at:new Date().toISOString()};
   if(row)Object.assign(row,value);else state.college_reviews.push(value);
  });
  else await accountQuery('INSERT INTO public.college_written_reviews(college_id,title,body) VALUES($1,$2,$3) ON CONFLICT(author_id,college_id) DO UPDATE SET title=excluded.title,body=excluded.body',[collegeId,title,body],account.id);
  revalidatePath(`/colleges/${collegeId}`);return {success:true};
 }catch{return {error:'Your review could not be saved. Please try again.'};}
}
export async function deleteCollegeReview(collegeId='geck'):Promise<ReviewState>{
 if(!(await findDirectoryCollege(collegeId)))return {error:'College unavailable.'};
 const account=await getAccount();if(!account)return {error:'Sign in to delete your review.'};
 try{
  if(account.test_mode)await mutateLocalAdminState(state=>{state.college_reviews=state.college_reviews.filter(row=>!(row.author_id===account.id&&row.college_id===collegeId));});
  else await accountQuery('DELETE FROM public.college_written_reviews WHERE author_id=$1 AND college_id=$2',[account.id,collegeId],account.id);
  revalidatePath(`/colleges/${collegeId}`);return {success:true};
 }catch{return {error:'Your review could not be deleted. Please retry.'};}
}
