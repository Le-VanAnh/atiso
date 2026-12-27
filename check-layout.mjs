// Test an isolated local copy only. No access to the shop's own data folder.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
process.chdir(import.meta.dirname)
const browser=[process.env.BROWSER_PATH,...['ProgramFiles','ProgramFiles(x86)','LOCALAPPDATA'].flatMap(k=>['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe'].map(f=>path.join(process.env[k]||'',f)))].find(x=>x&&fs.existsSync(x))
if(!browser)throw Error('Không tìm thấy Edge hoặc Chrome. Đặt BROWSER_PATH trỏ tới trình duyệt.')
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'atiso-layout-')),pass=randomUUID(),base='http://127.0.0.1:39645'
fs.cpSync('public',tmp+'/public',{recursive:true})
const file=tmp+'/public/s.css'
fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/^@import.*$/m,''))
const web=spawn(process.execPath,[path.resolve('server.js')],{cwd:tmp,env:{...process.env,PORT:'39645',HOST:'127.0.0.1',ADMIN_PASSWORD:pass,OPENAI_API_KEY:'',GHN_TOKEN:'',GA_ID:'',SEPAY_SECRET:''},stdio:['ignore','pipe','inherit']})
try{
 await once(web.stdout,'data')
 const post=async(u,b,authorization='')=>(await fetch(base+'/api/'+u,{method:'POST',body:JSON.stringify(b),headers:{authorization}})).json()
 const {token}=await post('login',{username:'admin',password:pass})
 for(const p of (await post('admin',{},token)).products)await post('admin/product',{...p,originalStock:0,originalPrice:0,price:120000,stock:15},token)
 const html=`<!doctype html><meta charset=utf-8><pre id="log"></pre><script>
 const out=document.querySelector('#log')
 async function test(){
 localStorage.cart='{"1":1}'
 for(const width of [320,390,768,1440]){
 for(const path of ['/','/san-pham/1','/admin']){
 const f=document.createElement('iframe');f.width=width;f.height=850;f.src=path
 const ready=new Promise(ok=>f.onload=ok);document.body.append(f);await ready
 const w=f.contentWindow,d=f.contentDocument,delay=()=>new Promise(r=>setTimeout(r,100))
 const check=k=>{if(d.documentElement.scrollWidth>w.innerWidth+1)throw Error(k+' overflow '+width);out.textContent+=width+' '+k+' OK '+String.fromCharCode(10)}
 for(let j=0;j<40&&!d.querySelector('#login,#list article');j++)await delay()
 if(path==='/admin'){
 d.querySelector('#un').value='admin';d.querySelector('#pw').value='${pass}';d.querySelector('#login button').click()
 for(let j=0;j<40&&d.querySelector('#panel').hidden;j++)await delay()
 if(d.querySelector('#panel').hidden)throw Error('login')
 for(const t of d.querySelectorAll('[data-tab]')){t.click();await delay();check(t.dataset.tab)}
 }else{
 if(!d.querySelector('#list article')||!d.querySelector('#sum h3')){await delay();if(!d.querySelector('#sum h3'))throw Error('checkout')}
 if(path!=='/'&&!d.querySelector('#detail button'))throw Error('detail')
 check(path);d.querySelector('#help').click();await delay();check('chat')
 }
 f.remove()
 }}
 out.textContent+='LAYOUT_PASS'
 }
 test().catch(e=>out.textContent+='ERROR '+e.message)
 </script>`
 fs.writeFileSync(tmp+'/public/check.html',html)
 const proc=spawn(browser,['--headless','--disable-gpu','--user-data-dir='+tmp+'/profile','--virtual-time-budget=65000','--dump-dom',base+'/check.html'],{stdio:['ignore','pipe','ignore']})
 let output='';proc.stdout.on('data',c=>output+=c)
 const timer=setTimeout(()=>proc.kill(),120000)
 await once(proc,'exit');clearTimeout(timer)
 const report=output.match(/<pre id="log">([\s\S]*?)<\/pre>/)?.[1]||'Không đọc được kết quả'
 console.log(report);if(!report.includes('LAYOUT_PASS'))process.exitCode=1
}finally{web.kill();if(web.exitCode===null&&web.signalCode===null)await once(web,'exit');fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:250})}
