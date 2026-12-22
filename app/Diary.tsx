"use client";
import {getGuestEntries,saveGuestEntry} from "./guest";
import {useState,useEffect,useRef} from "react";
import {Feather, BookOpen, Star, Moon, Sun, Search, ChevronLeft, ChevronRight, ChevronDown, CloudSun, Cloud, CloudRain, CloudSnow, Check, Settings, X, Trash2, Maximize2, Minimize2, Download, CalendarDays, LockKeyhole, LoaderCircle, PenLine, Sprout} from 'lucide-react';
type Entry={day:string,title:string,body:string,mood:number,weather:number,fav:boolean,revision:string};
const blank=(day:string):Entry=>({day,title:"",body:"",mood:0,weather:0,fav:false,revision:""});
const pad=(n:number)=>String(n).padStart(2,"0");
const dateKey=(d:Date)=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const asDate=(s:string)=>new Date(s+"T12:00:00");
const weekday="日一二三四五六";
const moods=["","开心","不错","平静","难过","生气"];
const weathers=["天气","晴天","多云","阴天","下雨","下雪"];
const symbols=[CloudSun,Sun,CloudSun,Cloud,CloudRain,CloudSnow];
function Face({n}:{n:number}){
 return <svg className="face" viewBox="0 0 36 36" aria-hidden="true">
  <circle cx="18" cy="18" r="16" fill={["","#ffcb5b","#ffda84","#b7d6aa","#aecde5","#ffa28c"][n]}/>
  <g fill="#ff845e" opacity=".55"><ellipse cx="8.5" cy="20" rx="3" ry="1.8"/><ellipse cx="27.5" cy="20" rx="3" ry="1.8"/></g>
  <g stroke="#493e32" strokeWidth="1.9" strokeLinecap="round" fill="none">
   {n===1?<path d="M8.8 16q3-5 6 0m6.4 0q3-5 6 0"/>:<path strokeWidth="2.6" d="M12 15v1.4m12-1.4v1.4"/>}
   {n===1?<path d="M12 20q6 1.6 12 0c-1.4 8.8-10.6 8.8-12 0Z" fill="#754437" strokeLinejoin="round"/>:<path d={["","","M13 21q5 6 10 0","M14.5 22h7","M14 24q4-5 8 0","M9 11l5 2m13-2-5 2m-8 11q4-5 8 0"][n]}/>}
  </g>{n===4&&<path d="M25 18q-5 7 0 7t0-7" fill="#5e96d1"/>}
 </svg>
}
function Calendar({day,today,entries,choose}:{day:string,today:string,entries:Entry[],choose:(s:string)=>void}){
 const [month,setMonth]=useState(day.slice(0,7));
 useEffect(()=>setMonth(day.slice(0,7)),[day]);
 const [y,m]=month.split("-").map(Number);
 const marked=new Set(entries.map(e=>e.day));
 const first=(new Date(y,m-1,1).getDay()+6)%7;
 const count=new Date(y,m,0).getDate();
 const move=(offset:number)=>setMonth(dateKey(new Date(y,m-1+offset,1)).slice(0,7));
 let streak=0;
 const cursor=asDate(today);
 if(!marked.has(today))cursor.setDate(cursor.getDate()-1);
 while(marked.has(dateKey(cursor))){streak++;cursor.setDate(cursor.getDate()-1)}
 return <aside className="card calendar" id="calendar"><div className="calHead">
 <strong>{y}年{m}月</strong><div className="tools">
 <button aria-label="上个月" onClick={()=>move(-1)} disabled={month<="1900-01"}><ChevronLeft/></button>
 <button className="today" onClick={()=>{setMonth(today.slice(0,7));choose(today)}}>今</button>
 <button aria-label="下个月" onClick={()=>move(1)} disabled={month>=today.slice(0,7)}><ChevronRight/></button></div></div>
 <div className="grid">{Array.from("一二三四五六日").map(x=><span key={x}>{x}</span>)}
 {Array.from({length:Math.ceil((first+count)/7)*7},(_,i)=>{
 const d=new Date(y,m-1,1-first+i),k=dateKey(d);
 return <button key={k} disabled={k>today||k<'1900-01-01'} aria-label={k+(marked.has(k)?" 有日记":"")} aria-pressed={k===day} className={(d.getMonth()!==m-1?"muted ":"")+(marked.has(k)?"marked ":"")+(k===today?"current":"")} onClick={()=>choose(k)}>{d.getDate()}</button>
 })}</div>
 <div className="stats"><span><BookOpen/>共 <b>{entries.length}</b> 篇</span><span><Sprout/>连续 <b>{streak}</b> 天</span></div></aside>
}
const nonempty=(e:Entry)=>!!(e.title.trim()||e.body.trim());
export default function Diary({signIn,signOut}:{signIn:string,signOut:string}){
 const [guest,setGuest]=useState(false);
 const [today,setToday]=useState(""),[draft,setDraft]=useState(blank("")),[entries,setEntries]=useState<Entry[]>([]);
 const [mode,setMode]=useState(0),[query,setQuery]=useState(""),[dark,setDark]=useState(false),[focus,setFocus]=useState(false);
 const [weather,setWeather]=useState(false),[modal,setModal]=useState(""),[ready,setReady]=useState(false),[loadError,setLoadError]=useState("");
 const [dirty,setDirty]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const writing=useRef(false),input=useRef<HTMLInputElement>(null),dialog=useRef<HTMLDialogElement>(null);
 const {day}=draft;
 const Weather=symbols[draft.weather];
 const date=asDate(day);
 const editor=mode===0;
 async function load(){
  setLoadError("");setReady(false);
  const t=dateKey(new Date());setToday(t);
  try{
   const all:Entry[]=[];
   setGuest(false);
   for(;;){
    const r=await fetch("/api/diary"+(all.length?"?before="+all[all.length-1].day:""),{cache:"no-store"});
    if(r.status===401&&!all.length){
     setGuest(true);
     try{all.push(...getGuestEntries())}catch{setLoadError("无法读取本机日记，请检查浏览器的存储权限。");return}
     break;
    }
    if(!r.ok)throw Error();
    const rows:Entry[]=await r.json();if(!Array.isArray(rows))throw Error();
    all.push(...rows);if(rows.length<30)break;
   }
   setEntries(all);setDraft(all.find(e=>e.day===(day||t))||blank(day||t));setReady(true);setDirty(false);setError("");
  }catch{setLoadError("无法读取日记，请检查网络和登录状态。")}
 }
 useEffect(()=>{load();try{setDark(localStorage.getItem("shiri-theme")==="dark")}catch{}
 const timer=setInterval(()=>setToday(dateKey(new Date())),30000);return ()=>clearInterval(timer)},[]);
 useEffect(()=>{if(modal)dialog.current?.showModal();else dialog.current?.close()},[modal]);
 useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(""),2100);return ()=>clearTimeout(id)},[notice]);
 useEffect(()=>{
  const warn=(e:BeforeUnloadEvent)=>{if(dirty&&editor){e.preventDefault();e.returnValue=""}};
  const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"){setWeather(false);setFocus(false)}};
  window.addEventListener("beforeunload",warn);window.addEventListener("keydown",escape);
  return ()=>{window.removeEventListener("beforeunload",warn);window.removeEventListener("keydown",escape)}
 },[dirty,editor]);
 useEffect(()=>{
  if(!dirty||!editor||!ready||error||saving||!nonempty(draft))return;
  const id=setTimeout(()=>save(false),1700);return ()=>clearTimeout(id);
 },[draft,dirty,saving,error,editor,ready]);
 function edit(fields:Partial<Entry>){setDraft(prev=>({...prev,...fields}));setDirty(true);setNotice("")}
 async function save(manual=true,remove=false){
  if(writing.current||!ready)return false;
  if(!remove&&!nonempty(draft)){setNotice("先写点标题或正文吧");return false}
  if(!remove&&!dirty){if(manual)setNotice("日记已保存");return true}
  writing.current=true;setSaving(true);setError("");
  try{
   const r=guest?saveGuestEntry(draft,remove):await fetch("/api/diary",{method:"POST",headers:{"Content-Type":"application/json","X-Shiri":"1"},body:JSON.stringify({...draft,remove})});
   if(r.status===409){setError("这篇日记在别处有更新。请先复制当前文字，再刷新页面核对。");return false}
   if(!r.ok)throw Error();
   const {revision}=await r.json() as {revision:string};
   if(!remove&&!revision)throw Error();
   const item=remove?blank(day):{...draft,revision};
   setEntries(prev=>[...(remove?[]:[item]),...prev.filter(x=>x.day!==day)].sort((a,b)=>b.day.localeCompare(a.day)));
   setDraft(prev=>remove?item:{...prev,revision});
   if(!remove&&current.current!==draft)return false; setDirty(false);
   if(manual)setNotice(remove?"已删除日记":"日记已保存");
   return true;
  }catch{setError(guest?"本机保存失败，请复制文字并检查浏览器存储空间和权限。":"云端保存失败，请先复制文字，再检查网络和登录状态。");return false}
  finally{writing.current=false;setSaving(false)}
 }
 const current=useRef(draft);current.current=draft;
 async function go(next:number,k?:string,search=false){
  if(!ready||writing.current){if(writing.current)setNotice("正在保存，请稍候");return}
  if(dirty){
   if(nonempty(draft)){if(!await save(false))return}
   else if(draft.revision&&!window.confirm("本次修改会被放弃，原日记仍会保留。确定离开？"))return;
  }
  setDirty(false);setError("");setFocus(false);setWeather(false);
  setQuery("");setMode(next);
  if(k&&k!==day)setDraft(entries.find(e=>e.day===k)||blank(k));
  else if(!nonempty(draft))setDraft(entries.find(e=>e.day===day)||blank(day));
  window.scrollTo(0,0);
  if(search)requestAnimationFrame(()=>input.current?.focus());
 }
 function backup(){
  const out=entries.map(x=>[x.day,moods[x.mood],x.weather?weathers[x.weather]:"",x.fav?"★":"",x.title].filter(Boolean).join("  ")+"\n\n"+x.body).join("\n\n——————\n\n");
  const url=URL.createObjectURL(new Blob(["\uFEFF",out],{type:"text/plain;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download="拾日日记-"+today+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 const filtered=entries.filter(e=>(mode!==2||e.fav)&&[e.day,e.title,e.body,moods[e.mood],e.weather?weathers[e.weather]:""].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 return <div className={"site"+(dark?" dark":"")+(focus?" focus":"")} onClick={()=>weather&&setWeather(false)}>
 <header><div className="wrap bar"><button className="brand" onClick={()=>go(0,today)}><img src="/favicon.svg" alt=""/>拾日</button>
 <nav>{["写日记","日记本","收藏"].map((label,i)=>{const Icon=[Feather,BookOpen,Star][i];return <button key={label} className={mode===i?"active":""} onClick={()=>go(i)}><Icon/>{label}</button>})}</nav>
 <div className="tools right">{guest&&!ready&&<a className="login" href={signIn} target="_top">登录</a>}<button title="搜索日记" aria-label="搜索日记" onClick={()=>go(1,undefined,true)}><Search/></button>
 <button title={dark?"浅色模式":"深色模式"} aria-label={dark?"浅色模式":"深色模式"} onClick={()=>{setDark(!dark);try{localStorage.setItem("shiri-theme",dark?"light":"dark")}catch{}}}>{dark?<Sun/>:<Moon/>}</button>
 <button title="设置与备份" aria-label="设置与备份" onClick={()=>setModal("设置与备份")}><Settings/></button></div>
 </div></header>
 <main className="wrap">
 <section className="banner">
 {day&&editor?<><h1>{date.getMonth()+1}<small>月</small>{date.getDate()}<small>日</small></h1>
 <div className="subdate">{date.getFullYear()}年 <i/> 星期{weekday[date.getDay()]} {day!==today&&<button onClick={()=>go(0,today)}>回到今天</button>}</div></>:!editor?<><h1 className="archiveTitle">{mode===1?"日记本":"我的收藏"}</h1><div className="subdate">共 {entries.filter(x=>mode===1||x.fav).length} 篇日记</div></>:null}
 </section>
 {!ready?<div className="loading">{loadError?<>{loadError}<button onClick={load}>重试</button></>:<><LoaderCircle/> 正在打开日记…</>}</div>:
 <><div className="columns"><div className="primary">
 {guest&&<div className="guestInfo"><LockKeyhole/>访客日记仅保存在此浏览器<a href={signIn} target="_top">登录打开云端日记</a></div>}
 {editor?<section className="card paper">
 <div className="meta"><span>{day===today?"今日心情":"当天心情"}</span>
 <div className="faces">{moods.slice(1).map((label,i)=><button key={label} title={label} aria-label={label} aria-pressed={draft.mood===i+1} onClick={()=>edit({mood:draft.mood===i+1?0:i+1})}><Face n={i+1}/></button>)}</div>
 <div className="weather" onClick={e=>e.stopPropagation()}><button className="weatherBtn" aria-expanded={weather} onClick={()=>setWeather(!weather)}><Weather/>{weathers[draft.weather]}<ChevronDown/></button>
 {weather&&<div className="dropdown">{weathers.map((v,i)=>{const I=symbols[i];return <button key={v} onClick={()=>{setWeather(false);edit({weather:i})}}><I/>{i?v:"不记录"}</button>})}</div>}</div></div>
 <input aria-label="标题" className="title" maxLength={100} value={draft.title} placeholder="标题（选填）" onChange={e=>edit({title:e.target.value})}/>
 <textarea aria-label="日记正文" maxLength={20000} value={draft.body} onChange={e=>edit({body:e.target.value})} placeholder={day===today?"今天发生了什么？":"这一天发生了什么？"}/>
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="foot"><div className="tools">
 <button aria-label={draft.fav?"取消收藏":"收藏日记"} title={draft.fav?"取消收藏":"收藏日记"} onClick={()=>edit({fav:!draft.fav})}><Star className={draft.fav?"gold":""}/></button>
 <button aria-label="专注写作" title={focus?"退出专注":"专注写作"} onClick={()=>setFocus(!focus)}>{focus?<Minimize2/>:<Maximize2/>}</button>
 {draft.revision&&<button aria-label="删除日记" title="删除日记" disabled={saving} onClick={()=>setModal("删除日记")}><Trash2/></button>}</div>
 <span className="count">{draft.body.length>=19950?draft.body.length+"/20000":Array.from(draft.body.replace(/\s/g,"")).length} 字</span>
 <button className="solid" disabled={saving} onClick={()=>save()}>{saving?<LoaderCircle/>:<Check/>}{saving?"保存中":!dirty&&draft.revision?"已保存":"保存日记"}</button></div>
 </section>:<section className="card archive">
 <div className="search"><Search/><input placeholder="搜索标题、正文、日期或心情" aria-label="搜索内容" value={query} ref={input} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="清空搜索" onClick={()=>setQuery("")}><X/></button>}</div>
 {!filtered.length?<div className="empty"><BookOpen/>{query?"没有找到匹配的日记":mode===1?"还没有写过日记":"点亮日记下方的星星，就能在这里找到它。"}<button className="solid" onClick={()=>go(0,today)}><PenLine/>写日记</button></div>:filtered.map(x=><button key={x.day} className="item" onClick={()=>go(0,x.day)}><span>{x.day}　星期{weekday[asDate(x.day).getDay()]} {x.fav&&<Star className="gold"/>}{!!x.mood&&<Face n={x.mood}/>}</span><strong>{x.title.trim()||x.body}</strong>{!!x.title.trim()&&<p>{x.body}</p>}</button>)}
 </section>}</div>
 <button className="mobileCal" onClick={()=>document.getElementById("calendar")?.scrollIntoView({behavior:"smooth"})}><CalendarDays/>按日期查看</button>
 <Calendar day={day} today={today} entries={entries} choose={k=>go(0,k)}/></div></>}
 </main>
 <dialog ref={dialog} onCancel={()=>setModal("")}><div className="dialogHead"><strong>{modal}</strong><button aria-label="关闭" onClick={()=>setModal("")}><X/></button></div>
 {modal==="删除日记"?<><p>确定删除 {day} 的日记吗？删除后无法恢复。</p><div className="actions"><button onClick={()=>setModal("")}>取消</button><button className="solid danger" onClick={()=>{setModal("");save(true,true)}}>确认删除</button></div></>:<>
 {guest?<><h3><LockKeyhole/>访客日记</h3><p>日记保存在当前浏览器。共用此浏览器的人也能查看，清除网站数据会丢失记录。登录后会打开独立的云端日记本，本机日记不会自动上传。退出登录即可再次查看。</p><a className="login" target="_top" href={signIn}>使用 ChatGPT 登录</a></>:ready?<><h3><LockKeyhole/>私人日记</h3><p>日记按登录账号保存在云端。用同一账号打开这个网址，即可查看已保存的日记。每天一篇，停笔片刻后自动保存。</p><a className="login" target="_top" href={signOut}>退出登录</a></>:null}
 <h3><Download/>导出备份</h3><p>导出本次已载入的 {entries.length} 篇日记。下载的文本文件没有加密，请妥善保管。</p>
 <button className="solid" disabled={dirty||!ready||!entries.length} onClick={backup}>导出日记 (.txt)</button>{dirty&&<p>请先保存当前日记。</p>}</>}
 </dialog>
 {notice&&<div role="status" className="toast">{notice}</div>}
 </div>
}
