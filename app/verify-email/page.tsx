import VerifyEmailForm from '@/components/verify-email-form';
import Link from 'next/link';
import styles from './verify-email.module.css';
export default function VerifyEmailPage(){
 return <main className="auth-page"><section className={styles.card}><Link href="/" className="brand">◉ CollegeRadar</Link><h1>One last inbox check</h1><p>Verify your email to join the conversation. Enter the code sent to your inbox, or request a new one below.</p><VerifyEmailForm/><Link href="/login">Back to sign in</Link></section></main>;
}
