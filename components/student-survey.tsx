'use client';
import { useActionState, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { saveSurvey, withdrawSurvey } from '@/app/survey/actions';
import { surveyCategories, type SurveyRatings } from '@/lib/survey';
import styles from './student-survey.module.css';
export default function StudentSurvey({college,initial,onDone}:{college:string;initial:SurveyRatings;onDone?:()=>void}) {
 const [showPurpose,setShowPurpose]=useState(true);
 const [state,action,pending]=useActionState(saveSurvey,{});
 const [ratings,setRatings]=useState(initial);
 const [withdrawn,setWithdrawn]=useState(false);
 const [withdrawing,setWithdrawing]=useState(false);
 const [error,setError]=useState('');
 const router=useRouter();
 const groups=[...new Set(surveyCategories.map(c=>c.group))];
 return <>{showPurpose&&<aside className={styles.purpose}><button type="button" aria-label="Dismiss survey purpose" onClick={()=>setShowPurpose(false)}>×</button><h3>Help someone find their college.</h3><p>Your everyday experience can help students exploring college admissions understand what studying here is really like. Share honest ratings of the things you know. Taking part is optional.</p></aside>}<form action={action} className="student-survey"><p className="survey-note">Rate only what you’ve experienced at {college}. 1 means very poor; 10 means excellent. Leave unfamiliar categories unanswered. Your name and email are never shown with the public averages.</p>
 {groups.map(group=><section key={group}><h2>{group}</h2>{surveyCategories.filter(c=>c.group===group).map(category=><fieldset key={category.id} className="survey-question"><legend>{category.label}{'required' in category && category.required && <span> Required</span>}</legend><p>{category.description}</p><div className="survey-scale">{Array.from({length:10},(_,i)=>i+1).map(score=><label key={score}><input type="radio" name={category.id} value={score} checked={ratings[category.id]===score} onChange={()=>setRatings(old=>({...old,[category.id]:score}))} required={'required' in category && category.required}/><span>{score}</span></label>)}</div>{!('required' in category) && <button type="button" className="survey-clear" onClick={()=>setRatings(old=>{const next={...old};delete next[category.id];return next;})}>{ratings[category.id]?'Clear rating':'Not experienced / leave unanswered'}</button>}</fieldset>)}</section>)}
 <label className="survey-attestation"><input type="checkbox" name="attestation" value="yes" required/>I currently study at this college, and these ratings reflect my own experience. I understand my ratings contribute to public averages.</label>
 {state.error && <p role="alert" className="auth-error">{state.error}</p>}{state.success && <p role="status">Your ratings are saved. Thank you for sharing your experience.</p>}
 <div className="survey-actions"><button className="button" disabled={pending}>{pending?'Saving…':'Save my ratings'}</button>{onDone?<button type="button" className="outline" onClick={onDone}>Back to profile</button>:<Link className="outline" href="/community">Continue to community</Link>}</div></form>
 {Object.keys(initial).length>0 && !withdrawn && <div className="survey-withdraw"><button className="outline" disabled={withdrawing} onClick={async()=>{setWithdrawing(true);try{const result=await withdrawSurvey();if(result.error)setError(result.error);else{setWithdrawn(true);setRatings({});router.refresh();}}catch{setError('Could not withdraw your ratings. Please try again.');}finally{setWithdrawing(false);}}}>{withdrawing?'Withdrawing…':'Withdraw my ratings'}</button>{error && <p role="alert">{error}</p>}</div>}</>;
}
