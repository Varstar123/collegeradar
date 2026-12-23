'use client';
import {useEffect} from 'react';
import {usePathname,useRouter} from 'next/navigation';
import {preloadMessages} from './community-message-cache';
export default function CommunityPreload(){
 const pathname=usePathname();const router=useRouter();
 useEffect(()=>{void preloadMessages();if(pathname!=='/community')router.prefetch('/community');},[pathname,router]);
 return null;
}
