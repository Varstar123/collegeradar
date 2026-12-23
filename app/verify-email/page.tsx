import VerifyEmailForm from '@/components/verify-email-form';
import Link from 'next/link';
import styles from './verify-email.module.css';
import {cookies} from 'next/headers';
export default async function VerifyEmailPage(){
 let pending:{email?:string;intent?:'assessment-results'|'engineering-results'}={};
 try{pending=JSON.parse((await cookies()).get('cr_pending_verification')?.value||'{}');}catch{/* A fresh verification can start without a pending signup. */}
 return <main className="auth-page"><section className={styles.card}><Link href="/" className="brand">◉ CollegeRadar</Link><h1>One last inbox check</h1><p>Verify your email to join the conversation. Enter the code sent to your inbox, or request a new one below.</p><VerifyEmailForm initialEmail={pending.email} initiallySent={Boolean(pending.email)} intent={pending.intent}/><Link href="/login">Back to sign in</Link></section></main>;
}
