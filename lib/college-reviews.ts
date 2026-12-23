import type {Account} from './auth/roles';
export type ReviewKind='student'|'alumni';
export type CollegeReview={id:string;college_id:string;author_name:string;author_kind:ReviewKind;title:string;body:string;updated_at:string;mine:boolean};
export type StoredCollegeReview=Omit<CollegeReview,'mine'>&{author_id:string};
export type CollegeReviewCounts={total:number;students:number;alumni:number};
export type CollegeReviewFeed={reviews:CollegeReview[];hasMore:boolean;counts?:CollegeReviewCounts;error?:string};
export function countCollegeReviews(rows:Pick<CollegeReview,'author_kind'>[]):CollegeReviewCounts{
 return {total:rows.length,students:rows.filter(row=>row.author_kind==='student').length,alumni:rows.filter(row=>row.author_kind==='alumni').length};
}
export function reviewerKind(account:Account|null,collegeId:string):ReviewKind|null{
 if(!account?.email_verified)return null;
 if(account.role==='student'&&account.account_kind==='student'&&account.college_id===collegeId)return 'student';
 if(account.role==='member'&&account.account_kind==='alumni'&&(account.test_mode?account.college_id===collegeId:account.college_email_verified&&account.email_identity?.collegeId===collegeId))return 'alumni';
 return null;
}
