const {chromium}=require('playwright'),{once}=require('events'),{spawn}=require('child_process'),fs=require('fs'),os=require('os'),assert=require('assert/strict')
process.chdir(__dirname)
const tmp=fs.mkdtempSync(os.tmpdir()+'/browser19-'),base='http://127.0.0.1:39199'
fs.cpSync('public',tmp+'/public',{recursive:true})
const web=spawn(process.execPath,[__dirname+'/server.js','--fixture-v24'],{cwd:tmp,env:{STRICT_QUOTE24:'yes',PORT:'39199',ADMIN_PASSWORD:'qa-automation19'},stdio:['ignore','pipe','inherit']})
let browser
async function test(){
 await once(web.stdout,'data')
 const api=async(path,b,authorization='')=>{
 const r=await fetch(base+'/api/'+path,{method:'POST',body:JSON.stringify(b),headers:{authorization}})
 const d=await r.json();assert(r.ok,d.error);return d}
 const a=(await api('login',{username:'admin',password:'qa-automation19'})).token
 await api('admin/product',{id:1,originalStock:0,originalPrice:0,price:100000,stock:20,name:'Atiso QA',visible:true},a)
 await api('admin/voucher',{code:'SALE',value:10000,type:'fixed',qty:6,active:true},a)
 for(const role of ['partner','staff'])await api('admin/user',{username:role,role,name:role,password:'qa-automation19',active:true},a)
 browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-dev-shm-usage']})
 const p=await browser.newPage();p.setDefaultTimeout(8500)
 await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 p.on('dialog',d=>d.accept())
 for(const width of [390,1440]){
 await p.setViewportSize({width,height:890})
 const check=async label=>{assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label);console.log('PASS',width,label)}
 await p.goto(base)
 if(width===390){
 await p.route('**/api/orders',async route=>{
 const result=await route.fetch()
 assert.equal(result.status(),201)
 await route.abort('failed')
 },{times:1})
 }
 await p.locator('#consent.ask button').last().click({timeout:1200}).catch(()=>{})
 await p.fill('#q','Atiso QA')
 await p.locator('#list [data-add]').first().click()
 await p.fill('#f [name=name]','QA')
 await p.fill('#f [name=phone]','0900000001')
 await p.selectOption('#prov',{index:1});await p.selectOption('#ward',{index:1})
 await p.fill('#f [name=address]','QA')
 const quote=p.waitForResponse(r=>r.url().endsWith('/quote')&&r.request().postData()?.includes('SALE'))
 await p.fill('#vc','SALE');await p.locator('#vc').blur();await quote
 if(width===390){
 await p.click('#place')
 await p.waitForSelector('#pending21')
 await p.reload()
 await p.fill('#pending21 input','0900000002')
 await p.click('#pending21 button:first-of-type')
 await p.waitForSelector('#pending21 >> text=Chưa tìm thấy')
 await p.fill('#pending21 input','0900000001')
 await p.click('#pending21 button:first-of-type')
 await p.waitForSelector('#pending21 >> text=Đơn đã được ghi nhận')
 const d=await api('admin',{},a)
 assert.equal(d.slice.count,1);assert.equal(d.orders[0].total,125000)
 await check('lost response after commit, reload, wrong phone denied, recovered exactly one COD + voucher')
 await p.click('#pending21 button:nth-of-type(2)')
 await p.evaluate(()=>localStorage.removeItem('cart'))
 }else{
 const [r]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/orders')),p.click('#place')])
 const o=await r.json();assert.equal(o.total,125000,JSON.stringify(o))
 await p.waitForFunction(code=>document.querySelector('#msg').textContent.includes(code),o.code)
 await check('search, cart, voucher, COD')
 }
 await Promise.all([p.waitForResponse(r=>r.url().endsWith('/lookup')&&r.status()===200),p.click('#lookup button')])
 await check('lookup')
 for(const user of ['admin','staff','partner']){
 await p.goto(base+'/admin')
 await p.evaluate(()=>sessionStorage.clear());await p.goto(base+'/admin')
 await p.fill('#un',user);await p.fill('#pw','qa-automation19');await p.click('#login button')
 if(user==='partner'){await p.waitForSelector('#lines [data-product]');await p.waitForSelector('#history20 input')}
 else{
 await p.waitForSelector('#panel')
 const tab=p.locator('[data-tab=ops19]')
 if(user==='admin'){await tab.evaluate(b=>b.click());await p.waitForSelector('[data-op=ghn]')
 await p.locator('[data-tab=growth18]').evaluate(b=>b.click())
 await p.waitForSelector('[data-live23]')
 await p.click('[data-live23]')
 await p.waitForSelector('[data-growth=range]');await check('growth report refresh')}
 else assert(await tab.evaluate(b=>b.hidden))
 }
 await check(user)
 await p.evaluate(()=>sessionStorage.clear())
 }
 }
 assert.deepEqual(errors,[])
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();web.kill();fs.rmSync(tmp,{recursive:true,force:true})})
