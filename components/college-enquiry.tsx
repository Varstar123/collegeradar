'use client';
import { useState, type FormEvent } from 'react';

export default function CollegeEnquiry() {
  const [draft,setDraft]=useState<string|null>(null);
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const form=new FormData(event.currentTarget);
    const body=[`Name: ${String(form.get('name')||'').trim()}`,`Reply email: ${String(form.get('email')||'').trim()}`,`Topic: ${form.get('topic')}`,'',String(form.get('question')||'').trim(),'','Sent via CollegeRadar college enquiry.'].join('\n');
    const url=`https://mail.google.com/mail/?${new URLSearchParams({view:'cm',fs:'1',to:'office@geckkd.ac.in',su:`GECK enquiry: ${form.get('topic')}`,body}).toString()}`;setDraft(url);window.open(url,'_blank','noopener,noreferrer');
  }
  return <form className="college-enquiry-form" onSubmit={submit} onChange={()=>setDraft(null)}>
    <div><label>Your name<input name="name" autoComplete="name" required maxLength={100}/></label><label>Your email<input type="email" name="email" autoComplete="email" required maxLength={254}/></label></div>
    <label>What would you like to ask about?<select name="topic"><option>Admissions and courses</option><option>Fees and scholarships</option><option>Placements</option><option>Labs and facilities</option><option>Hostel, mess and canteen</option><option>Other question</option></select></label>
    <label>Your question<textarea name="question" rows={4} required minLength={10} maxLength={3000} placeholder="Tell the college what you would like to know…"/></label>
    <p>Your draft goes to <strong>office@geckkd.ac.in</strong>. Gmail opens in a new tab; review and send it yourself. CollegeRadar does not send the email automatically.</p><button className="button" type="submit">Ask the college in Gmail</button>
    {draft&&<p role="status">Your draft is ready. <a href={draft} target="_blank" rel="noopener noreferrer">Open it again</a> if the new tab did not open.</p>}
  </form>;
}
