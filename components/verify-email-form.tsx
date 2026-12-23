'use client';
import {useEffect,useState} from 'react';
import {createAuthClient} from '@neondatabase/auth/next';
import {finishEmailVerification} from '@/app/auth/actions';
import {classifyEmail,normalizeEmail} from '@/lib/email-identity';
import EmailRecognition from './email-recognition';
const auth=createAuthClient();
export default function VerifyEmailForm({initialEmail='',initiallySent=false,intent}:{initialEmail?:string;initiallySent?:boolean;intent?:'assessment-results'|'engineering-results'}){
 const [email,setEmail]=useState(initialEmail);const [otp,setOtp]=useState('');
 const [pending,setPending]=useState(false);const [message,setMessage]=useState(initiallySent?'Check your inbox and spam folder for your six-digit code.':'');
 const [error,setError]=useState('');const [sent,setSent]=useState(initiallySent);const [retryAt,setRetryAt]=useState(initiallySent?Date.now()+60000:0);const [remaining,setRemaining]=useState(initiallySent?60:0);
 useEffect(()=>{if(!retryAt)return;const update=()=>setRemaining(Math.max(0,Math.ceil((retryAt-Date.now())/1000)));update();const timer=setInterval(update,1000);return()=>clearInterval(timer);},[retryAt]);
 async function send(){
  if(pending||remaining>0)return;
  if(classifyEmail(email).kind==='invalid'){setError('Enter a valid email address first.');return;}
  setPending(true);setError('');setMessage('');
  try{
   const result=await auth.emailOtp.sendVerificationOtp({email:normalizeEmail(email),type:'email-verification'});
   if(result.error){setError('The code could not be sent. Please wait a minute and try again.');return;}
   setSent(true);setOtp('');setRetryAt(Date.now()+60000);setRemaining(60);setMessage('If this address has an unverified account, a fresh code is on its way. Use the newest code.');
  }catch{setError('Connection interrupted. Please try again.');}finally{setPending(false);}
 }
 return <form className="auth-form auth-refined" onSubmit={async event=>{
  event.preventDefault();if(pending)return;
  if(classifyEmail(email).kind==='invalid'||!/^\d{6}$/.test(otp)){setError('Enter your email and the six-digit code from your inbox.');return;}
  setPending(true);setError('');setMessage('');
  try{
   const result=await auth.emailOtp.verifyEmail({email:normalizeEmail(email),otp});
   if(result.error){setError('That code is incorrect or has expired. Try the latest code, or request a new one.');return;}
   const completed=await finishEmailVerification(intent);
   if(completed.error){setError(completed.error);return;}
   window.location.assign(completed.redirectTo||'/account');
  }catch{setError('Verification could not finish. Please try again.');}finally{setPending(false);}
 }}>
  <label>Email address<input type="email" name="email" required autoComplete="email" maxLength={254} value={email} disabled={pending} onChange={event=>{setEmail(event.target.value);setOtp('');setSent(false);setMessage('');setError('');}}/></label>
  <EmailRecognition email={email}/>
  <button type="button" disabled={pending||remaining>0||classifyEmail(email).kind==='invalid'} onClick={send}>{remaining>0?`Resend code in ${remaining}s`:sent?'Send a new code':'Send verification code'}</button>
  <label>Six-digit code<input name="otp" required autoComplete="one-time-code" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" placeholder="000000" value={otp} disabled={pending} onChange={event=>setOtp(event.target.value.replace(/\D/g,''))} aria-describedby="otp-help"/></label>
  <small id="otp-help">The code is single-use. If it expires, request a fresh one. Never share it with anyone.</small>
  {message&&<p role="status">{message}</p>}{error&&<p className="auth-error" role="alert">{error}</p>}
  <button className="button auth-submit" disabled={pending||otp.length!==6} type="submit">{pending?'Verifying your email…':'Verify email & continue'}</button>
 </form>;
}
