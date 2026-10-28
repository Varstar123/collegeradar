'use client';
import {useCallback,useEffect,useState} from 'react';
import {createRealtimeClient,type SealedLiveQuery} from '@neon/realtime/client';
import {RealtimeProvider,useLiveQuery} from '@neon/realtime-react';
import {usePathname} from 'next/navigation';

type Row={id:string;created_at:string};
type LiveConfig={url:string;messages:SealedLiveQuery<Row>;suggestions:SealedLiveQuery<Row>};
async function fetchConfig():Promise<LiveConfig>{
 const response=await fetch('/api/community/live',{cache:'no-store'});
 if(!response.ok)throw new Error('Live updates unavailable');
 return response.json();
}
function Watch({sealedQuery,kind}:{sealedQuery:SealedLiveQuery<Row>;kind:'messages'|'suggestions'}){
 const refreshQuery=useCallback(async()=> (await fetchConfig())[kind],[kind]);
 const {data}=useLiveQuery(sealedQuery,{refreshQuery});
 useEffect(()=>{if(data)window.dispatchEvent(new Event('cr-community-live'));},[data]);
 return null;
}
export default function CommunityLive(){
 const pathname=usePathname();
 const [connection,setConnection]=useState<{config:LiveConfig;client:ReturnType<typeof createRealtimeClient>}|null>(null);
 useEffect(()=>{
  let disposed=false;let client:ReturnType<typeof createRealtimeClient>|undefined;
  void fetchConfig().then(config=>{if(disposed)return;client=createRealtimeClient({url:config.url});setConnection({config,client});}).catch(()=>{/* Existing refresh remains available when signed out or offline. */});
  return()=>{disposed=true;client?.close();};
 },[pathname]);
 if(!connection)return null;
 return <RealtimeProvider client={connection.client}><Watch sealedQuery={connection.config.messages} kind="messages"/><Watch sealedQuery={connection.config.suggestions} kind="suggestions"/></RealtimeProvider>;
}
