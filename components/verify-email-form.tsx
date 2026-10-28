'use client';
import {useState} from 'react';
import {createAuthClient} from '@neondatabase/auth/next';
const auth=createAuthClient();
export default function VerifyEmailForm(){
 const [email,setEmail]=useState('');const [otp,setOtp]=useState('');const [pending,setPending]=useState(false);const [message,setMessage]=useState('');
 async function send(){
  setPending(true);setMessage('');
  try{const result=await auth.emailOtp.sendVerificationOtp({email,type:'email-verification'});setMessage(result.error?'The code could not be sent. Check your address and try again.':'Check your inbox for your verification code.');}catch{setMessage('Connection interrupted. Please try again.');}finally{setPending(false);}
 }
 return <form className="auth-form" onSubmit={async event=>{event.preventDefault();setPending(true);setMessage('');try{const result=await auth.emailOtp.verifyEmail({email,otp});if(result.error)setMessage('That code could not be verified. Please try again.');else window.location.assign('/login?verified=true');}catch{setMessage('Connection interrupted. Please try again.');}finally{setPending(false);}}}>
  <label>Email address<input type="email" required autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)}/></label>
  <button type="button" disabled={pending||!email} onClick={send}>Send verification code</button>
  <label>Verification code<input required autoComplete="one-time-code" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" value={otp} onChange={event=>setOtp(event.target.value)}/></label>
  {message&&<p role="status">{message}</p>}<button disabled={pending} type="submit">{pending?'Verifying…':'Verify email'}</button>
 </form>;
}
