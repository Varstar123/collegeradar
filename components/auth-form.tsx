'use client';
import { useActionState, useEffect, useId, useState } from 'react';
import Link from 'next/link';
import CollegeAutocomplete from './college-autocomplete';
import { authenticate, authenticateWithGoogle } from '@/app/auth/actions';
import VerifyEmailForm from './verify-email-form';
import EmailRecognition from './email-recognition';
import styles from './auth-form.module.css';

function Icon({ name }: { name: string }) {
 const paths: Record<string, React.ReactNode> = {
  person: <><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></>,
  student: <><path d="m2 8 10-5 10 5-10 5L2 8Z"/><path d="M6 10v6c3 3 9 3 12 0v-6m4-2v7"/></>,
  alumni: <><circle cx="12" cy="9" r="6"/><path d="m8 14-1 7 5-3 5 3-1-7m-7-5 2 2 4-4"/></>,
  faculty: <><rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 21h8m-4-5v5M7 8h10m-10 4h6"/></>,
  plus_two: <><path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/></>,
  parent: <><circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M2 21v-2a6 6 0 0 1 12 0v2m1-6a5 5 0 0 1 7 5v1"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></>,
  shield: <><path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6l8-4Z"/><path d="m8 12 3 3 5-6"/></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  error: <><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/></>,
 };
 return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.person}</svg>;
}
const identities = [
 {id:'student',label:'KTU student',icon:'student'},
 {id:'alumni',label:'Alumni',icon:'alumni'},
 {id:'faculty',label:'Faculty',icon:'faculty'},
 {id:'plus_two',label:'After Plus Two',icon:'plus_two'},
 {id:'parent',label:'Parent',icon:'parent'},
];
export type SignupPreset = 'student' | 'alumni';
export default function AuthForm({ mode, configured, testMode = false, overlay = false, initialKind, intent, onModeChange, onSuccess }: { mode: 'login' | 'signup'; configured: boolean; testMode?: boolean; overlay?: boolean; initialKind?: SignupPreset; intent?: 'assessment-results' | 'engineering-results'; onModeChange?: (mode: 'login' | 'signup') => void; onSuccess?: () => void }) {
 const [state, action, pending] = useActionState(authenticate.bind(null, mode), {});
 const [googleState, googleAction, googlePending] = useActionState(authenticateWithGoogle, {});
 const [kind, setKind] = useState<string>(initialKind ?? (testMode ? 'student' : ''));
 const [show, setShow] = useState(false);
 const [visibilityToggles, setVisibilityToggles] = useState(0);
 const [email,setEmail]=useState('');
 const errorId=useId();
 const signup = mode === 'signup';
 const collegeMember = ['student','alumni','faculty'].includes(kind);
 const student = signup && kind === 'student';
 const loginError=!signup && Boolean(state.error);
 useEffect(() => { if (state.success) { window.location.assign(state.redirectTo || (intent === 'engineering-results' ? '/engineering-test?results=1' : window.location.href)); } }, [state.success, state.redirectTo, intent]);
 if(state.verificationRequired)return <div className="auth-refined"><div className="auth-heading"><h1>Check your inbox</h1><p>Enter the six-digit code sent to your email. Keep this window open—you're almost in.</p></div><VerifyEmailForm initialEmail={state.email} initiallySent intent={intent}/></div>;
 return <form action={action} className={`auth-form auth-refined ${signup ? 'auth-signup' : 'auth-login'}`}>
  <input type="hidden" name="mode" value={mode} />
  {overlay && <input type="hidden" name="overlay" value="true" />}
  {intent && <input type="hidden" name="return_intent" value={intent} />}
  {testMode && <p className="auth-test-label">Local test accounts available</p>}
  <div className="auth-heading"><h1>{signup ? 'Create an account' : 'Sign in'}</h1></div>
  {signup && <div className="auth-details-row"><label>Full name<span className="auth-input-wrap"><Icon name="person"/><input name="name" autoComplete="name" required minLength={2} maxLength={80} placeholder="Your full name" /></span></label>{student && <label>Admission year <span className="auth-optional">Required</span><span className="auth-input-wrap"><Icon name="calendar"/><input name="admission_year" required type="number" inputMode="numeric" min={1950} max={2027} placeholder="e.g. 2026" /></span></label>}</div>}
  {signup && <fieldset className="auth-identity"><legend>What best describes you?</legend><div className="auth-identity-grid">{identities.map(item=><label className={`auth-identity-option ${kind===item.id?'is-selected':''}`} key={item.id} data-role={item.id}><input type="radio" name="account_kind" value={item.id} checked={kind===item.id} onChange={()=>setKind(item.id)} required={signup}/><Icon name={item.icon}/><span>{item.label}</span><span className="auth-selection-dot" aria-hidden="true"/></label>)}</div></fieldset>}
  {signup && collegeMember && <div className="auth-college-reveal" key={kind}><CollegeAutocomplete />{student && <p className="auth-verification-hint" id="college-email-hint"><Icon name="shield"/><span>Use your college-issued email. We'll send a one-time code. Email verification confirms your mailbox. College access requires a reviewed role or an approved student-only email domain.</span></p>}</div>}
  <div className="auth-credentials"><label>{student ? 'College email address' : 'Email address'}<span className="auth-input-wrap"><Icon name="mail"/><input type="email" name="email" autoComplete="email" required maxLength={254} value={email} onChange={event=>setEmail(event.target.value)} placeholder={student?'you@yourcollege.ac.in':'you@example.com'} aria-invalid={loginError || undefined} aria-describedby={[student?'college-email-hint':null,loginError?errorId:null].filter(Boolean).join(' ')||undefined}/></span></label>
  {signup && <EmailRecognition email={email}/>}
  <label>Password<span className="auth-input-wrap auth-password"><Icon name="lock"/><input type={show?'text':'password'} name="password" autoComplete={signup?'new-password':'current-password'} required minLength={signup?12:1} maxLength={128} placeholder={signup?'Create a strong password':'Enter your password'} aria-invalid={loginError || undefined} aria-describedby={[signup?'password-hint':null,loginError?errorId:null].filter(Boolean).join(' ')||undefined}/><button type="button" className={styles.visibilityToggle} data-visible={show} aria-label={show?'Hide password':'Show password'} aria-pressed={show} onClick={()=>{setShow(value=>!value);setVisibilityToggles(value=>value+1);}}><span key={visibilityToggles} className={visibilityToggles?styles.eyeBlink:undefined}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></span><svg className={styles.eyeSlash} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path pathLength="1" d="m4 4 16 16"/></svg></button></span></label>
  {signup && <small id="password-hint">At least 12 characters. Make it something only you know.</small>}</div>
  {(state.error || googleState.error) && <p id={errorId} className={styles.error} role="alert"><Icon name="error"/><span>{state.error || googleState.error}</span></p>}
  {state.message && <p className="auth-notice auth-confirmation" role="status"><Icon name="mail"/>{state.message} <Link href="/verify-email">Enter verification code</Link></p>}
  <button className="button auth-submit" disabled={pending || googlePending}>{pending?'Please wait...':signup?student?'Create account & verify email':'Create account':'Sign in'}<Icon name="arrow"/></button>

  <div className="auth-divider"><span>or continue with</span></div>
  <button type="submit" formAction={googleAction} formNoValidate className="auth-google" disabled={pending || googlePending} aria-label="Continue with Google"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.01v2.5h3.24c1.9-1.75 2.98-4.33 2.98-7.34Z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.24-2.5c-.9.6-2.05.96-3.38.96-2.6 0-4.81-1.76-5.6-4.12H3.05v2.59A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.91a6 6 0 0 1 0-3.82V7.5H3.05a10 10 0 0 0 0 9l3.35-2.59Z"/><path fill="#EA4335" d="M12 5.97c1.47 0 2.79.51 3.82 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.95 5.5l3.35 2.59C7.19 7.73 9.4 5.97 12 5.97Z"/></svg><span>{googlePending?'Connecting…':'Continue with Google'}</span><Icon name="arrow"/></button>
  <p className="auth-switch">{signup?'Already part of the community?':'New here?'} {onModeChange?<button type="button" className="auth-mode-switch" onClick={()=>onModeChange(signup?'login':'signup')}>{signup?'Sign in':'Create an account'}</button>:<Link href={signup?'/login':'/signup'}>{signup?'Sign in':'Create an account'}</Link>}</p>
  {overlay?<button type="button" className="auth-guest-link" onClick={onSuccess}>Just exploring? Continue as guest <Icon name="arrow"/></button>:<Link className="auth-guest-link" href="/community">Just exploring? Continue as guest <Icon name="arrow"/></Link>}
 </form>;
}
