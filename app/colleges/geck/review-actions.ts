'use server';
import * as actions from '../review-actions';
import type {ReviewState} from '../review-actions';
export async function loadCollegeReviews(offset=0){return actions.loadCollegeReviews(offset,'geck');}
export async function loadOwnCollegeReview(){return actions.loadOwnCollegeReview('geck');}
export async function saveCollegeReview(state:ReviewState,form:FormData){form.set('college_id','geck');return actions.saveCollegeReview(state,form);}
export async function deleteCollegeReview(){return actions.deleteCollegeReview('geck');}
export type {ReviewState} from '../review-actions';
