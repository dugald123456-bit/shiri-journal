// Run from the project root after installing the project dependencies and esbuild@0.27.3.
// This self-contained edition has no server, sign-in, remote assets, or cloud storage.
import { build } from 'esbuild';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const read = file => readFileSync(file,'utf8');
const b64 = file => readFileSync(file).toString('base64');
const icon = 'data:image/svg+xml;base64,' + b64('public/favicon.svg');
const lake = 'data:image/webp;base64,' + b64('public/lake.webp');
const css = ':root{--lake:url("' + lake + '")}' +
 read('app/globals.css').replaceAll("url('/lake.webp')",'var(--lake)') +
 '.primary{display:flex;flex-direction:column;height:auto}.primary .paper{flex:1}.guestInfo button{margin-left:auto;color:var(--green);font-size:inherit}';
const local = read('app/Diary.tsx')
 .replace(/export default function Diary.*\n.*setGuest.*\n/, 'function Diary(){\n')
 .replace(/const all:Entry\[\]=\[\];[\s\S]*?setEntries\(all\)/,'const all=getGuestEntries();setEntries(all)')
 .replace('无法读取日记，请检查网络和登录状态。','无法读取本机日记，请使用系统浏览器并允许保存网站数据。')
 .replace(/const r=guest\?saveGuestEntry.*;/,'const r=saveGuestEntry(draft,remove);')
 .replace(/setError\(guest\?[^;]+;/,'setError("本机保存失败，请复制文字并检查浏览器存储空间和权限。");')
 .replace(/\{guest&&!ready&&<a.*?<\/a>\}/,'')
 .replace(/\{guest&&<div className="guestInfo".*\}/,
   '<div className="guestInfo"><LockKeyhole/>仅保存在当前浏览器<button onClick={()=>setModal("设置与备份")}>备份日记</button></div>')
 .replace(/\{guest\?<><h3>.*:null\}/,
   '<h3><LockKeyhole/>本机日记</h3><p>每天一篇，停笔后自动保存到当前浏览器。请固定使用同一浏览器和网址，不要使用无痕模式。换设备或清除网站数据前请先导出。共用此浏览器的人也能查看日记。</p>')
 .replace('/favicon.svg',icon)
 .replace('dialog.current?.showModal()', 'dialog.current?.showModal ? dialog.current.showModal() : dialog.current?.setAttribute("open","")')
 .replace('dialog.current?.close()', 'dialog.current?.close ? dialog.current.close() : dialog.current?.removeAttribute("open")');
if (/signIn|signOut|setGuest|fetch\(|\/api\/diary|\bguest\b(?!")/.test(local.replace('"./guest"', '""'))) throw Error('Check local edition against changes to Diary.tsx');
const storage = read('app/guest.ts')
 .replace('crypto.randomUUID()', 'Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("")')
 .replace('Response.json({},{status:409})','{ok:false,status:409,json:async()=>({})}')
 .replace('Response.json({revision})','{ok:true,status:200,json:async()=>({revision})}');
const output = await build({
 stdin:{contents:local+'\nimport {createRoot} from "react-dom/client";createRoot(document.getElementById("root")).render(<Diary/>);',loader:'tsx',resolveDir:resolve('app')},
 plugins:[{name:'guest',setup(b){b.onLoad({filter:/guest\.ts$/},()=>({contents:storage,loader:'ts'}))}}],
 bundle:true,write:false,minify:true,jsx:'automatic',target:['chrome80','safari14'],define:{'process.env.NODE_ENV':'"production"'},legalComments:'inline'
});
const js=output.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const hash=createHash('sha256').update(js).digest('base64');
const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'+
 '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">'+
 '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-'+hash+'\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">'+
 '<title>日记 · 本机版</title><link rel="icon" href="'+icon+'"><style>'+css+'</style></head><body><div id="root">正在打开日记，请使用支持 JavaScript 的浏览器。</div><script>'+js+'</script></body></html>';
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',html);
