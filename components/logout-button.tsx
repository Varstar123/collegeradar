'use client';
import {useState,useTransition} from 'react';
import {signOut} from '@/app/auth/actions';

export default function LogoutButton(){
 const [pending,startTransition]=useTransition();
 const [error,setError]=useState('');
 return <div><button className="outline" disabled={pending} aria-busy={pending} onClick={()=>{
  if(pending)return;
  setError('');
  startTransition(async()=>{
   try{
    const result=await signOut();
    if(result.error){setError(result.error);return;}
    // A new document clears the previous user's router cache and live socket.
    // Go directly to the destination rather than through /login's redirect.
    window.location.replace('/?auth=login');
   }catch{setError('Could not log out. Please try again.');}
  });
 }}>{pending?'Logging out…':'Log out'}</button>{error&&<p className="auth-error" role="alert">{error}</p>}</div>;
}
