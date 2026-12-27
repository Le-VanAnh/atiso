const crypto=require('node:crypto')
module.exports=({db})=>{
 const e=process.env,pixel=e.META_PIXEL_ID,token=e.META_CAPI_TOKEN,apiVersion=e.META_GRAPH_VERSION
 const on=!!(token&&/^\d{5,25}$/.test(pixel||'')&&/^v\d+\.\d+$/.test(apiVersion||'')&&/^https:\/\//.test(e.SITE_URL||''))
 db.exec("CREATE TABLE IF NOT EXISTS meta16(code TEXT PRIMARY KEY,payload TEXT,state TEXT DEFAULT 'queued',tries INTEGER DEFAULT 0,due TEXT DEFAULT CURRENT_TIMESTAMP);CREATE INDEX IF NOT EXISTS meta16_due ON meta16(state,due)")
 const clean=(v,n)=>typeof v==='string'?v.slice(0,n):''
 function queue(code,total,items,b,phone,agent){
  if(!on||b.adsConsent!==true||agent)return
  const norm=phone.replace(/^0/,'84'),sha=crypto.createHash('sha256').update(norm).digest('hex')
  const user_data={ph:[sha]}
  for(const k of ['fbp','fbc'])if(/^fb\.1\.\d+\.[\w.-]+$/.test(b[k]||''))user_data[k]=clean(b[k],240)
  const event={event_name:'Purchase',event_time:Math.floor(Date.now()/1000),event_id:code,action_source:'website',event_source_url:e.SITE_URL.replace(/\/$/,'')+'/',user_data,custom_data:{currency:'VND',value:total,content_type:'product',contents:items.map(i=>({id:String(i.id),quantity:i.qty,item_price:i.price}))}}
  db.prepare('INSERT OR IGNORE INTO meta16(code,payload) VALUES(?,?)').run(code,JSON.stringify(event))
 }
 let busy=false
 async function drain(){
  if(busy||!on)return;busy=true
  try{
  const r=db.prepare("SELECT * FROM meta16 WHERE state='queued' AND due<=CURRENT_TIMESTAMP ORDER BY due LIMIT 1").get();if(!r)return
  if(JSON.parse(r.payload).event_time<Date.now()/1000-6*86400){db.prepare("UPDATE meta16 SET state='expired',payload='' WHERE code=?").run(r.code);return}
  let ok=false
  try{
   const body={data:[JSON.parse(r.payload)]};if(e.META_TEST_EVENT_CODE)body.test_event_code=e.META_TEST_EVENT_CODE
   const result=await fetch('https://graph.facebook.com/'+apiVersion+'/'+pixel+'/events',{method:'POST',headers:{authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)})
   const json=await result.json();ok=result.ok&&json.events_received===1
  }catch{}
  db.prepare("UPDATE meta16 SET state=?,tries=tries+1,due=datetime('now','+5 minutes'),payload=CASE WHEN ? THEN '' ELSE payload END WHERE code=?").run(ok?'sent':r.tries>=4?'failed':'queued',+ok,r.code)
  }finally{busy=false}
 }
 if(on)setInterval(()=>drain().catch(()=>{}),2500).unref()
 return {queue,on,status:()=>({enabled:on,counts:db.prepare('SELECT state,count(*) n FROM meta16 GROUP BY state').all()})}
}
