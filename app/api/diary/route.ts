import {env} from 'cloudflare:workers';
export const dynamic = 'force-dynamic';
function respond(data:unknown,status=200){
 return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
function identity(r:Request){
 return r.headers.get('oai-authenticated-user-id');
}
export async function GET(r:Request){
 const user=identity(r);
 if(!user) return respond({},401);
 const before=new URL(r.url).searchParams.get('before') || '9999-99-99';
 const rows=await env.DB.prepare('SELECT day,data,revision FROM diary WHERE owner=? AND day<? ORDER BY day DESC LIMIT 30').bind(user,before).all<{day:string,data:string,revision:string}>();
 return respond(rows.results.map(x=>({...JSON.parse(x.data),day:x.day,revision:x.revision})));
}
function validDate(day:unknown){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
 const d=new Date(day);
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===day;
}
export async function POST(r:Request){
 const user=identity(r);
 if(!user)return respond({},401);
 if(!r.headers.get('content-type')?.startsWith('application/json') || r.headers.get('x-shiri')!=='1' || r.headers.get('sec-fetch-site')==='cross-site')return respond({},403);
 const x=await r.json().catch(()=>null) as any;
 if(!x||!validDate(x.day)||typeof x.revision!=='string'||x.revision.length>50)return respond({},400);
 const {day,revision,title,body,mood,weather,fav}=x;
 if(x.remove===true){
  const res=await env.DB.prepare('DELETE FROM diary WHERE owner=? AND day=? AND revision=?').bind(user,day,revision).run();
  return respond({},res.meta.changes===1?200:409);
 }
 if(typeof title!=='string'||title.length>100||typeof body!=='string'||body.length>20000||!(title.trim()||body.trim())||!Number.isInteger(mood)||mood<0||mood>5||!Number.isInteger(weather)||weather<0||weather>5||typeof fav!=='boolean')return respond({},400);
 const data=JSON.stringify({title,body,mood,weather,fav});
 const next=crypto.randomUUID();
 const res=revision?await env.DB.prepare('UPDATE diary SET data=?, revision=? WHERE owner=? AND day=? AND revision=?').bind(data,next,user,day,revision).run():await env.DB.prepare('INSERT OR IGNORE INTO diary(owner,day,data,revision) VALUES(?,?,?,?)').bind(user,day,data,next).run();
 return respond({revision:next},res.meta.changes===1?200:409);
}
