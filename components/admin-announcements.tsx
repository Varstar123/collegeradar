'use client';
import {useEffect,useState} from 'react';
import type {AdminUpdate} from '@/lib/local-admin-types';
export default function AdminAnnouncements(){
 const [updates,setUpdates]=useState<AdminUpdate[]>([]);
 useEffect(()=>{let active=true;const refresh=()=>{void fetch('/api/community/local-content',{cache:'no-store'}).then(async response=>{if(response.ok&&active)setUpdates((await response.json()).updates);}).catch(()=>{});};refresh();const timer=setInterval(refresh,15000);window.addEventListener('cr-local-admin-changed',refresh);return()=>{active=false;clearInterval(timer);window.removeEventListener('cr-local-admin-changed',refresh);};},[]);
 if(!updates.length)return null;
 return <section className="admin-announcements" aria-label="Admin community updates">{updates.slice(0,5).map(update=><article key={update.id}><span>Admin update</span><h3>{update.title}</h3><p>{update.body}</p><small>{update.author} · {new Date(update.updated_at).toLocaleDateString()}</small></article>)}</section>;
}
