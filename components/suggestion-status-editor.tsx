'use client';
import {useState} from 'react';
import {setSuggestionStatus} from '@/app/community/suggestions';
import {suggestionStatuses,type Suggestion} from '@/lib/suggestions';
import s from './community-tools.module.css';
export default function SuggestionStatusEditor({idea,onSaved}:{idea:Suggestion;onSaved:()=>void}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 return <details className={s.tools}><summary>Update suggestion status</summary><form className={s.card} onSubmit={async event=>{event.preventDefault();setBusy(true);setError('');const form=new FormData(event.currentTarget);try{const result=await setSuggestionStatus(idea.id,String(form.get('status')),String(form.get('reply')??''));if(result.error)setError(result.error);else onSaved();}catch{setError('Status could not be saved. Please retry.');}finally{setBusy(false);}}}><label>Status<select name="status" defaultValue={idea.status??'submitted'}>{suggestionStatuses.map(status=><option key={status} value={status}>{status.replace('-',' ')}</option>)}</select></label><label>Official response<textarea name="reply" maxLength={1000} rows={2} defaultValue={idea.admin_reply} placeholder="Explain the next step. Give a reason when declining an idea."/></label>{error&&<p role="alert">{error}</p>}<button className={s.primary} disabled={busy}>Save suggestion status</button></form></details>;
}
