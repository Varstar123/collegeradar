export function eventScheduleLabel(start:string,end:string,showTime=false){
 const first=new Date(start),last=new Date(end);
 const date=(value:Date)=>value.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
 const time=(value:Date)=>value.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
 if(first.toDateString()===last.toDateString())return showTime?`${date(first)} · ${time(first)} – ${time(last)}`:date(first);
 return showTime?`${date(first)}, ${time(first)} – ${date(last)}, ${time(last)}`:`${date(first)} – ${date(last)}`;
}
