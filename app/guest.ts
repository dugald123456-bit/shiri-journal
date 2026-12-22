type Entry = {day:string,title:string,body:string,mood:number,weather:number,fav:boolean,revision:string};
const prefix = 'shiri-guest-v1:';
export function getGuestEntries(): Entry[]{
 const entries:Entry[]=[];
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i);
  if(!key?.startsWith(prefix))continue;
  const value=localStorage.getItem(key);
  if(!value)continue;
  const item=JSON.parse(value);
  if(key!==prefix+item.day || typeof item.body!=='string' || typeof item.title!=='string' ||
    typeof item.revision!=='string'|| !Number.isInteger(item.weather)||item.weather<0||item.weather>5||
    !Number.isInteger(item.mood)||item.mood<0||item.mood>5)throw Error('Invalid local entry');
  entries.push(item);
 }
 return entries.sort((a,b)=>b.day.localeCompare(a.day));
}
export function saveGuestEntry(entry:Entry,remove:boolean){
 const key=prefix+entry.day;
 const current=localStorage.getItem(key);
 if((current?JSON.parse(current).revision:'')!==entry.revision)return Response.json({},{status:409});
 const revision=crypto.randomUUID();
 if(remove)localStorage.removeItem(key);
 else localStorage.setItem(key, JSON.stringify({...entry,revision}));
 return Response.json({revision});
}
