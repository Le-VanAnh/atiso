const {chromium}=require('playwright'),{once}=require('events'),{spawn}=require('child_process'),fs=require('fs'),os=require('os'),assert=require('assert/strict')
process.chdir(__dirname)
const tmp=fs.mkdtempSync(os.tmpdir()+'/ha25-'),base='http://127.0.0.1:39125',password='qa-v25-automation'
fs.cpSync('public',tmp+'/public',{recursive:true})
let browser,web
const start=async()=>{
 web=spawn(process.execPath,[__dirname+'/server.js'],{cwd:tmp,env:{PORT:'39125',STRICT_QUOTE24:'yes',ADMIN_PASSWORD:password},stdio:['ignore','pipe','inherit']})
 await Promise.race([once(web.stdout,'data'),once(web,'exit').then(()=>{throw Error('startup')})])
}
async function test(){
 await start()
 async function api(path,b,authorization='',status=200){
 const r=await fetch(base+path,{method:b?'POST':'GET',body:Buffer.isBuffer(b)?b:JSON.stringify(b),headers:{authorization}})
 assert.equal(r.status,status,path+' '+(r.status!==status?await r.text():''))
 return r.headers.get('content-type').includes('json')?r.json():Buffer.from(await r.arrayBuffer())
 }
 const auth=async username=>(await api('/api/login',{username,password})).token
 let a=await auth('admin')
 const list=await api('/api/products')
 assert.deepEqual(list.map(p=>p.price),[150000,79000,450000,900000,450000,750000,69000])
 for(const p of list){
 assert.equal(p.stock,1000);await api('/san-pham/'+p.id)
 for(const img of [p.image,...p.gallery.split('\n')].filter(Boolean))assert.equal((await api(img)).slice(8,12).toString(),'WEBP')
 }
 for(const i of [1,2,3])await api('/tin/'+i)
 assert((await api('/sitemap.xml')).toString().includes('/tin/3'))
 await api('/private25/registration.pdf',undefined,'',404)
 for(const role of ['partner','staff'])await api('/api/admin/user',{username:role,role,name:role,password,active:true},a)
 const t=await auth('partner'),s=await auth('staff'),v='/api/vault25',ch='/api/admin/brand25'
 await api(v,undefined,'',403)
 const docs=await api(v,undefined,a);assert(docs.length>=9)
 for(const token of [t,s]){
 assert.equal((await api(v,undefined,token)).length,0);await api(v+'?key=registration',undefined,token,403)
 await api(v+'?action=release&key=5&scope=partner',{},token,403)
 await api(ch,undefined,token,403)
 }
 const pdf=await api(v+'?key=5',undefined,a)
 assert.equal(pdf.slice(0,4).toString(),'%PDF')
 await api(v+'?action=release&key=registration&scope=partner',{},a,400)
 await api(v+'?action=upload&title=test&expiry=2099-01-01',pdf,a)
 let x=(await api(v,undefined,a)).find(d=>d.title==='test')
 await api(v+'?action=release&key='+x.key+'&scope=partner',{},a)
 assert.deepEqual(await api(v+'?key='+x.key,undefined,t),pdf)
 await api(v+'?key='+x.key,undefined,s,403)
 await api(v+'?action=upload&title=test2&expiry=2020-01-01&key='+x.key,pdf,a)
 let y=(await api(v,undefined,a)).find(d=>d.title==='test2')
 assert.equal(y.version,2)
 await api(v+'?action=release&key='+y.key+'&scope=partner',{},a,400)
 await api(v+'?action=release&key='+x.key+'&scope=owner',{},a)
 await api(v+'?key='+x.key,undefined,t,403)
 await api(ch,{id:1,gtin:'1234567890123'},a,400)
 await api(ch,{id:1,gtin:'4006381333931',Shopee:9999},a)
 await api(ch,{id:2,gtin:'4006381333931'},a,400)
 assert.equal((await api('/api/products'))[0].price,150000)
 console.log('PASS 7 SKU, gallery, SEO, private files, role isolation, versions, expiry, revoke, GTIN, prices')
 for(const [body,pattern] of [['cao ống cách dùng',/đúng hộp/],['cách pha',/3 g/],['OCOP',/Chưa/]]){
 const chat=await api('/api/v7/chat',{room:'a'.repeat(32),ai:true,body})
 assert.match(chat.at(-1).body,pattern)}
 const items=[{id:4,qty:1},{id:1,qty:1}],q=await api('/api/quote',{items}),dv=require('./public/dvhc.json'),province=Object.keys(dv)[0]
 assert.equal(q.total,1050000)
 const payload={items,address:'123 Test',name:'QA',province,ward:dv[province][0],payment:'cod',phone:'0900000001',confirmedLines:q.items,confirmedFees:{ship:q.ship,discount:q.discount},expectedTotal:q.total,requestId:'b'.repeat(32)}
 let order=await api('/api/orders',payload,'',201)
 assert.equal((await api('/api/orders',payload,'',201)).code,order.code)
 web.kill();await once(web,'exit');await start()
 assert.deepEqual((await api('/api/products')).map(p=>p.stock),[999,1000,1000,999,1000,1000,1000])
 console.log('PASS chat, COD free shipping, retry and restart')
 browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,args:['--disable-dev-shm-usage']})
 const errors=[]
 for(const width of [1440,390,320,768,430,1024,820]){
 const p=await browser.newPage({viewport:{width,height:width>900?930:856}})
 p.setDefaultTimeout(20000)
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
 async function check(name){
 const out=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
 if(out>1)errors.push(name+width+' overflow '+out)
 if(process.env.PREVIEW25)await p.screenshot({path:process.env.PREVIEW25+'/'+name+width+'.jpg',quality:78})
 }
 await p.goto(base);await p.waitForSelector('#list article')
 await p.locator('#consent.ask button').last().click()
 await check('shop')
 await p.fill('#q','ống');assert.equal(await p.locator('#list article').count(),2)
 await p.locator('#list [data-add]').first().click();await p.waitForSelector('#cart strong')
 await p.goto(base+'/san-pham/3');await p.waitForSelector('#qty');await check('detail')
 await p.goto(base+'/tin/3');await check('news')
 for(const user of ['admin','partner']){
 await p.goto(base+'/admin');await p.fill('#un',user);await p.fill('#pw',password);await p.click('#login button')
 if(user==='admin'){
 await p.waitForSelector('#panel');await p.waitForSelector('.alert25');await check('admin')
 for(const tab of ['brand25','documents']){
 await p.locator('[data-tab='+tab+']').evaluate(b=>b.click())
 await p.waitForSelector(tab==='brand25'?'.kit25 form':'.file25');await check(tab)
 }
 await p.locator('#logout').evaluate(b=>b.click());await p.waitForSelector('#login')
 }else{await p.waitForSelector('.ctvproduct');await check('ctv');await p.locator('#docs summary').first().click();await p.waitForSelector('.photo25 img');await check('kit')}
 }
 await p.close();console.log('checked',width)
 }
 assert.deepEqual(errors,[]);console.log('PASS Chromium 7 widths')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();web?.kill();fs.rmSync(tmp,{recursive:true,force:true})})
