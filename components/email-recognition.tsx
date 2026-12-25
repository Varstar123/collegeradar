import {classifyEmail,type EmailIdentity} from '@/lib/email-identity';
import styles from './email-recognition.module.css';
export default function EmailRecognition({email='',identity:provided,verified=false}:{email?:string;identity?:EmailIdentity;verified?:boolean}){
 const identity=provided??classifyEmail(email);
 if(identity.kind==='invalid')return null;
 return <p className={`${styles.status} ${identity.kind==='college'?styles.college:''}`} aria-live="polite"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m12 3 9 4v5c0 5-9 9-9 9s-9-4-9-9V7l9-4Z"/><path d="m8 12 3 3 5-6"/></svg><span>{identity.kind==='college'?<><strong>{verified?'College email verified':'College email recognized'}</strong><br/>{identity.collegeName}. {verified?'Mailbox ownership is confirmed. Student or faculty access requires a reviewed role; college email alone does not prove occupation.':'Verify your inbox with a one-time code.'}</>:<><strong>{identity.kind==='personal'?'Personal email':'Email domain not in our college registry'}</strong><br/>{verified?'Your email is verified. General community access is available.':'You can still join the general community after email verification.'}</>}</span></p>;
}
